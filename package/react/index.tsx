"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { listen } from "../../runtime/listen";
import {
  getVolume,
  isMuted,
  onSettings,
  setMuted,
  setVolume,
} from "../../runtime/sounds";
import { give } from "../core/give";
import { connect, css, LABELS, NAME } from "../core/settings";
import type { ToGive, ToListen } from "../core/start";
import type { SoundSettingsProps, SoundsProps } from "../types/index";

export {
  animate,
  motion,
  motionCss,
  play,
  setMuted,
  setVolume,
  sounds,
} from "../core/vanilla";

/**
 * Put it in the layout once. The app then sounds, and during development it
 * has the panel to change how.
 */
export function Sounds({
  preset,
  sounds,
  changes,
  links,
  typing,
  hover: given,
}: SoundsProps): ReactNode {
  // One that's written right there is a new one every time.
  const said = typeof given === "object" ? JSON.stringify(given) : given;
  const hover = useMemo(
    () =>
      typeof said === "string"
        ? (JSON.parse(said) as Exclude<typeof given, string>)
        : said,
    [said],
  );
  useEffect(
    () => listen({ links, typing, hover } satisfies ToListen),
    [links, typing, hover],
  );
  useEffect(
    () => give({ preset, sounds, changes } satisfies ToGive),
    [preset, sounds, changes],
  );
  useEffect(() => {
    // Builds for production drop all of this, and the panel's file with it.
    if (process.env.NODE_ENV !== "production") {
      let gone = false;
      let remove: (() => void) | undefined;
      void import("../panel/app-react")
        .then(({ panel }) => panel())
        .then(({ mount }) => {
          if (!gone)
            remove = mount(
              { preset, sounds, changes, hover },
              { links, typing },
            );
        });
      return () => {
        gone = true;
        remove?.();
      };
    }
  }, [preset, sounds, changes, links, typing, hover]);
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

/**
 * A switch and a volume slider for the app's settings page, for the people who
 * use it. It remembers what they choose in their browser.
 */
export function SoundSettings({
  labels,
  className,
}: SoundSettingsProps): ReactNode {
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
