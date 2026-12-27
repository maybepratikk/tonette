import { limits, levelOf } from "../limits";
import type { SoundId } from "../sounds";
import { loudnessOf, strike, type Playing, type Thing } from "./model";
import { materials, type MaterialId, type Touch } from "./objects";

// What happens in each of the 44 jobs. Every job starts from an action, like a
// latch or a bounce, and only then gets its notes. The notes are in semitones
// from Tap and from the same scale as the rest of Tonette (../tune.ts).

const press = (note = 0, more: Partial<Touch> = {}): Touch => ({
  how: "press",
  note,
  ...more,
});
const hit = (at: number, note = 0, more: Partial<Touch> = {}): Touch => ({
  how: "hit",
  at,
  note,
  ...more,
});
const light = (at: number, note = 0, more: Partial<Touch> = {}): Touch => ({
  how: "light",
  at,
  note,
  ...more,
});
const slide = (
  at: number,
  lasts: number,
  peak: number,
  more: Partial<Touch> = {},
): Touch => ({ how: "slide", at, slide: { lasts, peak }, ...more });
/** Notes one after the other, which sing a little so that they're heard. */
const tune = (gap: number, notes: number[], more: Partial<Touch> = {}) =>
  notes.map((note, i) => hit(i * gap, note, { damped: 0.6, ...more }));

export const jobs: Record<SoundId, readonly Touch[]> = {
  // Pressing. One touch, and what sets them apart is how hard it is.
  tap: [press()],
  select: [hit(0, 9, { force: 0.6, soft: 0.9 })],
  type: [press(-5, { force: 0.7, soft: 1.2, damped: 1.8 })],
  digit: [press(7, { force: 0.5, damped: 1.5 })],
  tick: [light(0, 12, { damped: 1.4 })],
  step: [light(0, 9)],
  progress: [light(0, 4, { soft: 1.6 })],
  rate: [hit(0, 9, { damped: 0.5 })],
  count: [light(0, 2, { damped: 0.8 })],

  // A switch goes over a point and falls to the other side.
  toggle: [light(0, 9, { force: 0.5 }), hit(32, 4)],
  // Something catches it and lets it go.
  check: [light(0, 4, { force: 0.7 }), hit(80, 9, { damped: 0.8 })],
  // Two teeth of a key, and then the bolt.
  unlock: [
    light(0, 7, { force: 0.5 }),
    light(40, 9, { force: 0.6 }),
    hit(120, 0, { force: 1.2 }),
  ],
  // A curtain that opens and closes.
  shutter: [
    light(0, 12, { force: 0.8 }),
    light(16, 7, { force: 0.5 }),
    hit(80, -5, { damped: 2 }),
    light(96, 9, { force: 0.5 }),
  ],
  // One sheet put on another.
  copy: [light(0, 9, { force: 0.7 }), light(40, 12)],
  undo: [light(0, 9), hit(40, 4, { force: 0.8 })],
  // Two things pop apart.
  like: [light(0, 0, { force: 0.6 }), hit(40, 12, { damped: 0.8 })],
  add: [light(0, 2, { force: 0.5 }), hit(40, 9, { damped: 0.8 })],

  // Moving. Late speed goes up and away, and early speed comes to rest.
  open: [slide(0, 120, 0.75), hit(120, 7, { force: 0.6, soft: 1.5 })],
  expand: [slide(0, 60, 0.7), light(60, 4, { soft: 1.4 })],
  dialog: [
    slide(0, 120, 0.4, { note: -5 }),
    hit(120, -3, { soft: 2, damped: 0.8 }),
  ],
  swipe: [slide(0, 140, 0.35)],
  send: [light(0, 0, { force: 0.5 }), slide(20, 180, 0.8, { note: 7 })],
  receive: [
    slide(0, 100, 0.3),
    hit(80, 7, { damped: 0.7 }),
    hit(160, 12, { damped: 0.6 }),
  ],
  refresh: [slide(0, 200, 0.5), light(200, 7)],
  lift: [light(0, 4, { soft: 1.6 }), slide(10, 60, 0.8, { force: 0.5 })],
  // It lands, and bounces less each time.
  drop: [
    hit(0, -5, { force: 1.1, soft: 1.4 }),
    hit(62, -3, { force: 0.4, soft: 1.4 }),
    light(98, 0, { force: 0.25, soft: 1.4 }),
  ],
  // Pulled away, and into the bin.
  delete: [
    slide(0, 100, 0.7, { note: -5 }),
    hit(120, -12, { force: 1.2, soft: 1.6, damped: 1.6 }),
  ],

  // Telling. Up is good, down isn't, and level means look here.
  notify: tune(120, [7, 12]),
  success: tune(80, [0, 7, 12]),
  accept: tune(80, [2, 7], { damped: 0.8 }),
  complete: tune(120, [4, 7], { damped: 0.45 }),
  achievement: tune(80, [0, 4, 7, 9, 12], { damped: 0.45 }),
  info: [hit(0, 2, { soft: 2, damped: 0.4 })],
  warning: tune(160, [4, 4], { damped: 1, force: 1.1 }),
  // Nothing rings: it's as if it were blocked.
  error: tune(120, [-8, -10], { damped: 2.2, soft: 1.3 }),
  failure: tune(160, [-5, -8, -12], { damped: 1.2, soft: 1.3 }),
  alarm: tune(120, [12, 12, 12, 12], { damped: 1.2, force: 1.1 }),
  ring: tune(120, [7, 12, 7, 12, 7], { damped: 0.7 }),
  record: tune(120, [4, 9], { damped: 1 }),
  stop: tune(120, [9, 4], { damped: 1.4 }),
  // A plug goes in and catches, or comes out.
  connect: [
    slide(0, 60, 0.4, { force: 0.7 }),
    hit(80, 0),
    hit(160, 9, { damped: 0.6 }),
  ],
  disconnect: [
    hit(0, 9, { force: 0.8 }),
    hit(80, 0),
    slide(90, 80, 0.3, { force: 0.6 }),
  ],
  // Picked up, and put back down.
  answer: [slide(0, 60, 0.7, { force: 0.6 }), ...tune(80, [2, 9])],
  hangup: [
    hit(0, 0, { damped: 1.3 }),
    hit(120, -8, { force: 1.2, soft: 1.5, damped: 1.4 }),
  ],
};

