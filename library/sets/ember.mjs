import { inTurn } from "../gestures.mjs";
import { bounces, note, walls } from "../studio.mjs";

// A match, a small fire and its iron. Every crack is a pocket of steam that
// opens a fibre: sharp, and over in a millisecond, most of them faint and a few
// that make you look up. Under them the flame itself has no pitch, it only
// flutters, some ten times a second.
const split = {
  name: "split",
  hz: 860,
  modes: [
    [1, 0.9],
    [1.72, 0.7],
    [2.7, 0.45],
    [4.2, 0.22],
  ],
  loss: 0.045,
  held: 330,
  size: 1.7,
  click: 0.5,
};
const billet = {
  name: "billet",
  hz: 176,
  modes: [
    [1, 1],
    [2.1, 0.7],
    [3.4, 0.45],
    [5.2, 0.22],
  ],
  loss: 0.06,
  held: 60,
};
/** The poker, the grate and the pot. */
const iron = {
  name: "iron",
  hz: 587,
  modes: [
    [1, 1, 1.004],
    [2.76, 0.32],
    [5.4, 0.14],
    [8.9, 0.05],
  ],
  loss: 0.0022,
  held: 9,
};

/** One that stands out. */
const pop = (t, at, { force = 1, by = 0, pan = 0, sparks = 0.6 } = {}) => {
  const up = 2 ** (by / 12);
  return t
    .strike(split, {
      at,
      force,
      contact: 0.12,
      hz: split.hz * up,
      rattle: 0.3,
      pan,
    })
    .strike(billet, {
      at,
      force: force * 0.3,
      contact: 0.7,
      hz: 300 * up ** 0.5,
      damp: 2,
      pan: pan * 0.5,
    })
    .crackle({
      at: at + 2,
      len: 40,
      rate: 240,
      hz: 2400 * up,
      level: force * sparks * 0.8,
      ring: 0.6,
      pan,
      wide: 0.5,
    });
};
const sparks = (
  t,
  at,
  len,
  { level = 0.6, rate = 130, hz = 2200, pan = 0, to = pan, swell = 0 } = {},
) =>
  t.crackle({
    at,
    len,
    rate,
    hz,
    level,
    alpha: 1.35,
    ring: 0.8,
    swell,
    pan,
    to,
    wide: 0.5,
  });
/** The flame: air that's pulled in, and flutters. */
const flame = (
  t,
  at,
  len,
  { level = 0.5, hz = 420, pan = 0, to = pan, peak = 0.3, rush = 1 } = {},
) =>
  t
    .whoosh({
      at,
      len,
      speed: [
        [0, 1.2 * rush],
        [peak, 5 * rush],
        [1, 0.8 * rush],
      ],
      thick: 1000 / hz,
      q: 0.55,
      wake: 0.5,
      gusts: 0.45,
      level,
      pan,
      to,
    })
    .noise({
      at,
      len,
      hz: hz * 0.7,
      q: 0.7,
      level: level * 0.35,
      peak,
      grit: 0.7,
      pan,
      to,
    });
