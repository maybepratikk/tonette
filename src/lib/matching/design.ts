import { defaults, type Sound } from "../sound/engine";

/** What a sound set can be made from: how an interface looks and moves. */
export interface Design {
  /** The corners of its buttons. */
  buttons: Corner;
  /** How long things take to move, in milliseconds. */
  duration: number;
  /** The easing curve, as in cubic-bezier(). */
  easing: Easing;
  /** Typical padding and gaps, in pixels. */
  space: number;
  /** How light the page is, 0 to 1. */
  light: number;
}

/** A radius in pixels, or fully round however tall it is. */
export type Corner = number | "round";

export type Easing = readonly [number, number, number, number];

export const easings: { name: string; easing: Easing }[] = [
  { name: "Out", easing: [0.23, 1, 0.32, 1] },
  { name: "In out", easing: [0.77, 0, 0.175, 1] },
  { name: "Linear", easing: [0, 0, 1, 1] },
  { name: "Spring", easing: [0.34, 1.56, 0.64, 1] },
];

const ranges = {
  corner: { min: 0, max: 32 },
  duration: { min: 80, max: 600 },
  space: { min: 4, max: 48 },
  light: { min: 0, max: 1 },
} as const;

/** What a design has where nothing was found. */
export const startingDesign: Design = {
  buttons: 16,
  duration: 200,
  easing: easings[0].easing,
  space: 16,
  light: 0.1,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** From 0 to 1 along one of the ranges above. */
const along = (value: number, key: keyof typeof ranges) => {
  const { min, max } = ranges[key];
  return clamp((value - min) / (max - min), 0, 1);
};

const mix = (from: number, to: number, at: number) => from + (to - from) * at;
/** For pitches, which are heard as ratios. */
const glide = (from: number, to: number, at: number) =>
  from * (to / from) ** at;

/** How far a curve has got at this share of its time. */
export function progress([x1, y1, x2, y2]: Easing, time: number) {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (at(x1, x2, middle) < time) low = middle;
    else high = middle;
  }
  return at(y1, y2, low);
}

/** How far a curve shoots past its end, 0 for most. */
function overshoot(easing: Easing) {
  let most = 0;
  for (let t = 0.05; t < 1; t += 0.05)
    most = Math.max(most, progress(easing, t) - 1);
  return most;
}

/**
 * How Tap sounds in this design. The other sounds take their character from
 * it, as they do from a preset.
 */
export function designSound(design: Design): Sound {
  // Buttons are what you press, so the sound has their corners.
  const round =
    design.buttons === "round" ? 1 : along(design.buttons, "corner");
  const roomy = along(design.space, "space");
  const light = along(design.light, "light");
  // An ease-out has moved most of the way by a quarter of its time, so the
  // sound hits at once. A slower start fades in.
  const slowStart = clamp((0.6 - progress(design.easing, 0.25)) / 0.6, 0, 1);
  const past = overshoot(design.easing);
  const duration = clamp(
    design.duration,
    ranges.duration.min,
    ranges.duration.max,
  );

  return {
    ...defaults,
    // Sharp corners click, round ones hum.
    click: Number(mix(0.85, 0, round).toFixed(2)),
    clickTone: Math.round(glide(5200, 1200, round) / 10) * 10,
    clickLength: Math.round(mix(5, 14, round)),
    metal: Number(mix(1.4, 0, round).toFixed(1)),
    ratio: 2.4,
    depth: Number(mix(0, 0.45, round).toFixed(2)),
    filter: "lowpass",
    cutoff: Math.round(glide(9000, 1100, round) / 10) * 10,
    // Dark is deep, light is bright.
    pitch: Math.round(glide(250, 700, light)),
    // Quick movement is short, slow movement rings.
    decay: Math.round(95 * (duration / 200) ** 1.3),
    attack: Math.round(1 + round * 7 + slowStart * 32),
    // A spring goes past where it lands, and so does the pitch.
    bend: past > 0.01 ? Math.round(clamp(past * 60, 2, 12)) : 0,
    bendTime: Math.round(clamp(duration * 0.25, 20, 150)),
    // Space around things is space around the sound.
    room: Number((roomy ** 1.5 * 0.4).toFixed(2)),
    roomSize: Number(mix(0.3, 1.6, roomy).toFixed(1)),
    volume: 0.5,
  };
}
