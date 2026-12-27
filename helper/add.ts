import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import type { FilePreset } from "@/lib/studio/changes";
import { packageName, packageVersion } from "@/lib/site/site";
import { Unclear, type Notes } from "./code";
import { Project, type Aliases } from "./find";
import { commandFor, install, installed } from "./install";
import {
  filesOf,
  libraryUrl,
  listed,
  presetOf,
  Stop,
  THINGS,
  type Found,
} from "./library";
import { Different, Locked, Plan } from "./plan";
import {
  addHelper,
  entryFor,
  FILE,
  linesFor,
  madeWith,
  playedNow,
  presetFile,
  rewrite,
  turnOn,
  type Made,
  type Now,
} from "./turn-on";

// `tonette add upright`: the package, the sounds, and the app that plays them.
// All that can go wrong is looked at before anything in the project changes.

export interface Wanted {
  preset: string;
  /** Only these of its sounds. */
  only?: string[];
  /** Real things to have as well, like a drawer. */
  things?: string[];
}

/** Something to do by hand, and what to write. */
export interface Left {
  what: string;
  lines: string[];
}

export interface Done {
  preset: FilePreset;
  /** Whether the app plays them, or someone has to put a line in first. */
  isOn: boolean;
  /** What the app has the rest from, like `play`. */
  from: string;
  /** Whether the package was put in, and with what. */
  installed?: string;
  /** Whether a dev server that's running has to start again for them. */
  restart: boolean;
  /** Where the sounds are, and how many files. */
  folder: string;
  files: number;
  /** The files of code that are new, and the ones that are different. */
  made: string[];
  wrote: string[];
  /** The preset it had before, whose files are still there. */
  before?: string;
  /** One of the panel's own presets, which it no longer has. */
  dropped?: string;
  left: Left[];
}

/** The nearest folder with an app in it. */
export function appAt(from: string) {
  for (let at = realpathSync(from); ; at = dirname(at)) {
    const file = join(at, "package.json");
    if (existsSync(file))
      try {
        const { dependencies, devDependencies, workspaces } = JSON.parse(
          readFileSync(file, "utf8"),
        );
        const all = { ...dependencies, ...devDependencies };
        return {
          root: at,
          uses: (name: string) => Object.hasOwn(all, name),
          hasOthers:
            !!workspaces || existsSync(join(at, "pnpm-workspace.yaml")),
        };
      } catch {
        throw new Stop(`${file} can't be read.`);
      }
    if (at === dirname(at)) return undefined;
  }
}

/** Whether a version is this one or later, going by its numbers. */
export function isAsNew(version: string, than: string) {
  const [a, b] = [version, than].map((it) => it.split(/[.-]/, 3).map(Number));
  for (const i of [0, 1, 2]) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
}

/** The name that's closest, for one that was mistyped. */
export function closest(name: string, all: string[]) {
  const far = (a: string, b: string) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (const [i, letter] of [...a].entries()) {
      const next = [i + 1];
      for (const [j, other] of [...b].entries())
        next.push(
          Math.min(next[j] + 1, row[j + 1] + 1, row[j] + +(letter !== other)),
        );
      row = next;
    }
    return row[b.length];
  };
  const [best] = all
    .map((id) => ({ id, by: far(name, id) }))
    .sort((a, b) => a.by - b.by);
  return best && best.by <= Math.max(2, name.length / 3) ? best.id : undefined;
}

/** Only these of the sounds there are, in the order there. */
function some(
  takes: FilePreset["takes"],
  asked: string[],
  from: string,
  had: string[] = [],
) {
  const unknown = asked.filter((name) => !Object.hasOwn(takes, name));
  if (unknown.length) {
    const near = unknown.map((name) => closest(name, Object.keys(takes)));
    const hint = near.some(Boolean)
      ? ` Did you mean ${near.filter(Boolean).join(", ")}?`
      : ` There are: ${Object.keys(takes).join(", ")}.`;
    throw new Stop(`${from} has no ${unknown.join(", ")}.${hint}`);
  }
  return Object.fromEntries(
    Object.entries(takes).filter(([name]) => [...asked, ...had].includes(name)),
  );
}

