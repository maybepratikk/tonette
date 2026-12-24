import type { Changes } from "./changes";

// What the panel and the helper in the app's dev server say to each other when
// someone presses Save.

/** An element whose `data-sound` has to change. */
export interface Mark {
  /** The part it's for. */
  key: string;
  /** The value it gets. */
  name: string;
  /** Where its tag is, as in src/card.tsx:12. */
  place: string;
  /** What the tag there is called. */
  tag: string;
  /** Whether it's for only one of them. */
  only: boolean;
  /** The words on it, and its attributes: what's in the code has to fit. */
  text: string;
  attributes: Record<string, string>;
  /**
   * For a component: the tag inside it that's the element. That has to pass on
   * what it's given, or the `data-sound` would get lost.
   */
  through?: { place: string; tag: string };
}

export interface SaveRequest {
  /** The app's `changes`, as it has them now. */
  given: Changes;
  /** What they have to be. */
  next: Changes;
  marks: Mark[];
}

/**
 * What `changes` have to be when some elements are left as they are. What's said
 * about those alone stays out as well, so nothing's in the code that's unused.
 */
export function savedChanges({ given, next }: SaveRequest, left: string[]) {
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
  | "locked";

export interface SaveAnswer {
  /** Whether `changes` are as asked. */
  changes: boolean;
  /** The marks that are in the code now, by their part. */
  marks: string[];
  why?: Reason;
}
