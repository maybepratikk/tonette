"use client";

import { useEffect, useSyncExternalStore } from "react";
import { complete, withChanges, type Changes, type Given } from "@/lib/changes";
import type { Sounds as Set } from "@/lib/match";
import { originals } from "@/lib/sounds";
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
  /** What's changed about the sounds, as the panel says it. */
  changes?: Changes;
}

/** Plays the app's sounds. Gives a function for when they're others. */
function use({ sounds, changes }: Given) {
  if (!changes) return setSounds(sounds as SoundSet);
  const own = complete(originals, sounds);
  setSounds(withChanges(own, changes));
  const { all } = changes;
  if (!all) return;
  let gone = false;
  // Only an app that changes them all together needs to work them out.
  void import("./whole").then(({ whole }) => {
    if (gone) return;
    setSounds(withChanges({ ...own, ...whole(own as Set, all) }, changes));
  });
  return () => {
    gone = true;
  };
}

/**
 * Put it in the layout once. The app then sounds, and during development it
 * has the panel to change how.
 */
export function Sounds({ sounds, changes, links, typing }: SoundsProps) {
  useEffect(() => listen({ links, typing }), [links, typing]);
  useEffect(() => use({ sounds, changes }), [sounds, changes]);
  useEffect(() => {
    // Builds for production drop all of this, and the panel's file with it.
    if (process.env.NODE_ENV !== "production") {
      let gone = false;
      let remove: (() => void) | undefined;
      void import("../toolbar/panel").then(({ mount }) => {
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
