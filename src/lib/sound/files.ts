import type { MomentId } from "../../../library/moments.mjs";
import goingWith from "../library/library-sounds.json";
import type { Changes, Given, SoundChange } from "../studio/changes";
import { isFile, learnFiles, type Clip, type Sound } from "./engine";
import { asItComes } from "./file-sound";
import { loadFile } from "./play-files";
import { shaped } from "./shape-file";
import { soundIds, type SoundId } from "./sounds";
import { traits } from "./traits";

// A preset of the library in an app: files, in place of what the engine makes.
// Only an app that has one loads this. The library has other names than the
// package, and more of them, so this is also where the two meet.

/** The other way round: off, back, closed. The package plays those lower. */
const BACK: Partial<Record<string, MomentId>> = {
  "toggle-on": "toggle-off",
  check: "uncheck",
  open: "close",
  expand: "collapse",
  dialog: "close",
  key: "backspace",
  "step-up": "step-down",
  next: "back",
};

/** The ones that sound like a thing being moved, whatever it's moved to. */
const STILL: string[] = ["slide", "step-up", "step-down"];

/** What plays when a preset was added without one of them. */
const INSTEAD: Partial<Record<string, MomentId>> = {
  "toggle-on": "click",
  "toggle-off": "toggle-on",
  check: "toggle-on",
  uncheck: "toggle-off",
  select: "click",
  tab: "select",
  open: "click",
  close: "open",
  expand: "open",
  collapse: "close",
  dialog: "open",
  backspace: "key",
  "step-down": "step-up",
  declined: "error",
  complete: "success",
  celebrate: "success",
};

/**
 * Which of the package's sounds the library's other names go with. Someone who
 * makes Success softer in the panel has Paid softer as well. The rest go with
 * Tap. `library/list.mjs` makes this from what's said about each sound there.
 */
const WITH = Object.entries(goingWith);

const follows = (name: string) =>
  (WITH.find(([, names]) => names.split(" ").includes(name))?.[0] ??
    "tap") as SoundId;

/** A sound a preset doesn't have. It's a file too, so nothing else plays. */
const NOWHERE = "/";

interface Known {
  takes: number;
  /** Whether it stays as high as it is, however far something is moved. */
  still?: boolean;
  /** Where the one for the other way is. */
  back?: string;
}
const known = new Map<string, Known>();

let ask: (path: string) => void = () => {};
/**
 * Asks about files that nobody has told about yet, for the panel, which can
 * play presets that the app doesn't have.
 */
export function askAbout(how: typeof ask) {
  ask = how;
}

function about(path: string) {
  if (!known.has(path)) ask(path);
  return known.get(path);
}

/** What an app has, with its preset as sounds and changes like any other. */
export function withPreset(app: Given): Given {
  const { preset, ...given } = app;
  if (!preset) return app;
  const { takes } = preset;
  const folder = preset.folder.replace(/\/+$/, "");
  const isThere = (name: string) => Object.hasOwn(takes, name);
  const nearest = (name: string | undefined) => {
    while (name && !isThere(name)) name = INSTEAD[name];
    return name;
  };
  const at = (name: string | undefined) =>
    name ? `${folder}/${name}` : NOWHERE;
  for (const name of Object.keys(takes)) {
    const back = nearest(BACK[name]);
    known.set(at(name), {
      takes: takes[name],
      still: STILL.includes(name),
      // Closed can be Open again for want of its own, but it isn't its back.
      back: back && back !== name ? at(back) : undefined,
    });
  }
  const sounds = Object.fromEntries(
    soundIds.map((id) => [
      id,
      { ...asItComes, real: at(nearest(traits[id].called ?? id)) },
    ]),
  );
  const under: Changes = {};
  for (const name of Object.keys(takes))
    if (!soundIds.includes(name as SoundId))
      under[name] = { from: follows(name), real: at(name) };
  return {
    ...given,
    app,
    name: preset.name,
    sounds: { ...sounds, ...given.sounds },
    under,
  };
}

/** Everything that's changed: what's under it, with the app's own on top. */
export function allChanges({ under, changes = {} }: Given): Changes {
  if (!under) return changes;
  const all: Changes = { ...under, ...changes };
  for (const name of Object.keys(under)) {
    const own = changes[name] as SoundChange | undefined;
    // One that starts from another sound has nothing left of what it was.
    if (own && !own.from) all[name] = { ...under[name], ...own };
  }
  return all;
}

