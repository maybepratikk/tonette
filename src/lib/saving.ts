import type { Changes, Hover } from "./changes";

// What the panel and the helper in the app's dev server say to each other when
// someone presses Save.

interface Tag {
  /** Where it starts, as in src/card.tsx:12. */
  place: string;
  /**
   * When the page got the code that says so, if it can tell. In a file that was
   * written after that, it can be on another line.
   */
  made?: number;
  /** What it's called there. */
  tag: string;
}

/** An element whose `data-sound` or `data-hover-sound` has to change. */
export interface Mark extends Tag {
  /** The part it's for. */
  key: string;
  /** The value it gets. Left out, that stays as it is. */
  name?: string;
  /** The same for its `data-hover-sound`. None takes it out. */
  hover?: "on" | "off" | "none";
  /** The component whose code that's in, where it has a name. */
  within?: string;
  /** Whether it's for only one of them. */
  only: boolean;
  /** The words on it, and its attributes: what's in the code has to fit. */
  text: string;
  attributes: Record<string, string>;
  /**
   * For a component: the tag inside it that's the element. That has to pass on
   * what it's given, or the `data-sound` would get lost.
   */
  through?: Tag;
}

export interface SaveRequest {
  /** The app's `changes`, as it has them now. */
  given: Changes;
  /** What they have to be. */
  next: Changes;
  marks: Mark[];
  /** Whether pointing at something sounds, once that's to change. */
  hover?: { given: Hover; next: Hover };
}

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
  | "broken";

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
}
