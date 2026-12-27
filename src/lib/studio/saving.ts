import type { Changes, FilePreset, Hover, SoundChange } from "./changes";

// What the panel and the helper in the app's dev server say to each other when
// someone presses Save.

/**
 * What says where a Vue element is written, during development only: an
 * attribute on the element, and a key in the props of a component, as Vue warns
 * about attributes that it can't hand on. Each is what `markOf` gives.
 */
export const AT = "data-tonette-at";
export const AT_KEY = "tonette-at";
/** The same once more, for a component that's all there is in a template. */
export const ROOT_KEY = "tonette-root";

export const markOf = (
  file: string,
  { line, column }: { line: number; column: number },
  code: string,
) => `${file}:${line}:${column} ${code}`;

/** What that said, or nothing if it's anything else. */
export function readMark(mark: unknown) {
  const [, file, line, column, code] =
    (typeof mark === "string" && mark.match(/^(.+):(\d+):(\d+) (\w+)$/)) || [];
  return file
    ? { file, line: Number(line), column: Number(column), code }
    : undefined;
}

export interface Tag {
  /** Where it starts, as in src/card.tsx:12. */
  place: string;
  /** Where in that line, from 1, if it can tell. */
  column?: number;
  /**
   * When the page got the code that says so, if it can tell. In a file that was
   * written after that, it can be on another line.
   */
  made?: number;
  /** Which code that is, by `idOf`, for when a time can't tell or isn't enough. */
  code?: string;
  /** What it's called there. */
  tag: string;
}

/** Where an element is in the code. */
export interface Place extends Tag {
  /** The component whose code that's in, where it has a name. */
  within?: string;
  /**
   * For a component: the tag inside it that's the element. That has to pass on
   * what it's given, or the `data-sound` would get lost.
   */
  through?: Tag;
}

/** Tells one text from another. How its lines end doesn't count. */
export function idOf(text: string) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const char of text.replace(/^\ufeff/, "").replace(/\r\n/g, "\n")) {
    const code = char.codePointAt(0)!;
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a =
    Math.imul(a ^ (a >>> 16), 2246822507) ^
    Math.imul(b ^ (b >>> 13), 3266489909);
  b =
    Math.imul(b ^ (b >>> 16), 2246822507) ^
    Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** An element whose `data-sound` or `data-hover-sound` has to change. */
export interface Mark extends Place {
  /** The part it's for. */
  key: string;
  /** The value it gets. Null takes it out. Left out, that stays as it is. */
  name?: string | null;
  /** The same for its `data-hover-sound`. None takes it out. */
  hover?: "on" | "off" | "none";
  /** Whether it's for only one of them. */
  only: boolean;
  /** The words on it, and its attributes: what's in the code has to fit. */
  text: string;
  attributes: Record<string, string>;
}

export interface SaveRequest {
  /** The app's `changes`, as it has them now. */
  given: Changes;
  /** What they have to be. */
  next: Changes;
  marks: Mark[];
  /** Whether pointing at something sounds, once that's to change. */
  hover?: { given: Hover; next: Hover };
  /**
   * A preset of the library that the app has to have first, by its name there.
   * What's in `next` goes on top of that.
   */
  preset?: string;
}

/** The app's `changes` without a preset of the panel's, as another one comes. */
export function withoutPreset({ all, ...rest }: Changes): Changes {
  const its = { ...all };
  delete its.preset;
  return Object.keys(its).length ? { all: its, ...rest } : rest;
}

/** The same with files that are somewhere else by now. */
export const movedTo = <T extends object>(all: T, from: string, to: string) =>
  Object.fromEntries(
    Object.entries(all).map(([name, change]) => {
      const { real } = (change ?? {}) as SoundChange;
      return [
        name,
        real?.startsWith(`${from}/`)
          ? { ...change, real: `${to}${real.slice(from.length)}` }
          : change,
      ];
    }),
  ) as T;

/**
 * What `changes` have to be when some elements are left as they are. What's said
 * about those alone stays out as well, so nothing's in the code that's unused.
 */
export function savedChanges(
  { given, next }: Pick<SaveRequest, "given" | "next">,
  left: string[],
) {
  const saved = { ...next };
  for (const key of left) if (!Object.hasOwn(given, key)) delete saved[key];
  return saved;
}

/** Why something was left as it was. */
export type Reason =
  /** The file has something else than the app plays. */
  | "different"
  /** It isn't written in a way that can be changed with certainty. */
  | "unclear"
  /** It can't be written to. */
  | "locked"
  /** A file of it can't be read, as there's an error in it. */
  | "broken"
  /** The library can't be reached, and that's where a preset comes from. */
  | "away";

export interface SaveAnswer {
  /** Whether `changes` are as asked. */
  changes: boolean;
  /** Whether anything was written for it. */
  wrote: boolean;
  /** The marks that are in the code now, by their part. */
  marks: string[];
  why?: Reason;
  /** The one that's broken, from the project's folder. */
  file?: string;
  /** The preset of the library that the app has now, if it was asked for. */
  preset?: FilePreset;
}
