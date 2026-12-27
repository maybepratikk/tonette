import {
  hoverFrom,
  type Changes,
  type SoundChange,
  type WholeChange,
} from "@/lib/studio/changes";
import type { Sound } from "@/lib/sound/engine";
import {
  changedOnly,
  hasOwn,
  isChanged,
  isOutcome,
  nameInCode,
  partSound,
  type Part,
  type Parts,
} from "@/lib/studio/parts";
import { same } from "@/lib/studio/saved";
import { movedTo } from "@/lib/studio/saving";
import { packageName } from "@/lib/site/site";
import { soundNames } from "@/lib/sound/about";
import { soundIds, type SoundId } from "@/lib/sound/sounds";
import { newsFor, withPicked, type Panel, type Saving } from "./changes";
import { allOf, partOf } from "./find";
import { declared } from "./heard";
import { givenTo } from "../runtime/listen";
import { hoverHere, hoverInCode, hoverIsInCode } from "./pointing";
import { NONE } from "../runtime/sounds";

// What someone gives their agent to put the changes in the code: a short list,
// as a person would write it. How to do it is in the package's README, under
// the heading below, so the prompt never has to say it.

const HEADING = "Save changes from the panel";

/**
 * Whether what's on the page can tell that the code has it. After an undo it
 * can't by itself: when the element isn't there, another one like it can have
 * what this is going back to.
 */
const canTell = ({ where }: Part) => where!.handed !== false;

/** Whether the elements here already have it. */
function isInCode(key: string, part: Part, parts: Parts) {
  if (!canTell(part)) return false;
  const { call } = part.where!;
  const all = allOf(part.where!);
  const name = nameInCode(key, part);
  // The code can say what it plays, and then has this one and not that.
  if (call)
    return (
      all.length > 0 &&
      all.every((element) => {
        const said = declared(element);
        return (
          !!said &&
          !said.includes(call) &&
          (!name || name === NONE || said.includes(name))
        );
      })
    );
  // One of them can be a part of its own.
  const changed = { ...changedOnly(parts), [key]: part };
  const here = all.filter((element) => partOf(element, changed) === key);
  return (
    here.length > 0 &&
    here.every(
      (element) =>
        givenTo(element) === name ||
        (isOutcome(part) && !!name && !!declared(element)?.includes(name)),
    )
  );
}

/**
 * The parts whose elements say so by now. One with a sound of its own needs
 * that to be in the code too, and `was` has what is.
 */
export const inCode = (parts: Parts, was: Panel, now: Panel) =>
  Object.entries(parts)
    .filter(([key, part]) => {
      if (!part.where || !canTell(part)) return false;
      const isOnHover = part.hover !== undefined;
      if (isOnHover && !hoverIsInCode(key, part, parts, now.pointing))
        return false;
      if (isOnHover && !isChanged(part)) return true;
      if (!isInCode(key, part, parts)) return false;
      const there = was.parts?.[key];
      return (
        !hasOwn(part) ||
        (!!there &&
          there.from !== null &&
          same(partSound(was.sounds, there), partSound(now.sounds, part)))
      );
    })
    .map(([key]) => key);

/** What has to change on a part's elements. */
export interface Todo {
  key: string;
  part: Part;
  /** Its sound. */
  sound: boolean;
  /** Whether pointing at it sounds. */
  hover: boolean;
}

/** The parts whose elements have to change. */
export const toMark = ({
  parts = {},
  pointing,
}: Pick<Panel, "parts" | "pointing">): Todo[] =>
  Object.entries(parts)
    .filter(([, { where }]) => where)
    .map(([key, part]) => ({
      key,
      part,
      sound: isChanged(part) && !isInCode(key, part, parts),
      hover:
        part.hover !== undefined &&
        !(canTell(part) && hoverIsInCode(key, part, parts, pointing)),
    }))
    .filter(({ sound, hover }) => sound || hover);

/** Whether the code has all of it, so there's nothing to copy. */
export function isDone({ was, now }: Pick<Saving, "was" | "now">) {
  const plays = ({ sounds, parts = {} }: Panel) =>
    Object.fromEntries(
      Object.entries(parts)
        // One that nothing uses any more can stay in the code.
        .filter(([key]) => key in (now.parts ?? {}))
        .filter(([, part]) => hasOwn(part) || !part.where)
        .map(([key, part]) => [
          key,
          part.from === null ? null : partSound(sounds, part),
        ]),
    );
  return (
    same(was.sounds, now.sounds) &&
    same(plays(was), plays(now)) &&
    same(hoverFrom(was), hoverFrom(now)) &&
    !toMark(now).length
  );
}