async function named(asked: string) {
  const found = await presetOf(asked);
  if (found && found.id !== THINGS) return found;
  const all = (await listed()).map(({ id }) => id);
  const near = closest(asked.toLowerCase(), all);
  throw new Stop(
    `There's no preset called ${asked}.${near ? ` Did you mean ${near}?` : ""}\nThere are: ${all.join(", ")}.\nHear them on ${libraryUrl}`,
  );
}

/** Runs something, or says that it can't be certain about it. */
function sure<T>(run: () => T): { is: T } | undefined {
  try {
    return { is: run() };
  } catch (error) {
    if (
      error instanceof Unclear ||
      error instanceof Locked ||
      error instanceof Different
    )
      return undefined;
    throw error;
  }
}

/** Where the preset's file goes when nobody knows where the app starts. */
function besideCode(root: string, made: Made) {
  const folder =
    made.home ??
    ["src", "app"]
      .map((name) => join(root, name))
      .find((path) => existsSync(path)) ??
    root;
  const typed = existsSync(join(root, "tsconfig.json"));
  return {
    path: join(folder, `${FILE}.${typed ? "ts" : "js"}`),
    typed,
    from: entryFor(made),
  };
}

/** A preset as an app would have it, with what it has already, and its files. */
async function gather(
  now: Now | undefined,
  found: Found,
  { only, things: also }: Omit<Wanted, "preset"> = {},
) {
  const was = now?.preset?.value;
  const own = found.takes;
  const wasThings = Object.keys(was?.takes ?? {}).filter(
    (name) => !Object.hasOwn(own, name),
  );
  const real =
    also?.length || wasThings.length ? await presetOf(THINGS) : undefined;
  if (also?.length && real) some(real.takes, also, "The real things");
  // Things the app has already stay, as they sound the same in every preset.
  const kept = Object.keys(real?.takes ?? {}).filter(
    (name) => also?.includes(name) || wasThings.includes(name),
  );
  // More of the same preset goes beside what's there, or that would fall silent.
  const had = was?.name === found.name ? Object.keys(was.takes) : [];
  const mine = only?.length ? some(own, only, found.name, had) : own;
  const extra = real ? some(real.takes, kept, "The real things") : {};
  // A file of someone's own, beside the ones that were put there.
  const others = Object.fromEntries(
    Object.entries(was?.takes ?? {}).filter(
      ([name]) =>
        was?.name === found.name &&
        !Object.hasOwn(own, name) &&
        !kept.includes(name),
    ),
  );
  const notes: Notes = { ...real?.uses, ...found.uses };
  const files = await filesOf([
    { id: found.id, takes: mine },
    { id: THINGS, takes: extra },
  ]);

  // Whoever moved the folder, or serves it from somewhere else, keeps that.
  const last = was?.folder.split("/").at(-1);
  const isUsual = last && /^[a-z0-9-]+$/.test(last);
  const preset: FilePreset = {
    name: found.name,
    folder:
      was && isUsual
        ? `${was.folder.slice(0, -last.length)}${found.id}`
        : `/sounds/${found.id}`,
    takes: { ...mine, ...extra, ...others },
  };
  return { preset, notes, files };
}

/** Where its files go, from the app's folder. */
const placeFor = ({ files }: Made, id: string) => join(files, "sounds", id);

/** Puts them there, and gives a function that takes away what's new. */
function putFiles(folder: string, files: Map<string, Buffer>) {
  const isNew = !existsSync(folder);
  mkdirSync(folder, { recursive: true });
  const made: string[] = [];
  for (const [name, sound] of files) {
    const path = join(folder, name);
    if (!existsSync(path)) made.push(path);
    writeFileSync(path, sound);
  }
  return () => {
    for (const path of made) rmSync(path, { force: true });
    if (isNew) rmSync(folder, { recursive: true, force: true });
  };
}

/**
 * Has an app that plays sounds already play this preset instead, for who picked
 * it in the panel. It's all or nothing, and it throws when it can't be certain.
 */
export async function bring(from: string, asked: string, aliases?: Aliases) {
  const app = appAt(from);
  if (!app) throw new Unclear("There's no app here.");
  const { root, uses } = app;
  const made = madeWith(root, uses);
  const found = await named(asked);
  const { preset, notes, files } = await gather(
    playedNow(new Project(root, aliases)),
    found,
  );
  // Again, as fetching all that takes a while.
  const project = new Project(root, aliases);
  const now = playedNow(project);
  if (!now) throw new Unclear("Nobody knows where it plays.");
  const plan = new Plan();
  turnOn(project, made, now, preset, notes, plan);
  // First, as the app asks for them the moment its code has them.
  const undo = putFiles(join(root, placeFor(made, found.id)), files);
  try {
    const wrote = plan.carryOut().map((path) => relative(root, path));
    return { preset, files: wrote };
  } catch (error) {
    undo();
    throw error;
  }
}