/** A match along the box, and it takes. */
const strikeMatch = (t, at, { level = 1, pan = 0 } = {}) => {
  t.scrape({
    at,
    len: 62,
    speed: [
      [0, 0.3],
      [0.7, 1],
      [1, 0.7],
    ],
    grain: 0.34,
    edge: 0.2,
    level: 0.5 * level,
    pan,
  });
  sparks(t, at + 48, 70, { level: 0.8 * level, rate: 700, hz: 3000, pan });
  return flame(t, at + 54, 190, {
    level: 0.95 * level,
    hz: 900,
    peak: 0.14,
    rush: 1.2,
    pan,
  });
};
const thump = (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
  t.strike(billet, {
    at,
    force,
    contact: 1.3,
    hz: billet.hz * 2 ** (by / 12),
    pan,
  });
const clink = (
  t,
  at,
  name,
  { force = 1, damp = 1, pan = 0, contact = 0.3 } = {},
) =>
  t.strike(iron, {
    at,
    force,
    contact,
    hz: note(name),
    damp,
    pan,
    send: 0.4,
  });
const run = inTurn(clink, 3);

export const ember = {
  id: "ember",
  name: "Ember",
  about: "A match, a small fire and its iron. Warm, dry and close.",
  suits: "cabins, recipes, stories and evening modes",
  kind: "outdoors",
  room: {
    near: [[1.6, 0.24, 0.1]],
    walls: walls({
      size: [3.6, 4.4, 2.3],
      from: [1.8, 0.5, 0.5],
      ears: [1.7, 1.9, 0.9],
      soft: 0.5,
    }),
    distance: 2.4,
    tail: 0.4,
    bright: 3200,
    level: 0.11,
  },
  sounds: {
    hover: (t) => sparks(t, 0, 46, { level: 1, rate: 110, hz: 2000 }),
    click: (t) => pop(t, 0, { sparks: 0.4 }),
    press: (t) => {
      thump(t, 0, { by: 4 });
      sparks(t, 4, 40, { level: 0.3 });
    },
    release: (t) => {
      pop(t, 0, { force: 0.8, by: 7, sparks: 0.3 });
      flame(t, 0, 60, { level: 0.3, hz: 800 });
    },
    "double-click": (t) => {
      pop(t, 0, { force: 0.8, by: 0, sparks: 0.2 });
      pop(t, 96, { by: 2, sparks: 0.4 });
    },
    "long-press": (t) => {
      // Blown on, until it catches.
      flame(t, 0, 260, { level: 0.9, hz: 640, peak: 0.8 });
      sparks(t, 60, 180, { level: 0.6, rate: 160, swell: 0.6 });
      pop(t, 240, { force: 1.1, by: 3 });
    },
    "toggle-on": (t) => {
      strikeMatch(t, 0, { level: 1 });
    },
    "toggle-off": (t) => {
      // A breath, and it's out.
      flame(t, 0, 96, { level: 1, hz: 1500, peak: 0.35, rush: 1.3 });
      sparks(t, 70, 60, { level: 0.24, hz: 1400 });
      thump(t, 74, { force: 0.24, by: 5 });
    },
    check: (t) => {
      pop(t, 0, { force: 0.5, by: 2, sparks: 0.2 });
      clink(t, 58, "A5", { damp: 4 });
    },
    uncheck: (t) => {
      clink(t, 0, "A5", { force: 0.5, damp: 9 });
      thump(t, 62, { force: 0.8, by: 5 });
    },
    select: (t) => {
      clink(t, 0, "E5", { damp: 7 });
      pop(t, 0, { force: 0.24, by: 6, sparks: 0.1 });
    },
    slide: (t) => clink(t, 0, "D6", { damp: 15, contact: 0.14 }),
    "step-up": (t) => {
      pop(t, 0, { force: 0.4, by: 2, sparks: 0 });
      pop(t, 32, { force: 1, by: 9, sparks: 0.1 });
    },
    "step-down": (t) => {
      pop(t, 0, { force: 0.4, by: 6, sparks: 0 });
      pop(t, 34, { force: 1, by: -4, sparks: 0.1 });
    },
    key: (t) => {
      thump(t, 0, { force: 0.5, by: 17 + t.either() });
      pop(t, 0, { force: 0.4, by: 7, sparks: 0.2 });
    },
    backspace: (t) => {
      thump(t, 0, { force: 0.7, by: 11 });
      sparks(t, 2, 24, { level: 0.4, rate: 260 });
    },
    enter: (t) => {
      thump(t, 0, { by: 0 });
      pop(t, 5, { force: 0.8, by: -3, sparks: 0.5 });
    },
    tab: (t) => {
      flame(t, 0, 76, { level: 0.6, hz: 900, pan: -0.3, to: 0.2 });
      pop(t, 44, { force: 0.8, by: 0, sparks: 0.2 });
    },
    next: (t) => {
      flame(t, 0, 200, {
        level: 1,
        hz: 760,
        peak: 0.45,
        pan: -0.7,
        to: 0.7,
      });
      sparks(t, 30, 150, { level: 0.5, pan: -0.5, to: 0.6, swell: 0.7 });
    },
    back: (t) => {
      flame(t, 0, 200, {
        level: 1,
        hz: 460,
        peak: 0.3,
        pan: 0.7,
        to: -0.7,
      });
      sparks(t, 30, 150, {
        level: 0.5,
        hz: 1500,
        pan: 0.5,
        to: -0.6,
        swell: 0.7,
      });
    },
    refresh: (t) => {
      // The poker goes round, and it burns up again.
      t.scrape({
        len: 210,
        speed: [
          [0, 0.1],
          [0.5, 0.5],
          [1, 0.2],
        ],
        grain: 0.8,
        edge: 0.2,
        level: 0.35,
        body: iron,
        damp: 4,
        sings: 0.7,
        pan: -0.4,
        to: 0.3,
      });
      flame(t, 120, 440, { level: 1, hz: 520, peak: 0.45 });
      sparks(t, 150, 340, { level: 0.8, rate: 200, pan: -0.4, to: 0.4 });
      clink(t, 236, "D5", { force: 0.7, damp: 2.6 });
    },
    open: (t) => {
      flame(t, 0, 150, { level: 0.8, hz: 760, peak: 0.6 });
      clink(t, 0, "A4", { force: 0.4, damp: 8 });
      pop(t, 62, { force: 0.8, by: 5 });
    },
    close: (t) => {
      flame(t, 0, 90, { level: 0.5, hz: 420, peak: 0.2 });
      clink(t, 58, "D4", { force: 0.7, damp: 9, contact: 0.5 });
      thump(t, 58, { force: 0.9 });
    },
    expand: (t) => {
      pop(t, 0, { force: 0.5, by: -2, sparks: 0.1, pan: -0.25 });
      pop(t, 44, { force: 0.7, by: 3, sparks: 0.1 });
      pop(t, 86, { force: 0.95, by: 8, sparks: 0.4, pan: 0.25 });
    },
    collapse: (t) => {
      pop(t, 0, { force: 0.6, by: 7, sparks: 0.1, pan: 0.25 });
      pop(t, 42, { force: 0.7, by: 1, sparks: 0.1 });
      thump(t, 84, { force: 1, by: 2, pan: -0.15 });
    },
    dialog: (t) => {
      // Another log goes on.
      thump(t, 0, { force: 1, by: 0 });
      thump(t, 90, { force: 0.45, by: 3 });
      sparks(t, 10, 380, { level: 0.9, rate: 170 });
      clink(t, 4, "D4", { force: 0.6, damp: 2.4 });
      clink(t, 10, "A4", { force: 0.4, damp: 2.4 });
    },
    lift: (t) => {
      t.scrape({
        len: 44,
        speed: [
          [0, 0.2],
          [1, 0.7],
        ],
        grain: 0.6,
        edge: 0.2,
        level: 0.45,
      });
      pop(t, 44, { force: 0.6, by: 8, sparks: 0.2 });
    },
    drop: (t) => {
      for (const { at, force } of bounces({ gap: 96, keep: 0.42, count: 3 }))
        thump(t, at, { force: force * 1.1, by: -1 + 3 * (1 - force) });
      sparks(t, 4, 170, { level: 0.6, rate: 190 });
    },
    add: (t) => {
      thump(t, 0, { force: 0.7, by: 5 });
      flame(t, 30, 200, { level: 0.6, hz: 700, peak: 0.4 });
      clink(t, 74, "D5", { force: 0.7, damp: 3 });
      pop(t, 76, { force: 0.7, by: 5 });
    },
    delete: (t) => {
      // Paper in the fire: it curls, burns, and falls in.
      t.crackle({
        len: 330,
        rate: [
          [0, 900],
          [1, 200],
        ],
        hz: [
          [0, 2600],
          [1, 1200],
        ],
        level: 0.8,
        ring: 0.6,
        pan: 0.2,
        to: -0.2,
      });
      flame(t, 0, 380, { level: 1, hz: 560, peak: 0.3 });
      thump(t, 350, { force: 0.6, by: -2 });
    },
    copy: (t) => {
      pop(t, 0, { force: 0.9, by: 3, sparks: 0.1, pan: -0.5 });
      pop(t, 82, { by: 3, sparks: 0.1, pan: 0.5 });
    },
    undo: (t) => {
      flame(t, 0, 150, {
        level: 0.9,
        hz: 980,
        peak: 0.12,
        pan: 0.5,
        to: -0.5,
      });
      pop(t, 112, { force: 0.8, by: -4, sparks: 0.1, pan: -0.35 });
    },
    like: (t) => {
      pop(t, 0, { force: 0.5, by: 2, sparks: 0.4 });
      clink(t, 44, "D6", { damp: 2.4 });
      sparks(t, 50, 140, { level: 0.3, hz: 3000 });
    },
    success: (t) => {
      clink(t, 0, "D5", { force: 0.8, damp: 2.4, pan: -0.2 });
      clink(t, 96, "A5", { force: 0.85, damp: 2 });
      clink(t, 192, "D6", { damp: 1.2, pan: 0.2 });
      sparks(t, 200, 330, { level: 0.35 });
      flame(t, 120, 420, { level: 0.24 });
    },
    error: (t) => {
      // Water on it.
      for (const [at, by] of [
        [0, 0],
        [130, -4],
      ]) {
        thump(t, at, { force: 1, by: 2 + by });
        clink(t, at, at ? "A3" : "D#4", { force: 0.8, damp: 9 });
        t.noise({
          at: at + 4,
          len: at ? 210 : 90,
          hz: [
            [0, 4200],
            [1, 2400],
          ],
          q: 0.7,
          level: 0.24,
          peak: 0.08,
          grit: 0.4,
        });
      }
    },
    warning: (t) => {
      for (const at of [0, 184]) {
        clink(t, at, "B4", { force: 0.8, damp: 3.6 });
        clink(t, at + 4, "E5", { force: 0.7, damp: 3.6 });
        pop(t, at, { force: 0.5, by: 3 });
      }
    },
    info: (t) => {
      clink(t, 0, "A5", { damp: 1.7 });
      sparks(t, 20, 160, { level: 0.2 });
    },
    progress: (t) => {
      pop(t, 0, { force: 0.5, by: -4, sparks: 0 });
      clink(t, 0, "D5", { force: 0.4, damp: 16 });
    },
    complete: (t) => {
      flame(t, 0, 420, { level: 0.5, hz: 480, peak: 0.4 });
      clink(t, 90, "A4", { force: 0.8, damp: 1.8, pan: -0.2 });
      clink(t, 210, "D5", { damp: 1.1 });
      clink(t, 220, "F#5", { force: 0.7, damp: 1.1, pan: 0.2 });
      sparks(t, 100, 480, { level: 0.35 });
    },
    notify: (t) => {
      // The pot is ready.
      clink(t, 0, "F#6", { force: 0.7, damp: 2.4, pan: -0.2 });
      clink(t, 130, "D6", { force: 0.95, damp: 1.6, pan: 0.2 });
      pop(t, 0, { force: 0.3, by: 7 });
    },
    send: (t) => {
      // Sparks go up the chimney.
      flame(t, 0, 240, {
        level: 1,
        hz: 1000,
        peak: 0.55,
        rush: 1.2,
        pan: -0.2,
        to: 0.6,
      });
      sparks(t, 10, 210, {
        level: 0.8,
        rate: 260,
        hz: [
          [0, 1500],
          [1, 3600],
        ],
        pan: -0.2,
        to: 0.7,
      });
    },
    receive: (t) => {
      pop(t, 0, { force: 0.6, by: 6, sparks: 0.2, pan: -0.5 });
      thump(t, 78, { force: 0.8, by: 4, pan: -0.1 });
      clink(t, 80, "A4", { force: 0.5, damp: 5, pan: -0.1 });
    },
    lock: (t) => {
      // The stove's door.
      clink(t, 0, "A4", { force: 0.4, damp: 7 });
      t.scrape({
        at: 10,
        len: 92,
        speed: [
          [0, 0.4],
          [1, 0.2],
        ],
        grain: 1,
        edge: 0.2,
        level: 0.4,
        body: iron,
        damp: 5,
      });
      thump(t, 112, { force: 1.2, by: -2 });
      clink(t, 112, "D4", { force: 0.9, damp: 5 });
    },
    unlock: (t) => {
      clink(t, 0, "D4", { force: 0.7, damp: 6 });
      flame(t, 40, 340, { level: 0.8, hz: 620, peak: 0.4 });
      run(t, 90, ["A4", "D5", "A5"], 76, { from: -0.2, to: 0.2, damp: 2 });
    },
    celebrate: (t) => {
      run(t, 0, ["D5", "F#5", "A5", "D6"], 82, {
        from: -0.4,
        to: 0.4,
        damp: 2.2,
      });
      flame(t, 200, 700, { level: 0.8, hz: 560, peak: 0.3 });
      sparks(t, 220, 720, { level: 1, rate: 220, pan: -0.5, to: 0.5 });
      pop(t, 340, { force: 0.8, by: 4, pan: -0.4 });
      clink(t, 344, "D5", { force: 0.7, damp: 1 });
      clink(t, 350, "A5", { force: 0.7, damp: 1, pan: -0.2 });
      clink(t, 356, "F#6", { force: 0.6, damp: 1, pan: 0.25 });
      pop(t, 520, { force: 0.5, by: 8, pan: 0.5 });
    },
  },
  hands: {
    notes: "A3 B3 D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5",
    note: (t, at, name, { force = 1, damp = 1, pan = 0 } = {}) =>
      clink(t, at, name, { force, damp: 1.3 * damp, pan }),
    tap: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      pop(t, at, { force: 0.8 * force, by: by + 2, pan, sparks: 0.25 }),
    land: (t, at, { force = 1, by = 0, pan = 0 } = {}) => {
      thump(t, at, { force: 1.1 * force, by, pan });
      return pop(t, at + 1, { force: 0.4 * force, by: by - 5, pan });
    },
    move: (t, at, len, { level = 1, up = 0, pan = 0, to = pan } = {}) =>
      flame(t, at, len, {
        level: 0.75 * level,
        hz: up > 0 ? 760 : up < 0 ? 380 : 540,
        peak: up > 0 ? 0.65 : up < 0 ? 0.15 : 0.4,
        pan,
        to,
      }),
  },
};
