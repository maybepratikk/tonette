import { inTurn, pace } from "../gestures.mjs";
import { bounces, note } from "../studio.mjs";

// Ice and snow. A frozen lake answers a stone with a falling whistle, because
// its high waves run ahead of its low ones. Thin ice rings a little like glass,
// but loses more, so it's duller and shorter. Snow is a great many small
// breaks, no two the same size.
const pane = {
  name: "pane",
  hz: 1320,
  modes: [
    [1, 0.8],
    [1.61, 0.7],
    [2.29, 0.6],
    [3.4, 0.45],
    [4.7, 0.3],
    [6.3, 0.16],
  ],
  loss: 0.0085,
  held: 55,
  size: 2.4,
  click: 0.4,
};
const icicle = {
  name: "icicle",
  hz: 1568,
  modes: [
    [1, 1, 1.006],
    [2.76, 0.36],
    [5.4, 0.14],
  ],
  loss: 0.0042,
  held: 16,
  size: 1.2,
  click: 0.25,
};
/** The water under it, and the snow on it. */
const deep = {
  name: "deep",
  hz: 176,
  modes: [
    [1, 1],
    [1.9, 0.6],
    [3.1, 0.35],
  ],
  loss: 0.07,
  held: 40,
};

const tink = (t, at, name, { force = 1, damp = 1, pan = 0 } = {}) =>
  t.strike(icicle, {
    at,
    force,
    contact: 0.13,
    hz: note(name),
    damp,
    pan,
    send: 0.45,
  });
const crack = (t, at, { force = 1, by = 0, pan = 0, shards = 0.6 } = {}) =>
  t
    .strike(pane, {
      at,
      force,
      contact: 0.09,
      hz: pane.hz * 2 ** (by / 12),
      rattle: 0.45,
      pan,
    })
    .crackle({
      at: at + 1,
      len: 36,
      rate: 340,
      hz: 3000 * 2 ** (by / 24),
      level: force * shards * 0.7,
      ring: 0.9,
      pan,
    });
/** What the whole sheet says to that. */
const sweep = (
  t,
  at,
  len,
  { level = 0.6, high = 4200, low = 460, turn = 20, pan = 0, to = pan } = {},
) => t.sheet({ at, len, high, low, turn, level, pan, to, send: 0.5 });
const crunch = (
  t,
  at,
  len,
  { level = 0.6, by = 0, pan = 0, to = pan, swell = 0.8 } = {},
) => {
  const up = 2 ** (by / 12);
  return t
    .crackle({
      at,
      len,
      rate: [
        [0, 700],
        [0.4, 1500],
        [1, 500],
      ],
      hz: [
        [0, 900 * up],
        [1, 1900 * up],
      ],
      level,
      alpha: 1.25,
      range: 40,
      ring: 0.8,
      swell,
      pan,
      to,
    })
    .strike(deep, {
      at: at + len * 0.25,
      force: level * 0.7,
      contact: 2.4,
      hz: 260 * up,
      damp: 2,
      pan,
    });
};
/** A blade over it. */
const glide = (
  t,
  at,
  len,
  speed,
  { level = 0.4, pan = 0, to = pan, by = 0 } = {},
) =>
  t.scrape({
    at,
    len,
    speed,
    grain: 0.42,
    level,
    body: pane,
    hz: pane.hz * 2 ** (by / 12),
    sings: 0.5,
    air: 0.6,
    pan,
    to,
    send: 0.35,
  });
const shower = (t, at, len, count, { force = 0.4, pan = 0, to = pan } = {}) => {
  const names = ["A6", "D7", "E7", "B6", "F#6", "A7"];
  for (let i = 0; i < count; i++) {
    const share = (i + 0.8 * t.random()) / count;
    tink(t, at + len * share, names[Math.floor(t.random() * names.length)], {
      force: force * (0.3 + 0.7 * t.random()) * (1 - 0.6 * share),
      damp: 2.4,
      pan: pan + (to - pan) * share + 0.35 * t.either(),
    });
  }
  return t;
};
const run = inTurn(tink, 2.4);

