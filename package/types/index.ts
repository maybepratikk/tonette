import type { ReactNode } from "react";
import type { SoundsProps } from "./components.js";
import type { SettingsLabels, setMuted, setVolume } from "./vanilla.js";

export * from "./components.js";

/** Put it in the layout once. The app then sounds, with a panel in development. */
export declare function Sounds(props: SoundsProps): ReactNode;
/** Whether the app is muted in this browser, and a function to change it. */
export declare function useMuted(): readonly [boolean, typeof setMuted];
/** How loud this browser wants the app, from 0 to 1, and a function to change it. */
export declare function useVolume(): readonly [number, typeof setVolume];

export interface SoundSettingsProps {
  /** What it says, in another language or other words. */
  labels?: SettingsLabels;
  className?: string;
}
/**
 * A switch and a volume slider for your app's settings page, for the people who
 * use it. It has your app's font and colour, and `--tonette-accent` gives it
 * another. What they choose stays in their browser.
 */
export declare function SoundSettings(props: SoundSettingsProps): ReactNode;
