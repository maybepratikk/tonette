import { inTurn, pace } from "../gestures.mjs";
import { bounces, DESK, note } from "../studio.mjs";

// A cup, a saucer and a spoon. A cup rings like a small bell, and its handle
// gives each of its pitches a twin close by, so it never sounds quite the same
// twice around. What it holds sets its note, and what it stands on stops it.
const cup = {
  name: "cup",
  hz: 1568,
  modes: [
    [1, 1, 1.017],
    [2.53, 0.55, 2.56],
    [4.61, 0.3],
    [7.25, 0.12],
  ],
  loss: 0.0026,
  held: 9,
};
/** A free plate, resting on its foot. */
const saucer = {
  name: "saucer",
  hz: 944,
  modes: [
    [1, 0.8, 1.008],
    [1.73, 0.7],
    [2.33, 0.6, 2.35],
    [3.91, 0.4],
    [4.11, 0.3],
    [6.3, 0.16],
  ],
  loss: 0.004,
  held: 55,
};
const spoon = {
  name: "spoon",
  hz: 2140,
  modes: [
    [1, 0.4],
    [1.96, 0.35],
    [3.24, 0.2],
  ],
  loss: 0.004,
  held: 260,
  size: 1.3,
  click: 0.7,
};
const table = {
  name: "table",
  hz: 178,
  modes: [
    [1, 1],
    [1.62, 0.7],
    [2.7, 0.45],
    [4.4, 0.25],
  ],
  loss: 0.06,
  held: 75,
};

/** The spoon on a cup that's filled up to a note. */
const ting = (
  t,
  at,
  name,
  { force = 1, damp = 1, pan = 0, tip = 0.4, contact = 0.13 } = {},
) =>
  t
    .strike(cup, {
      at,
      force,
      contact,
      hz: note(name),
      damp,
      pan,
      send: 0.35,
    })
    .strike(spoon, { at, force: force * tip, contact: 0.09, pan });
/** The cup goes down in its saucer: it touches, rocks, and stands. */
const seat = (t, at, { force = 1, pan = 0, by = 0, rock = 1 } = {}) => {
  const up = 2 ** (by / 12);
  for (const [later, share] of [
    [0, 1],
    [11, 0.5 * rock],
    [19, 0.34 * rock],
    [25, 0.2 * rock],
  ])
    if (share > 0)
      t.strike(saucer, {
        at: at + later,
        force: force * share,
        contact: 0.16,
        hz: saucer.hz * up,
        pan,
      }).strike(cup, {
        at: at + later,
        force: force * share * 0.45,
        contact: 0.16,
        hz: cup.hz * up,
        damp: 7,
        pan,
      });
  return t.strike(table, {
    at,
    force: force * 0.8,
    contact: 1.3,
    hz: table.hz * up,
    pan: pan * 0.5,
  });
};
/** The spoon goes round inside. */
const stir = (t, at, len, speed, { pan = 0, to = pan, level = 0.5 } = {}) =>
  t.scrape({
    at,
    len,
    speed,
    grain: 0.16,
    edge: 0.3,
    level,
    body: cup,
    damp: 5,
    sings: 1.1,
    air: 0.22,
    pan,
    to,
    send: 0.25,
  });
const run = inTurn(ting, 3);

