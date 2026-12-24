"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Changes } from "@/lib/changes";
import { listen, type Options } from "../toolbar/listen";
import { isMuted, onMuted, setMuted, type SoundSet } from "../toolbar/sounds";
import { give } from "./give";

export { animate, motion, motionCss, play, setMuted, sounds } from "./vanilla";

export interface SoundsProps extends Options {
  /** The sounds that differ, and any under a name of your own. */
  sounds?: SoundSet;
  /** What's changed about the sounds, as the panel says it. */
  changes?: Changes;
}

/**
 * Put it in the layout once. The app then sounds, and during development it
 * has the panel to change how.
 */
export function Sounds({ sounds, changes, links, typing }: SoundsProps) {
  useEffect(() => listen({ links, typing }), [links, typing]);
  useEffect(() => give({ sounds, changes }), [sounds, changes]);
  useEffect(() => {
    // Builds for production drop all of this, and the panel's file with it.
    if (process.env.NODE_ENV !== "production") {
      let gone = false;
      let remove: (() => void) | undefined;
      void import("./app-react")
        .then(({ panel }) => panel())
        .then(({ mount }) => {
          if (!gone) remove = mount({ sounds, changes }, { links, typing });
        });
      return () => {
        gone = true;
        remove?.();
      };
    }
  }, [sounds, changes, links, typing]);
  return null;
}

/** Whether the app is muted in this browser, and a function to change it. */
export function useMuted() {
  return [
    useSyncExternalStore(onMuted, isMuted, () => false),
    setMuted,
  ] as const;
}