/**
 * Where a material does a job in its own way. All of this comes from blind tests
 * that the actions above lost.
 */
type Own = Partial<Record<SoundId, readonly Touch[]>>;
export const own: Partial<Record<MaterialId, Own>> = {
  key: {
    like: [
      light(0, 4, { force: 0.8 }),
      hit(40, 16, { damped: 0.4, clear: true }),
    ],
    lift: tune(80, [-10, -5], { damped: 1, soft: 1.8 }),
    ring: tune(120, [9, 14, 9, 14, 9], { damped: 0.4, clear: true }),
    hangup: [
      hit(0, 4, { damped: 0.9, clear: true }),
      hit(120, -5, { damped: 0.9 }),
    ],
    connect: [light(0, -5), hit(80, 4, { damped: 0.6, clear: true })],
    disconnect: [light(0, 4), hit(80, -5, { damped: 0.6, clear: true })],
  },
};

/** The materials that say the same as another, with something else. */
const LIKE: Partial<Record<MaterialId, MaterialId>> = {
  keycap: "key",
};

/** What happens in a job, with this material. */
export function touchesFor(id: SoundId, material: MaterialId): Touch[] {
  const mine = own[material]?.[id] ?? own[LIKE[material]!]?.[id];
  if (mine) return [...mine];
  // What wasn't written for it comes down together if it's too high, so that it
  // still goes up where it went up.
  const { highest } = materials[material];
  const top = Math.max(...jobs[id].map(({ note = 0 }) => note));
  const down = 12 * Math.ceil(Math.max(top - highest, 0) / 12);
  return jobs[id].map((one) => ({ ...one, note: (one.note ?? 0) - down }));
}

/** How loud each is, by how often it's heard. All are close together. */
const loudFor = (id: SoundId) =>
  ({
    [limits.constant.loud]: -31,
    [limits.frequent.loud]: -26,
    [limits.rare.loud]: -23,
  })[levelOf(id).loud]!;

/** A job in a material, before anyone has set how loud it is. */
function raw(id: SoundId, material: MaterialId): Thing {
  const { touch, near } = materials[material];
  return {
    hits: touchesFor(id, material).flatMap(touch),
    near,
    level: 1,
  };
}

const made = new Map<string, Thing>();
/** A job in a material, as loud as it should be. */
export function thingFor(id: SoundId, material: MaterialId): Thing {
  const name = `${material} ${id}`;
  let thing = made.get(name);
  if (!thing) {
    thing = raw(id, material);
    const rate = 24000;
    const loudness = loudnessOf(strike(thing, { rate })[0], rate);
    thing.level = 10 ** ((loudFor(id) - loudness) / 20);
    made.set(name, thing);
  }
  return thing;
}

/** What's played for a job, a little different each time. */
export const perform = (
  id: SoundId,
  material: MaterialId,
  playing: Playing,
): [Float32Array, Float32Array] => strike(thingFor(id, material), playing);
