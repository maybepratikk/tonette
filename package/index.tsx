"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { Changes } from "@/lib/changes";
import { listen, type Options } from "../toolbar/listen";
import {
  getVolume,
  isMuted,
  onSettings,
  setMuted,
  setVolume,
  type SoundSet,
} from "../toolbar/sounds";
import { give } from "./give";
import { connect, css, LABELS, NAME, type SettingsLabels } from "./settings";

export {
  animate,
  motion,
  motionCss,
  play,
  setMuted,
  setVolume,
  sounds,
} from "./vanilla";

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
export function Sounds({
  sounds,
  changes,
  links,
  typing,
  hover: given,
}: SoundsProps) {
  // One that's written right there is a new one every time.
  const said = typeof given === "object" ? JSON.stringify(given) : given;
  const hover = useMemo(
    () =>
      typeof said === "string"
        ? (JSON.parse(said) as Exclude<typeof given, string>)
        : said,
    [said],
  );
  useEffect(() => listen({ links, typing, hover }), [links, typing, hover]);
  useEffect(() => give({ sounds, changes }), [sounds, changes]);
  useEffect(() => {
    // Builds for production drop all of this, and the panel's file with it.
    if (process.env.NODE_ENV !== "production") {
      let gone = false;
      let remove: (() => void) | undefined;
      void import("./app-react")
        .then(({ panel }) => panel())
        .then(({ mount }) => {
          if (!gone)
            remove = mount({ sounds, changes, hover }, { links, typing });
        });
      return () => {
        gone = true;
        remove?.();
      };
    }
  }, [sounds, changes, links, typing, hover]);
  return null;
}

/** Whether the app is muted in this browser, and a function to change it. */
export function useMuted() {
  return [
    useSyncExternalStore(onSettings, isMuted, () => false),
    setMuted,
  ] as const;
}

/** How loud this browser wants the app, from 0 to 1, and a function to change it. */
export function useVolume() {
  return [
    useSyncExternalStore(onSettings, getVolume, () => 1),
    setVolume,
  ] as const;
}

export interface SoundSettingsProps {
  /** What it says, in another language or other words. */
  labels?: SettingsLabels;
  className?: string;
}

/**
 * A switch and a volume slider for the app's settings page, for the people who
 * use it. It remembers what they choose in their browser.
 */
export function SoundSettings({ labels, className }: SoundSettingsProps) {
  const stop = useRef<() => void>(undefined);
  // Before it's seen, as only the browser knows what they chose.
  const ref = useCallback((root: HTMLDivElement | null) => {
    stop.current?.();
    stop.current = root ? connect(root) : undefined;
  }, []);
  const { sounds, volume } = { ...LABELS, ...labels };
  return (
    <div ref={ref} className={className ? `${NAME} ${className}` : NAME}>
      <style dangerouslySetInnerHTML={{ __html: css() }} />
      <label>
        {sounds}
        <input type="checkbox" role="switch" defaultChecked />
      </label>
      <label>
        {volume}
        <input
          type="range"
          step={5}
          defaultValue={100}
          data-sound="none"
          data-plays="tap"
        />
      </label>
    </div>
  );
}
