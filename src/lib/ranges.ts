// What the sliders behind a set's tuning can hold. Apart from the rest of
// them (controls.ts), as every app with the toolbar tunes its sounds and none
// needs the panel's words.
export const ranges = {
  pitch: { min: 60, max: 4000, step: 1 },
  clickLength: { min: 1, max: 400, step: 1 },
  hold: { min: 0, max: 400, step: 5 },
  decay: { min: 5, max: 2000, step: 1 },
  gap: { min: 15, max: 400, step: 5 },
  echoTime: { min: 20, max: 600, step: 5 },
};

/** The nearest value the slider can hold. */
export function fitTo(key: keyof typeof ranges, value: number) {
  const { min, max, step } = ranges[key];
  return Math.min(Math.max(Math.round(value / step) * step, min), max);
}