export const porcelain = {
  id: "porcelain",
  name: "Porcelain",
  about: "A cup, a saucer and a spoon. Fine and clean.",
  suits: "shops, bookings, food and quiet luxury",
  kind: "things",
  room: {
    near: [[1.9, 0.26, 0.1]],
    walls: DESK,
    distance: 3,
    tail: 0.42,
    bright: 6200,
    level: 0.12,
  },
  sounds: {
    hover: (t) => ting(t, 0, "E6", { damp: 16, tip: 0.2, contact: 0.3 }),
    click: (t) => ting(t, 0, "D6", { damp: 5, tip: 0.7 }),
    press: (t) => seat(t, 0, { rock: 0.4, by: -2 }),
    release: (t) => {
      t.strike(saucer, { force: 0.4, contact: 0.12, damp: 2 });
      ting(t, 16, "A6", { damp: 6, tip: 0.3 });
    },
    "double-click": (t) => {
      ting(t, 0, "D6", { force: 0.8, damp: 7, tip: 0.7 });
      ting(t, 94, "D6", { damp: 5, tip: 0.7 });
    },
    "long-press": (t) => {
      stir(
        t,
        0,
        236,
        [
          [0, 0.1],
          [0.8, 0.5],
          [1, 0.3],
        ],
        { pan: -0.3, to: 0.3 },
      );
      ting(t, 240, "A5", { damp: 2.6 });
    },
    "toggle-on": (t) => {
      seat(t, 0, { force: 0.45, rock: 0, by: 2, pan: -0.15 });
      ting(t, 70, "G6", { damp: 3.6, pan: 0.15 });
    },
    "toggle-off": (t) => {
      ting(t, 0, "G6", { force: 0.6, damp: 8, pan: 0.15 });
      seat(t, 72, { force: 0.9, rock: 0.5, by: -3, pan: -0.15 });
    },
    check: (t) => {
      ting(t, 0, "E6", { force: 0.6, damp: 6 });
      ting(t, 66, "B6", { damp: 2.6 });
    },
    uncheck: (t) => {
      ting(t, 0, "B6", { force: 0.55, damp: 9 });
      ting(t, 70, "E6", { force: 0.8, damp: 8, contact: 0.24 });
    },
    select: (t) => ting(t, 0, "F#6", { damp: 6, tip: 0.5 }),
    slide: (t) => ting(t, 0, "A6", { damp: 20, tip: 1.3 }),
    "step-up": (t) => {
      ting(t, 0, "D6", { force: 0.35, damp: 18 });
      ting(t, 30, "A6", { damp: 12 });
    },
    "step-down": (t) => {
      ting(t, 0, "A6", { force: 0.35, damp: 18 });
      ting(t, 30, "D6", { damp: 13, contact: 0.2 });
    },
    key: (t) =>
      t
        .strike(saucer, {
          contact: 0.13,
          hz: saucer.hz * (1.12 + 0.03 * t.either()),
          damp: 2.6,
        })
        .strike(spoon, { force: 0.5, contact: 0.09 }),
    backspace: (t) =>
      t
        .strike(saucer, { contact: 0.24, hz: saucer.hz * 0.8, damp: 3 })
        .strike(table, { force: 0.5, contact: 1.2 }),
    enter: (t) => {
      seat(t, 0, { force: 1.1, rock: 0.3, by: -4 });
      ting(t, 3, "D5", { force: 0.4, damp: 6, tip: 0 });
    },
    tab: (t) => {
      stir(
        t,
        0,
        44,
        [
          [0, 0.3],
          [1, 0.8],
        ],
        { level: 0.35 },
      );
      ting(t, 40, "B5", { damp: 7 });
    },
    next: (t) => {
      stir(
        t,
        0,
        125,
        [
          [0, 0.2],
          [0.6, 1],
          [1, 0.6],
        ],
        { pan: -0.6, to: 0.4 },
      );
      ting(t, 112, "E6", { damp: 5, pan: 0.45 });
    },
    back: (t) => {
      stir(
        t,
        0,
        125,
        [
          [0, 0.8],
          [0.3, 0.9],
          [1, 0.15],
        ],
        { pan: 0.6, to: -0.4 },
      );
      ting(t, 112, "A5", { damp: 6, pan: -0.45, contact: 0.22 });
    },
    refresh: (t) => {
      // Two turns of the spoon, and it's tapped off on the rim.
      stir(
        t,
        0,
        430,
        [
          [0, 0.15],
          [0.25, 0.8],
          [0.5, 0.35],
          [0.75, 0.9],
          [1, 0.2],
        ],
        { pan: -0.6, to: 0.6, level: 0.7 },
      );
      ting(t, 452, "D6", { damp: 2.4 });
      ting(t, 536, "D6", { force: 0.55, damp: 1.7 });
    },
    open: (t) => {
      // The cup comes off its saucer.
      t.strike(saucer, { force: 0.5, contact: 0.12, damp: 1.4 });
      stir(
        t,
        2,
        54,
        [
          [0, 0.2],
          [1, 0.9],
        ],
        { level: 0.4 },
      );
      ting(t, 60, "A6", { force: 0.8, damp: 3.6, tip: 0.2 });
    },
    close: (t) => {
      ting(t, 0, "A6", { force: 0.35, damp: 10, tip: 0.2 });
      seat(t, 52, { force: 1, rock: 0.8 });
    },
    expand: (t) => run(t, 0, ["B5", "E6", "F#6"], 42, { damp: 6 }),
    collapse: (t) => {
      run(t, 0, ["F#6", "E6"], 40, { damp: 9 });
      seat(t, 82, { force: 0.8, rock: 0.3, by: -1 });
    },
    dialog: (t) => {
      seat(t, 0, { force: 0.8, rock: 0.6, by: -3 });
      ting(t, 96, "D5", { force: 0.9, damp: 1.6, pan: -0.15, tip: 0.2 });
      ting(t, 108, "A5", { force: 0.8, damp: 1.6, pan: 0.15, tip: 0.2 });
    },
    lift: (t) => {
      t.strike(saucer, { force: 0.45, contact: 0.12, damp: 1.8 }).strike(
        saucer,
        { at: 14, force: 0.25, contact: 0.1, hz: saucer.hz * 1.06, damp: 2 },
      );
      ting(t, 40, "B6", { force: 0.6, damp: 9, tip: 0.1 });
    },
    drop: (t) => {
      for (const { at, force } of bounces({ gap: 74, keep: 0.45, count: 4 }))
        seat(t, at, { force: force * 1.1, rock: 0, by: -2 + 2 * (1 - force) });
    },
    add: (t) => {
      // A lump of sugar.
      t.strike(spoon, { force: 0.7, contact: 0.2, hz: 1650, damp: 2 });
      ting(t, 58, "F#5", { force: 0.7, damp: 3, tip: 0.1 });
      ting(t, 66, "D6", { force: 0.8, damp: 2.2, tip: 0.6 });
    },
    delete: (t) => {
      run(t, 0, ["E6", "B5", "G5"], 58, { damp: 7, from: 0.2, to: -0.1 });
      seat(t, 190, { force: 1.2, rock: 1, by: -6, pan: -0.15 });
    },
    copy: (t) => {
      ting(t, 0, "E6", { force: 0.9, damp: 7, pan: -0.4 });
      ting(t, 74, "E6", { damp: 5, pan: 0.4 });
      t.strike(saucer, { at: 74, force: 0.3, contact: 0.16, pan: 0.4 });
    },
    undo: (t) => {
      stir(
        t,
        0,
        92,
        [
          [0, 0.8],
          [1, 0.15],
        ],
        { pan: 0.4, to: -0.4, level: 0.45 },
      );
      ting(t, 40, "F#6", { force: 0.5, damp: 9, pan: 0.15 });
      ting(t, 98, "B5", { force: 0.9, damp: 6, pan: -0.35 });
    },
    like: (t) => {
      ting(t, 0, "A5", { force: 0.4, damp: 6 });
      ting(t, 46, "D7", { damp: 1.7, tip: 0.3 });
    },
    success: (t) => {
      ting(t, 0, "D6", { force: 0.75, damp: 2.2, pan: -0.2 });
      ting(t, 92, "F#6", { force: 0.8, damp: 2 });
      ting(t, 184, "A6", { damp: 1.1, pan: 0.2 });
    },
    error: (t) => {
      // A dull one, with a crack in it, and then lower.
      for (const [at, by] of [
        [0, -7],
        [128, -11],
      ]) {
        seat(t, at, { force: 1, rock: 0.5, by });
        t.strike(cup, {
          at,
          force: 0.7,
          contact: 0.4,
          hz: 740 * 2 ** ((by + 7) / 12),
          damp: 9,
          rattle: 0.9,
        });
      }
    },
    warning: (t) => {
      for (const at of [0, 158]) {
        ting(t, at, "A5", { force: 0.8, damp: 3.2, pan: -0.1 });
        ting(t, at, "D6", { force: 0.8, damp: 3.2, pan: 0.1 });
      }
    },
    info: (t) => ting(t, 0, "A6", { damp: 1.3, tip: 0.3 }),
    progress: (t) => ting(t, 0, "B5", { damp: 15, tip: 0.3, contact: 0.22 }),
    complete: (t) => {
      ting(t, 0, "A5", { force: 0.75, damp: 2, pan: -0.15 });
      ting(t, 138, "D6", { force: 0.95, damp: 1.1, pan: 0.05 });
      ting(t, 148, "A6", { force: 0.6, damp: 1.1, pan: 0.25 });
    },
    notify: (t) => {
      ting(t, 0, "B6", { force: 0.8, damp: 1.8, pan: -0.2 });
      ting(t, 126, "E6", { force: 0.95, damp: 1.3, pan: 0.2 });
    },
    send: (t) => {
      stir(
        t,
        0,
        90,
        [
          [0, 0.3],
          [1, 1.2],
        ],
        { pan: -0.3, to: 0.4, level: 0.35 },
      );
      run(t, 26, ["D6", "A6", "D7"], 40, { from: -0.1, to: 0.65, damp: 3.4 });
    },
    receive: (t) => {
      ting(t, 0, "A6", { force: 0.65, damp: 5, pan: -0.35 });
      seat(t, 82, { force: 0.45, rock: 0.4, by: 3 });
      ting(t, 82, "E6", { force: 0.8, damp: 3, pan: -0.05 });
    },
    lock: (t) => {
      // The lid goes on the pot.
      stir(
        t,
        0,
        110,
        [
          [0, 0.5],
          [1, 0.2],
        ],
        { level: 0.5 },
      );
      seat(t, 128, { force: 1.2, rock: 0.7, by: -5 });
      ting(t, 128, "D5", { force: 0.5, damp: 5, tip: 0 });
    },
    unlock: (t) => {
      t.strike(saucer, { force: 0.6, contact: 0.14, hz: 700, damp: 1.4 });
      stir(
        t,
        6,
        90,
        [
          [0, 0.2],
          [1, 0.7],
        ],
        { level: 0.45 },
      );
      run(t, 104, ["D6", "A6"], 84, { from: -0.1, to: 0.15, damp: 1.6 });
    },
    celebrate: (t) => {
      run(t, 0, ["D6", "E6", "F#6", "A6", "B6"], 66, {
        from: -0.5,
        to: 0.5,
        damp: 2,
      });
      ting(t, 380, "D6", { force: 0.8, damp: 0.9, pan: -0.3 });
      ting(t, 386, "A6", { force: 0.75, damp: 0.9 });
      ting(t, 392, "D7", { force: 0.7, damp: 0.9, pan: 0.3 });
    },
  },
  hands: {
    notes: "D5 E5 F#5 A5 B5 D6 E6 F#6 A6 B6 D7 E7",
    note: (t, at, name, { force = 1, damp = 1, pan = 0 } = {}) =>
      ting(t, at, name, { force: 0.9 * force, damp: 1.5 * damp, pan }),
    tap: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      t
        .strike(spoon, {
          at,
          force: 0.7 * force,
          contact: 0.09,
          hz: spoon.hz * 2 ** (by / 12),
          pan,
        })
        .strike(table, {
          at,
          force: 0.5 * force,
          contact: 0.6,
          hz: table.hz * 2 ** ((by + 7) / 12),
          pan,
        }),
    land: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      seat(t, at, { force, by, pan }),
    move: (t, at, len, { level = 1, up = 0, pan = 0, to = pan } = {}) =>
      stir(t, at, len, pace(up), { level: 0.55 * level, pan, to }),
  },
};
