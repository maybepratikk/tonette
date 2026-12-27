import { fileOf, sets, type SetId } from "./library";
import { loadFile, playPath } from "../sound/play-files";

/** Has a few sounds of a preset ready, so that a press is heard at once. */
export const prepareSome = (set: SetId, sounds: string[], take?: number) =>
  Promise.allSettled(sounds.map((id) => loadFile(fileOf(set, id, take))));

/** What the picker plays, from every preset, as any may be next. */
export function prepareChoosing() {
  for (const { id } of sets) prepareSome(id, ["select"]);
}

/** Plays a sound now. Returns a function that stops it early. */
export const playFile = (
  set: SetId,
  sound: string,
  take?: number,
): (() => void) => playPath(fileOf(set, sound, take));
