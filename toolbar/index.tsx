"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Sound } from "@/lib/engine";
import type { SoundId } from "@/lib/sounds";
import { claim, listen, type Options } from "./listen";
import {
  isMuted,
  onMuted,
  play as playSound,
  setMuted,
  setSounds,
  type PlayOptions,
  type SoundSet,
} from "./sounds";

export type { PlayOptions, SoundSet };
export { setMuted };

export interface SoundsProps extends Options {
  /** The sounds that differ, and any under a name of your own. */
  sounds?: SoundSet;
}

/**
 * Put it in the layout once. The app then sounds, and during development it
 * has the panel to change how.
 */
export function Sounds({ sounds, links, typing }: SoundsProps) {
  useEffect(() => listen({ links, typing }), [links, typing]);
  useEffect(() => setSounds(sounds), [sounds]);
  useEffect(() => {
    // Builds for production drop all of this, and the panel's file with it.
    if (process.env.NODE_ENV !== "production") {
      let gone = false;
      let remove: (() => void) | undefined;
      void import("./panel").then(({ mount }) => {
        if (!gone) remove = mount(sounds, links);
      });
      return () => {
        gone = true;
        remove?.();
      };
    }
  }, [sounds, links]);
  return null;
}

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

/** Whether the app is muted in this browser, and a function to change it. */
export function useMuted() {
  return [
    useSyncExternalStore(onMuted, isMuted, () => false),
    setMuted,
  ] as const;
}
