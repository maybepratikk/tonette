import type { DefineComponent, WritableComputedRef } from "vue";
import type { SoundsProps } from "./components.js";
import type { SettingsLabels } from "./vanilla.js";

export * from "./components.js";

/** Put it in App.vue once. The app then sounds, with a panel in development. */
export declare const Sounds: DefineComponent<SoundsProps>;
/** Whether the app is muted in this browser. Set it to change that. */
export declare function useMuted(): WritableComputedRef<boolean>;
/** How loud this browser wants the app, from 0 to 1. Set it to change that. */
export declare function useVolume(): WritableComputedRef<number>;

export interface SoundSettingsProps {
  /** What it says, in another language or other words. */
  labels?: SettingsLabels;
}
/**
 * A switch and a volume slider for your app's settings page, for the people who
 * use it. It has your app's font and colour, and `--tonette-accent` gives it
 * another. What they choose stays in their browser.
 */
export declare const SoundSettings: DefineComponent<SoundSettingsProps>;