/** The same as what the app then plays, for one without the panel. */
export function playable(app: Given): Pick<Given, "sounds" | "changes"> {
  const given = withPreset(app);
  return { sounds: given.sounds, changes: allChanges(given) };
}

/** What nearly every app plays, and what has to be there at once. */
const FIRST =
  "click toggle-on toggle-off check uncheck select tab open close expand collapse dialog success error".split(
    " ",
  );
/** With no more than this many, all of them may as well be loaded. */
const FEW = 24;
/** Later than this, in milliseconds, and it's no longer for its press. */
const LATE = 700;
/** Longer than any file is, in seconds. */
const LONGEST = 5;

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const fileOf = (path: string, take = 1) =>
  `${path}${take > 1 ? `-${take}` : ""}.mp3`;

const said = new Set<string>();
const loaded = new Map<string, AudioBuffer>();
/** Fetches a file once. Says so once if it can't, as silence says nothing. */
async function load(file: string): Promise<AudioBuffer | undefined> {
  try {
    const buffer = await loadFile(file);
    loaded.set(file, buffer);
    return buffer;
  } catch {
    if (!said.has(file))
      console.warn(
        `Tonette: ${file} can’t be loaded. The preset’s \`folder\` says where to look.`,
      );
    said.add(file);
    return undefined;
  }
}

/** Fetches the file of a sound. Unlike the rest, it fails when that can't be. */
export const fetched = (sound: Sound) => loadFile(fileOf(sound.real!));

/** Which file it is, and how far that has to be moved. */
function found(sound: Partial<Sound>, transpose = 0) {
  const path = sound.real!;
  const { takes = 1, still, back } = about(path) ?? {};
  if (transpose < 0 && back)
    return { path: back, takes: known.get(back)?.takes ?? 1, up: 0 };
  return { path, takes, up: still ? 0 : transpose };
}

const speedOf = (sound: Partial<Sound>, up: number) =>
  ((sound.pitch ?? asItComes.pitch) / asItComes.pitch) * 2 ** (up / 12);

function clip(buffer: AudioBuffer, file: string, sound: Sound, up: number) {
  return {
    buffer: shaped(buffer, file, {
      longer: sound.decay / asItComes.decay,
      harder: (sound.strike - asItComes.strike) * 2,
    }),
    speed: speedOf(sound, up),
    // As loud as it comes at the volume it comes with.
    loud: 1 / asItComes.volume,
  } satisfies Clip;
}

const played = new Map<string, number>();

learnFiles({
  lasts(sound) {
    const buffer = loaded.get(fileOf(sound.real!));
    return buffer ? buffer.duration / speedOf(sound, 0) : LONGEST;
  },
  async ready(sound) {
    if (sound.real !== NOWHERE) await load(fileOf(sound.real!));
  },
  play(ctx, sound, transpose) {
    if (sound.real === NOWHERE) return undefined;
    const { path, takes, up } = found(sound, transpose);
    // It's never quite the same twice, as with real things. A drawing has to
    // come out the same every time.
    let take = 1;
    if (!("startRendering" in ctx)) {
      const time = played.get(path) ?? 0;
      played.set(path, time + 1);
      take = (time % takes) + 1;
      if (takes > 1) void load(fileOf(path, (take % takes) + 1));
    }
    const file = fileOf(path, take);
    const now = loaded.get(file);
    if (now) return clip(now, file, sound, up);
    const asked = performance.now();
    return load(file).then((buffer) =>
      buffer && performance.now() - asked < LATE
        ? clip(buffer, file, sound, up)
        : undefined,
    );
  },
});

/** Gets what's most likely to be played first ready to play at once. */
export function prepare(sounds: Iterable<Partial<Sound> | undefined>) {
  const paths = new Set<string>();
  for (const sound of sounds)
    if (sound && isFile(sound) && sound.real !== NOWHERE) {
      paths.add(sound.real!);
      const back = about(sound.real!)?.back;
      if (back) paths.add(back);
    }
  for (const path of paths)
    if (paths.size <= FEW || FIRST.includes(nameOf(path)))
      void load(fileOf(path));
}
