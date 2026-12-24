import type { Sound } from "@/lib/engine";
import { originals, type SoundId } from "@/lib/sounds";
import { claim, listen, type Options } from "../toolbar/listen";
import {
  getVolume,
  isMuted,
  play as playSound,
  setMuted,
  setSounds,
  setVolume,
  type PlayOptions,
  type SoundSet,
} from "../toolbar/sounds";
import { begin, type StartOptions } from "./start";

// Everything that works without React.

export { animate, motion, motionCss } from "@/lib/motion";
export type { Options, PlayOptions, SoundSet };
export { getVolume, isMuted, listen, setMuted, setSounds, setVolume };
export { soundSettings } from "./settings";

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

/**
 * Has the app sound by itself, and during development it has the panel to
 * change how. Gives a function that stops it.
 */
export function start(options: StartOptions = {}) {
  // Builds for production drop all of this, and the panel's file with it.
  if (process.env.NODE_ENV !== "production")
    return begin(options, async () => (await import("./own-react")).panel());
  return begin(options);
}
