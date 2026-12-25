import { play } from "../../toolbar/sounds";
import type { Sound } from "./engine";
import { originals } from "./sounds";

/** From the first of December until Twelfth Night, wherever someone is. */
export function isChristmas(now: Date) {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 6);
}

/** What the bulbs are made of, in the order they hang. */
export const bulbs = ["red", "amber", "green", "blue", "pink"] as const;
export type Bulb = (typeof bulbs)[number];

// The scale every sound here is on, so that a run along the string is a tune.
const NOTES: Record<Bulb, number> = {
  red: 0,
  amber: 2,
  green: 4,
  blue: 7,
  pink: 9,
};

/** A small bulb of thin glass, nudged: two octaves above Tap, and soon gone. */
const glass: Partial<Sound> = {
  volume: 0.3,
  material: "glass",
  strike: 0.55,
  pitch: originals.tap.pitch * 4,
  click: 0.12,
  clickTone: 6500,
  clickLength: 3,
  decay: 620,
  room: 0.14,
  roomSize: 0.5,
  vary: 5,
};

/** Rings a bulb, as hard as it's nudged (0 to 1), from where it hangs. */
export function chime(bulb: Bulb, force: number, at: number) {
  const hard = 0.6 + 0.4 * force;
  play(
    { ...glass, strike: glass.strike! * hard, pan: at * 0.6 },
    { transpose: NOTES[bulb], gain: 0.45 + 0.55 * force },
  );
}