export const frost = {
  id: "frost",
  name: "Frost",
  about: "Thin ice, snow and a frozen lake that answers. Cold and clear.",
  suits: "winter releases, travel, weather and clean dashboards",
  kind: "outdoors",
  room: {
    near: [
      [3.1, 0.3, 0.1],
      [41, 0.1, -0.6],
      [67, 0.08, 0.7],
    ],
    tail: 0.95,
    bright: 5200,
    level: 0.11,
  },
  sounds: {
    hover: (t) => tink(t, 0, "A6", { damp: 12 }),
    click: (t) => crack(t, 0, { shards: 0.3 }),
    press: (t) => crunch(t, 0, 46, { level: 0.9, by: -3 }),
    release: (t) => {
      crack(t, 0, { force: 0.5, by: 7, shards: 0.2 });
      tink(t, 4, "E7", { force: 0.5, damp: 5 });
    },
    "double-click": (t) => {
      crack(t, 0, { force: 0.8, by: 0, shards: 0.2 });
      crack(t, 94, { by: 2, shards: 0.4 });
    },
    "long-press": (t) => {
      // It takes the weight, until it doesn't.
      t.crackle({
        len: 225,
        rate: [
          [0, 40],
          [1, 380],
        ],
        hz: [
          [0, 1500],
          [1, 2800],
        ],
        level: 0.8,
        ring: 1.1,
      });
      crack(t, 236, { force: 1.1, by: 2 });
      sweep(t, 238, 160, { level: 0.35, low: 700 });
    },
    "toggle-on": (t) => {
      tink(t, 0, "A6", { force: 0.7, damp: 6, pan: -0.2 });
      tink(t, 68, "E7", { damp: 2.6, pan: 0.2 });
    },
    "toggle-off": (t) => {
      tink(t, 0, "E7", { force: 0.7, damp: 7, pan: 0.2 });
      crack(t, 68, { force: 0.8, by: -5, pan: -0.2, shards: 0.3 });
    },
    check: (t) => {
      crack(t, 0, { force: 0.5, by: 3, shards: 0.2 });
      tink(t, 60, "B6", { damp: 2.2 });
    },
    uncheck: (t) => {
      tink(t, 0, "B6", { force: 0.6, damp: 7 });
      crunch(t, 52, 44, { level: 0.6, by: -2 });
    },
    select: (t) => tink(t, 0, "F#6", { damp: 3.6 }),
    slide: (t) => crack(t, 0, { by: 10, shards: 0.1 }),
    "step-up": (t) => {
      crack(t, 0, { force: 0.3, by: 5, shards: 0 });
      tink(t, 28, "D7", { damp: 8 });
    },
    "step-down": (t) => {
      crack(t, 0, { force: 0.3, by: 5, shards: 0 });
      tink(t, 28, "F#6", { damp: 8 });
    },
    key: (t) => crunch(t, 0, 24, { by: 5 + t.either(), swell: 0 }),
    backspace: (t) => {
      crack(t, 0, { force: 0.7, by: -6, shards: 0.2 });
      crunch(t, 4, 40, { level: 0.4, by: 0 });
    },
    enter: (t) => {
      crack(t, 0, { by: -7, shards: 0.5 });
      t.strike(deep, { force: 0.9, contact: 1.4, hz: 240 });
    },
    tab: (t) => {
      glide(
        t,
        0,
        62,
        [
          [0, 0.2],
          [0.6, 0.9],
          [1, 0.4],
        ],
        { level: 0.5 },
      );
      tink(t, 44, "A6", { force: 0.6, damp: 6 });
    },
    next: (t) => {
      glide(
        t,
        0,
        170,
        [
          [0, 0.15],
          [0.45, 1.1],
          [1, 0.3],
        ],
        { pan: -0.7, to: 0.7, by: 3 },
      );
      tink(t, 110, "D7", { force: 0.4, damp: 5, pan: 0.4 });
    },
    back: (t) => {
      glide(
        t,
        0,
        170,
        [
          [0, 0.4],
          [0.3, 0.9],
          [1, 0.12],
        ],
        { pan: 0.7, to: -0.7, by: -3 },
      );
      tink(t, 110, "F#6", { force: 0.4, damp: 5, pan: -0.4 });
    },
    refresh: (t) => {
      // A figure of eight.
      glide(
        t,
        0,
        230,
        [
          [0, 0.2],
          [0.5, 1.1],
          [1, 0.3],
        ],
        { pan: -0.7, to: 0.6, by: 2 },
      );
      glide(
        t,
        215,
        230,
        [
          [0, 0.3],
          [0.5, 1.2],
          [1, 0.2],
        ],
        { pan: 0.7, to: -0.5, by: 4 },
      );
      tink(t, 440, "A6", { damp: 1.7 });
      tink(t, 448, "E7", { force: 0.6, damp: 1.7 });
    },
    open: (t) => {
      crack(t, 0, { force: 0.7, by: 2, shards: 0.8 });
      run(t, 34, ["A6", "D7"], 40, { from: -0.1, to: 0.2, damp: 3.4 });
    },
    close: (t) => {
      tink(t, 0, "D7", { force: 0.5, damp: 7 });
      crunch(t, 34, 60, { level: 0.9, by: -1 });
    },
    expand: (t) => run(t, 0, ["F#6", "B6", "D7"], 38, { damp: 4.4 }),
    collapse: (t) => {
      run(t, 0, ["D7", "B6"], 36, { damp: 6 });
      crack(t, 74, { force: 0.8, by: -4, shards: 0.4 });
    },
    dialog: (t) => {
      // A stone lands a long way out.
      crack(t, 0, { force: 0.8, by: -5, shards: 0.2 });
      sweep(t, 4, 620, { level: 0.7, low: 392 });
      t.strike(deep, { force: 0.7, contact: 1.6, hz: 196 });
    },
    lift: (t) => {
      crunch(t, 0, 34, { level: 0.5, by: 4 });
      tink(t, 40, "E7", { force: 0.7, damp: 5 });
    },
    drop: (t) => {
      for (const { at, force } of bounces({ gap: 88, keep: 0.45, count: 3 }))
        crack(t, at, { force, by: -6, shards: 0.3 * force });
      crunch(t, 4, 70, { level: 0.6, by: -6 });
    },
    add: (t) => {
      tink(t, 0, "D7", { force: 0.7, damp: 4 });
      crunch(t, 58, 50, { level: 0.5, by: 2 });
      tink(t, 70, "A6", { damp: 2 });
    },
    delete: (t) => {
      crack(t, 0, { force: 1.2, by: -3, shards: 1.2 });
      shower(t, 30, 330, 12, { force: 0.5, pan: 0.2, to: -0.3 });
      crunch(t, 60, 180, { level: 0.5, by: -4 });
    },
    copy: (t) => {
      crack(t, 0, { force: 0.9, by: 3, pan: -0.5, shards: 0.2 });
      crack(t, 80, { by: 3, pan: 0.5, shards: 0.2 });
    },
    undo: (t) => {
      sweep(t, 0, 190, {
        level: 0.8,
        high: 3200,
        low: 640,
        turn: 34,
        pan: 0.4,
        to: -0.5,
      });
      crack(t, 0, { force: 0.3, by: 5, shards: 0, pan: 0.4 });
    },
    like: (t) => {
      tink(t, 0, "A6", { force: 0.5, damp: 5 });
      tink(t, 44, "A7", { force: 0.8, damp: 1.8 });
      shower(t, 60, 120, 4, { force: 0.25 });
    },
    success: (t) => {
      tink(t, 0, "D6", { force: 0.8, damp: 2, pan: -0.2 });
      tink(t, 92, "A6", { force: 0.85, damp: 1.7 });
      tink(t, 184, "D7", { damp: 1, pan: 0.2 });
      shower(t, 230, 260, 6, { force: 0.2 });
    },
    error: (t) => {
      crack(t, 0, { force: 1, by: -9, shards: 0.9 });
      t.strike(deep, { force: 1, contact: 1, hz: 262 });
      crack(t, 126, { force: 1.1, by: -13, shards: 0.9 });
      t.strike(deep, { at: 126, force: 1.1, contact: 1, hz: 208 });
    },
    warning: (t) => {
      for (const at of [0, 190])
        sweep(t, at, 170, {
          level: 0.8,
          high: 2600,
          low: 880,
          turn: 26,
          pan: at ? 0.25 : -0.25,
        });
    },
    info: (t) => tink(t, 0, "E7", { damp: 1.2 }),
    progress: (t) => tink(t, 0, "D6", { damp: 10 }),
    complete: (t) => {
      crunch(t, 0, 70, { level: 0.5 });
      tink(t, 88, "A6", { force: 0.8, damp: 1.6, pan: -0.15 });
      tink(t, 190, "D7", { damp: 1, pan: 0.1 });
      tink(t, 198, "F#7", { force: 0.5, damp: 1, pan: 0.3 });
    },
    notify: (t) => {
      tink(t, 0, "F#7", { force: 0.8, damp: 1.8, pan: -0.25 });
      tink(t, 130, "B6", { force: 0.95, damp: 1.3, pan: 0.2 });
    },
    send: (t) => {
      // Skipped across the lake: each hop answers sooner.
      bounces({ gap: 92, keep: 0.7, count: 5 }).forEach(({ at, force }, i) => {
        crack(t, at, {
          force: 0.25 + 0.4 * force,
          by: 2 + i,
          shards: 0,
          pan: -0.3 + 0.25 * i,
        });
        sweep(t, at + 2, 150, {
          level: 0.35 + 0.3 * force,
          high: 3600 + 300 * i,
          low: 620 + 90 * i,
          pan: -0.3 + 0.25 * i,
        });
      });
    },
    receive: (t) => {
      sweep(t, 0, 130, { level: 0.6, high: 3000, low: 900, pan: -0.6, to: 0 });
      crunch(t, 96, 48, { level: 0.7, by: 1 });
    },
    lock: (t) => {
      // It freezes over.
      t.crackle({
        len: 210,
        rate: [
          [0, 500],
          [1, 90],
        ],
        hz: [
          [0, 3200],
          [1, 1700],
        ],
        level: 0.7,
        ring: 1.2,
        pan: -0.3,
        to: 0.3,
      });
      crack(t, 206, { force: 1.2, by: -8, shards: 0.2 });
      t.strike(deep, { at: 206, force: 1, contact: 1.4, hz: 220 });
    },
    unlock: (t) => {
      crack(t, 0, { force: 0.9, by: -3, shards: 1 });
      run(t, 80, ["D6", "A6", "D7"], 76, { from: -0.2, to: 0.2, damp: 1.5 });
    },
    celebrate: (t) => {
      run(t, 0, ["D6", "F#6", "A6", "B6", "D7"], 68, {
        from: -0.5,
        to: 0.5,
        damp: 1.7,
      });
      sweep(t, 344, 520, { level: 0.35, low: 587 });
      shower(t, 350, 560, 18, { force: 0.4, pan: -0.5, to: 0.5 });
      tink(t, 356, "A7", { force: 0.6, damp: 0.9 });
      tink(t, 362, "D6", { force: 0.8, damp: 0.9 });
    },
  },
  hands: {
    notes: "B4 D5 E5 F#5 A5 B5 D6 E6 F#6 A6 B6 D7",
    note: (t, at, name, { force = 1, damp = 1, pan = 0 } = {}) =>
      tink(t, at, name, { force: 0.9 * force, damp: 1.3 * damp, pan }),
    tap: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      crack(t, at, { force: 0.8 * force, by: by - 2, pan, shards: 0.2 }),
    land: (t, at, { force = 1, by = 0, pan = 0 } = {}) => {
      t.strike(deep, {
        at,
        force: 1.1 * force,
        contact: 1.6,
        hz: 240 * 2 ** (by / 12),
        damp: 2,
        pan,
      });
      return crack(t, at, { force: 0.5 * force, by: by - 8, pan });
    },
    move: (t, at, len, { level = 1, up = 0, pan = 0, to = pan } = {}) =>
      glide(t, at, len, pace(up), {
        level: 0.6 * level,
        by: 4 * up,
        pan,
        to,
      }),
  },
};
