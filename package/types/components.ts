import type { SoundSet, StartOptions } from "./vanilla.js";

export {
  animate,
  motion,
  motionCss,
  play,
  setMuted,
  setVolume,
  sounds,
} from "./vanilla.js";
export type {
  Changes,
  FilePreset,
  Motion,
  PlayOptions,
  PresetName,
  SettingsLabels,
  Sound,
  SoundChange,
  SoundName,
  SoundSet,
  WholeChange,
} from "./vanilla.js";

export interface SoundsProps extends StartOptions {
  /**
   * The sounds that differ, and any under a name of your own. An element with
   * data-sound="name" plays that one instead of its usual sound, and with
   * data-sound="none" it's silent.
   */
  sounds?: SoundSet;
}
