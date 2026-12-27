import type { PlayOptions as EngineOptions, Sound } from "@/lib/sound/engine";
import type { Motion } from "@/lib/sound/motion";
import type { SoundId as SoundName } from "@/lib/sound/sounds";
import type {
  Changes,
  FilePreset,
  PresetName,
  SoundChange,
  WholeChange,
} from "@/lib/studio/changes";

export type {
  Changes,
  FilePreset,
  Motion,
  PresetName,
  Sound,
  SoundChange,
  SoundName,
  WholeChange,
};
export { animate, motion, motionCss } from "@/lib/sound/motion";

/** The sounds that differ, and any under a name of your own. */
export type SoundSet = { [K in SoundName]?: Partial<Sound> } & {
  [name: string]: Partial<Sound> | undefined;
};

export interface PlayOptions extends EngineOptions {
  /** An element to move with the sound. */
  on?: Element | null;
}

export interface Options {
  /** Plain links sound like buttons. Off unless asked for. */
  links?: boolean;
  /** Typing in a field sounds. Off unless asked for. */
  typing?: boolean;
  /**
   * Pointing at a button, a link, a tab or a menu item sounds, very quietly.
   * Off unless asked for. A sound of your own called `hover` replaces it.
   * `{ tap: false }` turns it on, but not for what plays Tap. One element has
   * `data-hover-sound="off"`, or "on".
   */
  hover?: boolean | { [sound: string]: boolean };
}

/** The package's own sounds, by name. */
export declare const sounds: Record<SoundName, Sound>;
/** Plays a sound, for what can't be seen from outside, like a finished save. */
export declare function play(
  sound: SoundName | (string & {}) | Partial<Sound>,
  options?: PlayOptions,
): () => void;
/**
 * Plays these from now on, and the package's own for what they leave out.
 * With React, give them to `<Sounds />` instead.
 */
export declare function setSounds(sounds?: SoundSet): void;
/**
 * Has buttons, switches, menus and the like sound by themselves, and gives a
 * function that stops it. With React, `<Sounds />` does this.
 */
export declare function listen(options?: Options): () => void;

export interface StartOptions extends Options {
  /** The files that `tonette add` put in your app, in place of its sounds. */
  preset?: FilePreset;
  /** The sounds that differ, and any under a name of your own. */
  sounds?: SoundSet;
  /**
   * What's different about the sounds, on top of `sounds`. The panel says it
   * in the same words, and saves it here.
   */
  changes?: Changes;
}
/**
 * Has the app sound by itself, with a panel in development, and gives a
 * function that stops it. With React, `<Sounds />` does this.
 */
export declare function start(options?: StartOptions): () => void;

/** Mutes the app in this browser until it's turned back on. */
export declare function setMuted(muted: boolean): void;
/** Whether this browser is muted. */
export declare function isMuted(): boolean;
/** Turns the app down in this browser. 1 is as loud as it was made, 0 silent. */
export declare function setVolume(volume: number): void;
/** How loud this browser wants the app, from 0 to 1. */
export declare function getVolume(): number;

export interface SettingsLabels {
  /** For the switch. "Sounds" unless you say so. */
  sounds?: string;
  /** For the slider. "Volume" unless you say so. */
  volume?: string;
}
/**
 * Puts a switch and a volume slider for your app's sounds in an element, for
 * the people who use it. Gives a function that takes them away. With React,
 * `<SoundSettings />` does this.
 */
export declare function soundSettings(
  into: Element,
  options?: { labels?: SettingsLabels },
): () => void;