export async function add(
  from: string,
  { preset: asked, only, things: also }: Wanted,
  say: (what: string) => void = () => {},
): Promise<Done> {
  const app = appAt(from);
  if (!app)
    throw new Stop(
      `There's no package.json here. Run this in your app's folder. For a page or an app without one, the files are on ${libraryUrl}`,
    );
  const { root, uses, hasOthers } = app;
  const made = madeWith(root, uses);
  if (!made.name && hasOthers)
    throw new Stop(
      `${root} has several projects in it. Run this in the folder of the one that should sound.`,
    );
  if (!made.name && uses("react-native"))
    throw new Stop(
      `${packageName} plays sounds in browsers, and this is a React Native app. The files work there too: ${libraryUrl}`,
    );
  const found = await named(asked);

  // What the app has now, as another preset takes the place of that one.
  const start = sure(() => playedNow(new Project(root, made.aliases)));
  const now: Now | undefined = start?.is;
  const { preset, notes, files } = await gather(now, found, {
    only,
    things: also,
  });
  const was = now?.preset?.value;

  const has = installed(root);
  const isNew = !!has && isAsNew(has, packageVersion);
  let by: string | undefined;
  if (!isNew) {
    const command = commandFor(root, packageVersion).join(" ");
    say(`${has ? "Updating" : "Installing"} ${packageName} (${command})`);
    const why = await install(root, packageVersion);
    if (why)
      throw new Stop(
        `Couldn't install ${packageName}:\n${why}\n\nNothing else has changed. Get this to work, then run the same command again:\n${command}`,
      );
    by = `${packageName} ${packageVersion}`;
  }

  const restart = !!made.needsFiles && !existsSync(join(root, made.files));
  const folder = join(root, placeFor(made, found.id));
  putFiles(folder, files);

  const done: Done = {
    preset,
    isOn: false,
    from: now?.start.from ?? entryFor(made),
    installed: by,
    restart,
    folder: relative(root, folder),
    files: files.size,
    made: [],
    wrote: [],
    left: [],
  };
  if (was && was.folder !== preset.folder) done.before = was.folder;

  const carryOut = (plan: Plan) => {
    const isNew = plan.isNew();
    for (const path of plan.carryOut())
      done[isNew(path) ? "made" : "wrote"].push(relative(root, path));
  };
  const project = () => new Project(root, made.aliases);
  const isOn =
    start &&
    sure(() => {
      const its = project();
      const plan = new Plan();
      done.dropped = turnOn(its, made, playedNow(its), preset, notes, plan);
      carryOut(plan);
    });
  done.isOn = !!isOn;
  if (!isOn) done.left.push(byHand(root, made, preset, notes, done));
  // The panel saves and updates with this. Without it, it still works.
  const { helper } = made;
  if (helper) {
    const isIn = sure(() => {
      const plan = new Plan();
      addHelper(project(), helper, plan);
      carryOut(plan);
    });
    if (!isIn)
      done.left.push({
        what: `For Save and Update in the panel, put this in your ${helper.name} config:`,
        lines: helper.lines,
      });
  }
  return done;
}

/** Makes what it can of it, and says the rest. */
function byHand(
  root: string,
  made: Made,
  preset: FilePreset,
  notes: Notes,
  done: Done,
): Left {
  const { path, typed, from } = besideCode(root, made);
  const isIn =
    existsSync(path) &&
    sure(() => {
      const plan = new Plan();
      rewrite(new Project(root, made.aliases), path, preset, notes, plan);
      return plan.carryOut();
    });
  if (!isIn) writeFileSync(path, presetFile(preset, notes, typed, from));
  done[isIn ? "wrote" : "made"].push(relative(root, path));
  const file = relative(root, path);
  return {
    what: `One thing is left for you. Put this ${made.where}${made.home ? "" : `, with the way to ${file} from there`}:`,
    lines: linesFor(
      made,
      made.home ? `~/${FILE}` : `./${file.replace(/\.[jt]s$/, "")}`,
    ),
  };
}