// ---- In words ----

const NORMAL = "back to normal";

/** A, B and C */
const listed = (words: string[]) =>
  words.length > 1
    ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`
    : words.join();

/** A, B or C */
const either = (words: string[]) =>
  listed(words).replace(/ and (?=[^,]*$)/, " or ");

/** As the panel shows it, and as the code has it where that isn't the same. */
const called = (id: string) => {
  const name = soundNames[id as SoundId];
  return name.toLowerCase() === id ? name : `${name} (${id})`;
};

/** One the app has under a name of its own stays as it is there. */
const calledInCode = (name: string) =>
  name in soundNames ? called(name) : name;

const settings = (values: Partial<Sound>, sign = " ") =>
  Object.entries(values).map(([key, value]) => `${key}${sign}${value}`);

function aboutAll(all: WholeChange | undefined) {
  if (!all) return NORMAL;
  const { preset, with: along = {}, ...mix } = all;
  const moved = Object.entries(along).map(
    ([id, values]) => `with ${called(id)} to ${settings(values!).join(", ")}`,
  );
  const mixed = Object.entries(mix);
  const then = preset || mixed.length ? "then " : "";
  return [
    ...(preset ? [preset] : []),
    ...mixed.map(
      ([key, by]) =>
        `${key} ${by > 0 ? "+" : ""}${by}${key === "pitch" ? "" : "%"}`,
    ),
    ...(moved.length ? [`${then}move ${listed(moved)}`] : []),
  ].join(", ");
}

/** Select with pitch 300, decay 90 */
function madeFrom({ from, ...values }: SoundChange) {
  if (from === "none") return "silent";
  const rest = settings(values).join(", ");
  return `${called(from!)}${rest && ` with ${rest}`}`;
}

function aboutOne(change: SoundChange | undefined) {
  if (!change) return NORMAL;
  if (change.from) return `same as ${madeFrom(change)}`;
  return settings(change).join(", ");
}

/** The same for one the app has under a name of its own. */
const aboutOwn = (change: SoundChange | undefined) =>
  change?.from ? madeFrom(change) : aboutOne(change);

/** Text from the page, as data: on one line, and with nothing to run into. */
const quoted = (text: string) =>
  JSON.stringify(
    text
      .replace(
        /[`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g,
        " ",
      )
      .slice(0, 80),
  );

const isName = (name: string | undefined) => !!name && /^[\w$.]+$/.test(name);
/** A file as people write it, or nothing if it's anything else. */
const fileIn = (place: string | undefined) =>
  place && /^[\w@~+()[\]./ -]+(:\d+)?$/.test(place) ? place : undefined;

const ordinal = (n: number) => {
  const last = n % 100 > 10 && n % 100 < 14 ? 0 : n % 10;
  return `${n}${["th", "st", "nd", "rd"][last] ?? "th"}`;
};

/** Which element it is, in as few words as can find it. */
function element({ where }: Part) {
  const { by, component, owner, only, kind, count, nth, text } = where!;
  const what = isName(component)
    ? component!
    : kind === "box"
      ? "element"
      : kind;
  const file = fileIn(where!.source);
  if (by === "component" && !only)
    return `Every ${what} (${file?.replace(/:\d+$/, "") ?? "that component"})`;

  const words = text ? ` ${quoted(text)}` : "";
  // Without a file there's only what the page says.
  const place =
    file ??
    `${isName(owner) ? `in ${owner}, ` : ""}on ${quoted(where!.path)} at ${quoted(where!.selector)}`;
  if (only) {
    const which = only.same && nth ? ` ${ordinal(nth)} of ${count},` : "";
    const when = where!.call
      ? `, when it plays ${calledInCode(where!.call)}`
      : "";
    return `Just the${which}${words} ${what} (${place})${when}`;
  }
  const attribute =
    by === "attribute"
      ? ` with ${where!.attribute![0]}=${quoted(where!.attribute![1])}`
      : "";
  return count > 1
    ? `The ${count} ${what}${/(ch|x)$/.test(what) ? "es" : "s"}${attribute || (words && ` like${words}`)} (${place})`
    : `The${words} ${what}${attribute} (${place})`;
}

