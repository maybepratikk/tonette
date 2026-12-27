import { statSync } from "node:fs";
import { idOf, type Tag } from "@/lib/studio/saving";
import { moved, type Edit } from "./code";

// What was written here since the server started. A page can still have the
// code from before that, and this tells where something in it is by now.

interface Written {
  /** When the file got what was in it before, and when it got this. */
  since: number;
  at: number;
  was: string;
  text: string;
  edits: Edit[];
}

/** For each file. That's plenty for one that's open in a page. */
const MOST = 50;
const written = new Map<string, Written[]>();

export function remember(path: string, one: Written) {
  written.set(path, [...(written.get(path) ?? []), one].slice(-MOST));
}

/**
 * The code a page has of a file, and where each place in it is by now. Nothing
 * if that can't be told, or if anyone else has changed the file since.
 */
export function codeFrom(
  path: string,
  { made, code }: Pick<Tag, "made" | "code">,
  text: string,
) {
  if (made === undefined && code === undefined) return undefined;
  const isIt = (text: string) => code === undefined || idOf(text) === code;
  if (made === undefined ? isIt(text) : statSync(path).mtimeMs <= made)
    return isIt(text) ? { text, now: (offset: number) => offset } : undefined;
  const all = written.get(path) ?? [];
  const first = all.findLastIndex(({ since, at, was }) =>
    made === undefined ? isIt(was) : since <= made && made < at,
  );
  if (first < 0 || !isIt(all[first].was)) return undefined;
  const after = all.slice(first);
  if (after.some((one, i) => one.text !== (after[i + 1]?.was ?? text)))
    return undefined;
  return {
    text: after[0].was,
    now: (offset: number) =>
      after.reduce<number | undefined>(
        (at, { was, edits }) =>
          at === undefined ? undefined : moved(was, edits, at),
        offset,
      ),
  };
}
