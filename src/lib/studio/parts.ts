import { madeFrom } from "./changes";
import { about } from "../sound/about";
import { isReal, type Sound } from "../sound/engine";
import type { Sounds } from "../sound/match";
import type { Place } from "./saving";
import { applyEditsTo, withValues, type Edits } from "../sound/set";
import { originals, soundIds, type SoundId } from "../sound/sounds";

// Parts of someone's app with a sound of their own, like its tiles. The
// toolbar picks them. Each starts from one of the sounds and follows it, so it
// moves with the set, but what's changed on it stays on it.

/** How to find a part in the app, and what to say about it. */
export interface Where {
  /** What it is, in a word or two: button, switch. */
  kind: string;
  tag: string;
  role: string | null;
  /** What tells the ones alike from the rest. */
  by: "component" | "source" | "attribute" | "shape";
  /** The name of the component it is. */
  component?: string;
  /** The component it's written in, when it isn't one itself. */
  owner?: string;
  /** Where React says it was made, as the browser sees that file. */
  site?: string;
  attribute?: [name: string, value: string];
  classes: string[];
  /** The tags right inside it. */
  inside: string;
  /** Only this one of them. */
  only?: {
    path: string;
    text: string;
    id: string;
    index: number;
    /** Whether others like it say the same. */
    same?: boolean;
  };
  /**
   * The sound its code plays that this is about, by the name in that `play`.
   * Left out, it's the one it makes by itself.
   */
  call?: string;
  /**
   * Whether it only made the usual sound for a press, or none, so nothing in
   * the code said what it does.
   */
  asks?: boolean;
  /** What it plays without this. Null is nothing. */
  was: SoundId | null;
  /** Whether its code gives it a sound of its own by now. */
  named?: boolean;
  /** What it plays while its code says nothing about it. Left out, it did. */
  unsaid?: SoundId | null;
  /**
   * Whether what's changed since it was last in the code is written by now, or
   * given to an agent. Left out, it never was in there.
   */
  handed?: boolean;
  /** What a page that plays its own sounds says it plays. */
  told?: SoundId;

  // The rest is only for the prompt.
  text: string;
  selector: string;
  path: string;
  count: number;
  /** Which of the ones alike it is, when it's only one. */
  nth?: number;
  /** The file and line it's written at, once they're known. */
  source?: string;
  /** The same for where that component is used. */
  used?: string;
  /** What Save goes by, once that's known for certain. */
  at?: Place;
}

export interface Part {
  label: string;
  /** The sound it plays, or starts from. Null is none. */
  from: SoundId | null;
  /** How it differs from that sound, while it's linked. */
  edits?: Edits;
  /** The settings it has to itself. */
  detached?: Partial<Sound>;
  /** Whether pointing at it sounds, where that isn't as it would be. */
  hover?: boolean;
  /** What it played before it was changed. */
  before?: Pick<Part, "from" | "edits" | "detached">;
  /** Where it is, for one that isn't in the code yet. */
  where?: Where;
}

/** By the name it has in the code. */
export type Parts = Record<string, Part>;

/** A part as it was before it was changed. */
export const plain = ({ label, from, before, where }: Part): Part => ({
  label,
  before,
  where,
  ...(before ?? { from }),
});

/** Whether it has settings of its own, and not only another sound. */
export const hasOwn = ({ edits, detached }: Part) =>
  Object.keys({ ...edits, ...detached }).length > 0;

/** Whether it plays anything else than it would, and not only on hover. */
export const isChanged = (part: Part) =>
  !part.where ||
  !!part.where.named ||
  hasOwn(part) ||
  part.from !== part.where.was;

/** Whether it's as it was while its code said nothing about it. */
export const isUnsaid = (part: Part) =>
  !!part.where &&
  !part.where.call &&
  !hasOwn(part) &&
  part.from === part.where.unsaid;

/** What a part's data-sound has to be. Null is none at all. */
export const nameInCode = (key: string, part: Part) =>
  isUnsaid(part)
    ? null
    : part.from === null
      ? "none"
      : hasOwn(part) || !part.where
        ? key
        : part.from;

/** Only the parts that do. */
export const changedOnly = (parts: Parts): Parts =>
  Object.fromEntries(Object.entries(parts).filter(([, one]) => isChanged(one)));

/** Whether its sound is for what comes of a press, and not for the press. */
export const isOutcome = ({ from, where }: Part) =>
  !!where?.asks && !!from && !!about[from]?.canFail;

/** What a part plays. */
export const partSound = (sounds: Sounds, part: Part): Sound =>
  madeFrom(
    applyEditsTo(sounds[part.from ?? "tap"], part.edits),
    part.detached ?? {},
  );

/** A sound someone's code has under a name of its own, as a part. */
export function partFrom(name: string, sound: Sound, sounds: Sounds): Part {
  const keys = Object.keys(sound) as (keyof Sound)[];
  // The one it was most likely made from.
  const alike = (id: SoundId) =>
    keys.filter((key) => sounds[id][key] === sound[key]).length;
  const from = soundIds.reduce((best, id) =>
    alike(id) > alike(best) ? id : best,
  );
  return { label: titled(name), from, ...howItDiffers(sounds[from], sound) };
}

export function difference(from: Sound, to: Sound): Partial<Sound> {
  const keys = (Object.keys(to) as (keyof Sound)[]).filter(
    (key) => from[key] !== to[key],
  );
  return {
    ...Object.fromEntries(keys.map((key) => [key, to[key]])),
    ...(isReal(from) && !to.real && { real: "none" }),
  };
}

/** What makes one sound into another, exactly. */
export function howItDiffers(
  from: Sound,
  to: Sound,
): Pick<Part, "edits" | "detached"> {
  const edits = withValues(from, undefined, to);
  const made = applyEditsTo(from, edits);
  const keys = Object.keys(to) as (keyof Sound)[];
  // Between two steps of a slider there's no edit that lands on it.
  const off = keys.filter((key) => made[key] !== to[key]);
  const detached: Partial<Sound> = {
    ...Object.fromEntries(off.map((key) => [key, to[key]])),
    ...(isReal(from) && !to.real && { real: "none" }),
  };
  return {
    ...(edits && { edits }),
    ...(Object.keys(detached).length && { detached }),
  };
}

/** planCard as people read it: Plan card. */
export function titled(name: string) {
  const words = name
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[-_\s]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A name for the code that no sound or other part has. */
export function nameFor(words: string, kind: string, taken: Parts = {}) {
  const camel = (text: string) =>
    text
      .normalize("NFKD")
      .replace(/([a-z\d])([A-Z])/g, "$1 $2")
      .split(/[^A-Za-z\d]+/)
      .filter(Boolean)
      .map((word, i) =>
        i
          ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          : word.toLowerCase(),
      )
      .join("")
      .replace(/^\d+/, "");
  const free = (name: string) =>
    name &&
    name !== "none" &&
    name !== "all" &&
    !(name in originals) &&
    !(name in taken);
  const name = camel(words) || camel(kind) || "part";
  if (free(name)) return name;
  const longer = camel(`${name} ${kind}`);
  if (longer !== name && free(longer)) return longer;
  for (let i = 2; ; i++) if (free(`${name}${i}`)) return `${name}${i}`;
}