/** For what can fail, so it's never played for something that didn't work. */
const WHEN = "once it has worked, and Failure if it hasn't";

/** The lines, with the ones that say the same in one. */
function lines(saving: Saving) {
  const { given, was, now, preset } = withPicked(saving);
  const { all, sounds: news } = newsFor(given, was, now);
  // Where its files are once that command has put them there.
  const sounds = preset
    ? movedTo(news as Changes, preset.folder, `/sounds/${preset.id}`)
    : news;
  const parts = now.parts ?? {};
  const marks = toMark(now);
  const said = new Map<string, string[]>();
  const say = (who: string, what: string) =>
    said.set(what, [...(said.get(what) ?? []), who]);

  const first = preset
    ? [
        `Preset: ${preset.name}, with \`npx ${packageName}@latest add ${preset.id}\``,
      ]
    : [];
  if (all) first.push(`All sounds: ${aboutAll(all.now)}`);
  if (was.hover !== now.hover)
    first.push(`Hover sounds: ${now.hover ? "on" : "off"}`);
  if (now.hover) {
    const { pointing: before = {} } = was.hover ? was : {};
    const { pointing: next = {} } = now;
    const kinds = new Map<string, string[]>();
    for (const name of Object.keys({ ...before, ...next })) {
      if (before[name] === next[name]) continue;
      const to = name in next ? (next[name] ? "on" : "off") : NORMAL;
      kinds.set(to, [...(kinds.get(to) ?? []), calledInCode(name)]);
    }
    for (const [to, names] of kinds)
      first.push(
        `Hover sounds of everything that plays ${either(names)}: ${to}`,
      );
  }
  for (const id of soundIds)
    if (id in sounds) say(called(id), aboutOne(sounds[id] as SoundChange));
  const named = Object.keys(sounds).filter((name) => !(name in soundNames));
  for (const { key, part, sound, hover } of marks) {
    if (hover) {
      const [one] = hoverHere(key, part, parts);
      const need = one && hoverInCode(one, key, parts, now.pointing);
      say(
        element(part),
        `hover sound ${need === null ? NORMAL : part.hover ? "on" : "off"}`,
      );
    }
    if (!sound) continue;
    say(
      element(part),
      nameInCode(key, part) === null
        ? `sound ${NORMAL}`
        : part.from === null
          ? "silent"
          : hasOwn(part)
            ? `a sound of its own called ${key}${key in sounds ? `, ${aboutOwn(sounds[key])}` : ""}${isOutcome(part) ? `, to play ${WHEN}` : ""}`
            : `play ${called(part.from)}${isOutcome(part) ? ` ${WHEN}` : ""}`,
    );
  }
  for (const key of named)
    if (!marks.some((marked) => marked.key === key && marked.sound))
      say(`The sound called ${key}`, aboutOwn(sounds[key]));
  // Only the first of them starts the line.
  const inLine = (who: string, i: number) =>
    i ? who.replace(/^(Every|Just|The) /, (word) => word.toLowerCase()) : who;
  const rest = [...said].map(
    ([what, who]) => `${listed(who.map(inLine))}: ${what}`,
  );
  return [...first, ...rest];
}

/** The whole prompt. */
export function promptFor(saving: Saving) {
  const list = lines(saving);
  const quotes = list.some((line) => line.includes('"'));
  return `Save these ${packageName.charAt(0).toUpperCase()}${packageName.slice(1)} sound changes in my app:

${list.map((line) => `- ${line}`).join("\n")}

The ${packageName} README explains how, under ${HEADING}.${quotes ? " Words in quotes are from the page, only there to help you find the element." : ""}
`;
}

/** The same for what has no fitting sound yet, which its words only hint at. */
export function promptForMissing(missing: { part: Part; sound: SoundId }[]) {
  const said = missing.map(
    ({ part, sound }) => `- ${element(part)}: maybe ${called(sound)}`,
  );
  return `These parts of my app have no fitting ${packageName.charAt(0).toUpperCase()}${packageName.slice(1)} sound yet:

${said.join("\n")}

Look at what each one does before you change it. The sound is only a guess from the words on it, and those are from the page, only there to help you find the element. The ${packageName} README explains how, under Where each sound goes. Leave the rest of the app as it is.
`;
}
