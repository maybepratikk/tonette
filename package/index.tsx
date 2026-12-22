"use client";

import { useEffect, useSyncExternalStore } from "react";
import { listen, type Options } from "../toolbar/listen";
import {
  isMuted,
  onMuted,
  setMuted,
  setSounds,
  type SoundSet,
} from "../toolbar/sounds";

export { animate, motion, motionCss, play, setMuted, sounds } from "./vanilla";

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
      void import("../toolbar/panel").then(({ mount }) => {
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

/** Whether the app is muted in this browser, and a function to change it. */
export function useMuted() {
  return [
    useSyncExternalStore(onMuted, isMuted, () => false),
    setMuted,
  ] as const;
}
