import type { Options } from "../../package/types/vanilla";
import { claim, listen } from "../../runtime/listen";
import { play, prepare } from "./sounds";

// What people get with the files, and all they need to play them. `build.mjs`
// makes one file of it, without anything else of Tonette in it.

export { getVolume, isMuted, setMuted, setVolume } from "./sounds";

declare const takes: Record<string, number>;

/** What nearly every app plays, and what has to be there at once. */
const FIRST =
  "click toggle-on toggle-off check uncheck select tab open close expand collapse dialog success error";
/** With no more than this many, all of them may as well be loaded. */
const FEW = 24;

export function prepareSounds(names?: string[]): void {
  const all = Object.keys(takes);
  prepare(names ?? (all.length > FEW ? FIRST.split(" ") : all));
}

export function startSounds(options: Options = {}): () => void {
  // An app can be drawn on a server first.
  if (typeof window === "undefined") return () => {};
  prepareSounds();
  return listen(options);
}

export function playSound(name: string): () => void {
  claim();
  return play(name);
}
