import { defaults, type Sound } from "./engine";

/**
 * The settings of a sound that's a file, as it comes. Each one then says how
 * far it is from this. Apart from what plays them, as the sliders need it too.
 */
export const asItComes: Sound = {
  ...defaults,
  pitch: 440,
  decay: 1000,
  strike: 0.5,
  // Halfway, so that there's room to go louder.
  volume: 0.5,
};
