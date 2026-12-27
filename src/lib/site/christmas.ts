import { isMuted, play } from "../../../runtime/sounds";
import { isAwake, rouse, type Sound } from "../sound/engine";
import { originals } from "../sound/sounds";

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

// ---- Snow ----
//
// Snow that's pressed together breaks a little at a time. In ten recordings of
// people walking on it there are about a hundred breaks a second, each some two
// thousandths of a second long, a few of them far louder than the rest. Most of
// it is between 250 and 1000 Hz, and from there up it falls by some seven
// decibels for every octave. So that's what's played here: single breaks, as many as there's
// snow to break, and never a loop.

const random = (from: number, to: number) => from + Math.random() * (to - from);
/** Around 1, as often half as double, and now and then a lot more. */
const uneven = (by: number) => {
  let sum = -2;
  for (let i = 0; i < 4; i++) sum += Math.random();
  return Math.min(2.4, Math.exp(by * sum * 1.73));
};

/** Whether snow can be heard now. It never waits, as it would come too late. */
function audible() {
  if (isMuted()) return false;
  if (isAwake()) return true;
  void rouse()?.catch(() => {});
  return false;
}

/**
 * A few breaks, `most` at most, within some hundredths of a second. `tone` is
 * about how high they are, in Hz. Tells how many there were.
 */
function crack(tone: number, gain: number, at: number, wait: number, most = 5) {
  const settings: Partial<Sound> = {
    volume: 0.3,
    tone: 0,
    decay: 60,
    click: 1,
    clickTone: tone * uneven(0.45),
    clickLength: Math.min(34, 9000 / tone + random(4, 12)),
    // No two are as far apart or as high, or it would buzz.
    notes: Math.ceil(random(0.3, 1) * most),
    gap: random(3, 13),
    interval: random(-5, 5),
    pan: Math.max(-1, Math.min(1, at + random(-0.06, 0.06))),
  };
  // Somewhere in this frame, not always at the start of it.
  setTimeout(() => play(settings, { gain }), wait);
  return settings.notes!;
}

/** Breaks that are still to come. */
let due = 0;

export interface Rolling {
  /** How far it went, in pixels, and how much snow it took. */
  far: number;
  dug: number;
  radius: number;
  /** Pixels a second. */
  speed: number;
  angle: number;
}

/** Crunches as a ball rolls: lower and fuller the larger it is. */
export function crunch(
  { far, dug, radius, speed, angle }: Rolling,
  at: number,
) {
  if (!audible()) return;
  const large = Math.min(1, radius / 46);
  // Snow that's been rolled over has less left to break.
  const fresh = Math.min(1, dug / (far * 3 + 0.1));
  due = Math.min(12, due + Math.min(far, 16) * (0.24 + 0.24 * fresh));
  // It isn't quite round, so it goes heavily and lightly by turns.
  const turn = 1 + 0.3 * Math.sin(angle * 2) + 0.15 * Math.sin(angle * 5 + 1);
  const loud =
    Math.min(1.25, (speed / 600) ** 0.55) *
    (0.4 + 0.6 * large) *
    (0.45 + 0.55 * fresh) *
    turn;
  while (due >= 1) {
    // Under it, the snow gives way as a whole.
    const deep = Math.random() < 0.08 + 0.14 * large;
    const tone = deep ? random(190, 320) : 1500 * 2 ** (-1.5 * large);
    due -= crack(tone, 0.34 * loud * uneven(0.5), at, random(0, 16));
  }
}

/** One hard lump of snow against another, or against the side. */
export function knock(radius: number, speed: number, at: number) {
  if (!audible()) return;
  const hard = Math.min(1, speed / 900) * (0.4 + (0.6 * radius) / 46);
  play(
    {
      volume: 0.3,
      tone: 0,
      decay: 90,
      click: 1,
      clickTone: 420 - 4 * radius,
      clickLength: 40 + radius,
      pan: at * 0.8,
    },
    { gain: 0.25 + 0.75 * hard },
  );
  for (let i = 0; i < 3 + 5 * hard; i++)
    crack(900, 0.4 * hard * uneven(0.6), at, random(0, 45));
}

/** A ball that breaks: it gives, cracks all over, and its powder flies off. */
export function burst(radius: number, at: number) {
  if (isMuted()) return;
  if (!isAwake()) {
    // The press that broke it can be the first one here.
    void rouse()
      ?.then(() => isAwake() && burst(radius, at))
      .catch(() => {});
    return;
  }
  const large = Math.min(1, radius / 46);
  const pan = at * 0.8;
  const noise = { volume: 0.3, tone: 0, click: 1, pan };
  play(
    {
      ...noise,
      decay: 160,
      clickTone: 360 - 150 * large,
      clickLength: 70 + 80 * large,
    },
    { gain: 1.3 + 1.3 * large },
  );
  play(
    {
      ...noise,
      decay: 90,
      clickTone: 1000 - 300 * large,
      clickLength: 45 + 35 * large,
    },
    { gain: 1 + 0.8 * large },
  );
  play(
    {
      ...noise,
      decay: 300,
      clickTone: 2600,
      clickLength: 190 + 130 * large,
      swell: 0.1,
    },
    { gain: 0.2 + 0.16 * large },
  );
  // The engine turns down what comes at the same moment, so these come after.
  for (let i = 0; i < 7 + 16 * large; i++) {
    const wait = 24 + i * random(5, 9);
    crack(
      1100 - 400 * large,
      1.1 * uneven(0.5) * Math.exp(-wait / 90),
      at,
      wait,
    );
  }
}

let landed = 0;

/** A piece that comes down. Many do at once, so only some of them are heard. */
export function patter(size: number, speed: number, at: number) {
  const now = performance.now();
  if (now - landed < 14 || size < 0.8 || !audible()) return;
  landed = now;
  const soft = Math.min(1, speed / 350) * Math.min(1, size / 3.5) ** 0.8;
  crack(2300 / size ** 0.75, 0.5 * soft * uneven(0.4), at, random(0, 14), 2);
}
