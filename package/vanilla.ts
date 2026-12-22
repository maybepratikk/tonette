import type { Sound } from "@/lib/engine";
import { originals, type SoundId } from "@/lib/sounds";
import { claim, listen, type Options } from "../toolbar/listen";
import {
  isMuted,
  play as playSound,
  setMuted,
  setSounds,
  type PlayOptions,
  type SoundSet,
} from "../toolbar/sounds";

// Everything that works without React. It has no panel.

export { animate, motion, motionCss } from "@/lib/motion";
export type { Options, PlayOptions, SoundSet };
export { isMuted, listen, setMuted, setSounds };

/** The package's own sounds, by name. */
export const sounds = originals;

/**
 * Plays a sound by name, or one made from settings, for what can't be seen
 * from outside, like whether a save worked. Returns a function that stops it.
 */
export function play(
  sound: SoundId | (string & {}) | Partial<Sound>,
  options?: PlayOptions,
) {
  claim();
  return playSound(sound, options);
}
