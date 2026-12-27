import { inTurn, shifted } from "../gestures.mjs";
import { bounces, note, teeth } from "../studio.mjs";

// Under the trees. Leaves are thousands of small, dry touches that come and go
// together as the wind does. A twig bends, and breaks in a few cracks close
// together. A log with nothing left inside is a drum, and a woodpecker knocks
// on it some twenty times a second.
const twig = {
  name: "twig",
  hz: 1240,
  modes: [
    [1, 0.8],
    [1.63, 0.7],
    [2.5, 0.5],
    [3.9, 0.3],
    [5.8, 0.14],
  ],
  loss: 0.032,
  held: 260,
  size: 1.1,
  click: 0.45,
};
const log = {
  name: "log",
  hz: 330,
  modes: [
    [1, 1],
    [2.32, 0.46],
    [3.87, 0.24],
    [5.6, 0.1],
  ],
  loss: 0.0125,
  held: 15,
};
const acorn = {
  name: "acorn",
  hz: 1650,
  modes: [
    [1, 0.8],
    [1.9, 0.4],
    [3.2, 0.15],
  ],
  loss: 0.03,
  held: 280,
  size: 0.9,
  click: 0.4,
};
const moss = {
  name: "moss",
  hz: 190,
  modes: [
    [1, 1],
    [1.8, 0.7],
    [3, 0.4],
    [4.7, 0.2],
  ],
  loss: 0.13,
  held: 80,
};

/** Something small on a hollow log, by its note. */
const tok = (
  t,
  at,
  name,
  { force = 1, damp = 1, pan = 0, dry = 0.4, contact = 0.42 } = {},
) =>
  t
    .strike(log, {
      at,
      force,
      contact,
      hz: note(name),
      damp,
      pan,
      send: 0.35,
    })
    .strike(acorn, { at, force: force * dry, contact: 0.16, pan });
const snap = (t, at, { force = 1, by = 0, pan = 0, parts = 3 } = {}) => {
  const up = 2 ** (by / 12);
  let later = 0;
  for (let i = 0; i < parts; i++) {
    t.strike(twig, {
      at: at + later,
      force: force * (i === parts - 1 ? 1 : 0.35 + 0.25 * t.random()),
      contact: 0.08,
      hz: twig.hz * up * (1 + 0.12 * t.either()),
      pan,
    });
    later += 5 + 9 * t.random();
  }
  return t.crackle({
    at,
    len: later + 12,
    rate: 300,
    hz: 2300 * up,
    level: force * 0.5,
    ring: 0.7,
    pan,
  });
};
const leaves = (
  t,
  at,
  len,
  {
    level = 0.6,
    pan = 0,
    to = pan,
    swell = 1.2,
    dry = 1,
    rate = 620,
    wind = 0.5,
  } = {},
) =>
  t
    .crackle({
      at,
      len,
      rate,
      hz: 2500 * dry,
      level,
      alpha: 1.5,
      range: 120,
      ring: 0.45,
      spread: 1,
      swell,
      pan,
      to,
      wide: 0.45,
    })
    .whoosh({
      at,
      len,
      speed: [
        [0, 1.5],
        [0.45, 7],
        [1, 1.5],
      ],
      thick: 0.95,
      q: 0.6,
      wake: 0.3,
      gusts: 0.3,
      level: level * wind,
      pan,
      to,
    });
const thud = (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
  t
    .strike(moss, {
      at,
      force,
      contact: 2,
      hz: moss.hz * 2 ** (by / 12),
      pan,
    })
    .crackle({
      at,
      len: 34,
      rate: 420,
      hz: 1700,
      level: force * 0.4,
      ring: 0.6,
      pan,
    });
const peck = (t, at, count, name, { force = 0.8, pan = 0, gap = 46 } = {}) =>
  // Each knock is a little sooner and softer than the last.
  teeth(count, gap * (count - 1), [
    [0, 0.9],
    [1, 1.12],
  ]).forEach(({ at: later }, i) =>
    tok(t, at + later, name, {
      force: force * (1 - (0.5 * i) / count),
      damp: 3.4,
      dry: 1,
      contact: 0.24,
      pan,
    }),
  );
const run = inTurn(tok, 2.2);

export const grove = {
  id: "grove",
  name: "Grove",
  about: "Leaves, twigs and acorns on a hollow log. Dry, green and unforced.",
  suits: "notes, reading, outdoors and sustainable brands",
  kind: "outdoors",
  room: {
    // Trunks all around, each sending back a little.
    near: [
      [4.6, 0.26, 0],
      [13, 0.17, 0.6],
      [21, 0.15, -0.8],
      [34, 0.12, 0.3],
      [47, 0.09, -0.4],
      [70, 0.05, 0.9],
    ],
    tail: 0.42,
    bright: 2600,
    level: 0.09,
  },
  sounds: {
    hover: (t) => leaves(t, 0, 54, { level: 1, wind: 0.2, swell: 1 }),
    click: (t) => {
      snap(t, 0, { parts: 1 });
      tok(t, 1, "D5", { force: 0.4, damp: 6, dry: 0 });
    },
    press: (t) => {
      thud(t, 0, { by: 7 });
      tok(t, 0, "A4", { force: 0.45, damp: 7, dry: 0.4 });
    },
    release: (t) => {
      leaves(t, 0, 40, { level: 0.5, wind: 0.2 });
      snap(t, 16, { force: 0.8, by: 5, parts: 1 });
    },
    "double-click": (t) => {
      tok(t, 0, "A4", { force: 0.8, damp: 4, dry: 0.9 });
      tok(t, 96, "A4", { damp: 3, dry: 0.9 });
    },
    "long-press": (t) => {
      // It bends as far as it goes.
      teeth(11, 215, [
        [0, 0.3],
        [1, 1],
      ]).forEach(({ at }, i) =>
        t.strike(twig, {
          at,
          force: 0.18 + 0.04 * i,
          contact: 0.2,
          hz: 700 + 45 * i,
          damp: 1.4,
        }),
      );
      snap(t, 232, { force: 1.2 });
    },
    "toggle-on": (t) => {
      tok(t, 0, "A4", { force: 0.7, damp: 4, pan: -0.2 });
      tok(t, 72, "E5", { damp: 2.2, pan: 0.2 });
    },
    "toggle-off": (t) => {
      tok(t, 0, "E5", { force: 0.7, damp: 5, pan: 0.2 });
      tok(t, 72, "A4", { damp: 3, pan: -0.2 });
      leaves(t, 80, 70, { level: 0.2 });
    },
    check: (t) => {
      snap(t, 0, { force: 0.5, by: 2, parts: 1 });
      tok(t, 60, "G5", { damp: 1.9 });
    },
    uncheck: (t) => {
      tok(t, 0, "G5", { force: 0.55, damp: 5 });
      thud(t, 66, { force: 0.8, by: 5 });
    },
    select: (t) => tok(t, 0, "E5", { damp: 3, dry: 0.7 }),
    slide: (t) => t.strike(acorn, { force: 0.9, contact: 0.12, hz: 2300 }),
    "step-up": (t) => {
      snap(t, 0, { force: 0.35, by: 6, parts: 1 });
      tok(t, 28, "G5", { damp: 6 });
    },
    "step-down": (t) => {
      snap(t, 0, { force: 0.35, by: 2, parts: 1 });
      tok(t, 28, "C5", { damp: 6 });
    },
    key: (t) =>
      t
        .strike(acorn, {
          contact: 0.14,
          hz: acorn.hz * (1 + 0.04 * t.either()),
        })
        .strike(moss, { force: 0.3, contact: 1.2, hz: 340 }),
    backspace: (t) => {
      thud(t, 0, { force: 0.7, by: 8 });
      t.strike(acorn, { force: 0.4, contact: 0.24, hz: 1050 });
    },
    enter: (t) => {
      tok(t, 0, "D4", { damp: 2.6, dry: 0.9 });
      thud(t, 2, { force: 0.8 });
    },
    tab: (t) => {
      leaves(t, 0, 74, { level: 0.7, pan: -0.3, to: 0.3 });
      tok(t, 46, "B4", { force: 0.8, damp: 4 });
    },
    next: (t) => {
      leaves(t, 0, 210, { level: 1, pan: -0.8, to: 0.7, wind: 0.9 });
      tok(t, 124, "D5", { force: 0.4, damp: 4, pan: 0.4 });
    },
    back: (t) => {
      leaves(t, 0, 210, {
        level: 1,
        pan: 0.8,
        to: -0.7,
        dry: 0.55,
        wind: 0.9,
        rate: 420,
      });
      tok(t, 124, "A4", { force: 0.7, damp: 4, pan: -0.4 });
    },
    refresh: (t) => {
      // One gust, from one side of the wood to the other.
      leaves(t, 0, 560, {
        level: 1.2,
        pan: -0.8,
        to: 0.8,
        rate: 900,
        wind: 1.1,
        swell: 1.6,
      });
      snap(t, 210, { force: 0.3, by: 3, pan: -0.2 });
      tok(t, 500, "A4", { force: 0.7, damp: 1.6 });
    },
    open: (t) => {
      leaves(t, 0, 110, { level: 0.9, dry: 1.2, pan: -0.3, to: 0.3 });
      tok(t, 70, "E5", { force: 0.8, damp: 2.8 });
    },
    close: (t) => {
      leaves(t, 0, 80, { level: 0.6, dry: 0.7, pan: 0.3, to: -0.1 });
      tok(t, 62, "A4", { damp: 3.4 });
      thud(t, 64, { force: 0.5 });
    },
    expand: (t) => run(t, 0, ["A4", "D5", "E5"], 42, { from: -0.2, to: 0.2 }),
    collapse: (t) =>
      run(t, 0, ["E5", "D5", "A4"], 39, { from: 0.2, to: -0.2, damp: 3.4 }),
    dialog: (t) => {
      peck(t, 0, 5, "D4", { force: 0.9, gap: 48 });
      tok(t, 250, "A4", { force: 0.8, damp: 1.3 });
    },
    lift: (t) => {
      snap(t, 0, { force: 0.5, by: 3, parts: 2 });
      leaves(t, 6, 74, { level: 0.5, dry: 1.3 });
    },
    drop: (t) => {
      for (const { at, force } of bounces({ gap: 104, keep: 0.5, count: 4 }))
        t.strike(acorn, { at, force: force * 0.8, contact: 0.18 }).strike(log, {
          at,
          force: force * 0.8,
          contact: 0.6,
          hz: 262,
          damp: 3,
        });
      thud(t, 0, { force: 0.7 });
    },
    add: (t) => {
      // Into a pile of leaves, with the others.
      t.strike(acorn, { force: 0.8, contact: 0.16 });
      leaves(t, 2, 70, { level: 0.5 });
      tok(t, 64, "E5", { force: 0.8, damp: 2, dry: 0.7 });
    },
    delete: (t) => {
      snap(t, 0, { force: 1.2, by: -4, parts: 4 });
      leaves(t, 40, 300, {
        level: 0.9,
        dry: 0.75,
        pan: 0.2,
        to: -0.5,
        swell: 0.7,
      });
      thud(t, 316, { force: 1, by: -3, pan: -0.4 });
    },
    copy: (t) => {
      tok(t, 0, "D5", { force: 0.9, damp: 3.6, dry: 0.7, pan: -0.5 });
      tok(t, 80, "D5", { damp: 2.6, dry: 0.7, pan: 0.5 });
    },
    undo: (t) => {
      leaves(t, 0, 130, { level: 0.8, pan: 0.6, to: -0.5, dry: 0.85 });
      tok(t, 30, "E5", { force: 0.5, damp: 5, pan: 0.2 });
      tok(t, 108, "G4", { force: 0.9, damp: 3, pan: -0.35 });
    },
    like: (t) => {
      tok(t, 0, "A4", { force: 0.4, damp: 4 });
      tok(t, 50, "A5", { damp: 1.5, dry: 0.7 });
      leaves(t, 50, 120, { level: 0.16, dry: 1.3 });
    },
    success: (t) => {
      tok(t, 0, "A4", { force: 0.8, damp: 1.7, pan: -0.2 });
      tok(t, 94, "D5", { force: 0.85, damp: 1.5 });
      tok(t, 188, "A5", { damp: 1, pan: 0.2 });
      leaves(t, 210, 380, { level: 0.2, wind: 0.8 });
    },
    error: (t) => {
      snap(t, 0, { force: 1, by: -7, parts: 2 });
      tok(t, 0, "D#4", { force: 0.8, damp: 5 });
      snap(t, 126, { force: 1.1, by: -11, parts: 2 });
      tok(t, 126, "A3", { force: 1, damp: 4 });
      thud(t, 126, { force: 0.8 });
    },
    warning: (t) => {
      peck(t, 0, 3, "B4", { force: 0.9, gap: 44, pan: -0.15 });
      peck(t, 200, 3, "B4", { force: 1, gap: 44, pan: 0.15 });
    },
    info: (t) => tok(t, 0, "D5", { damp: 1.1, dry: 0.5 }),
    progress: (t) => tok(t, 0, "A4", { damp: 6, dry: 0.15, contact: 0.8 }),
    complete: (t) => {
      run(t, 0, ["A4", "D5"], 100, { from: -0.15, to: 0, damp: 1.8 });
      tok(t, 206, "E5", { damp: 0.9, pan: 0.2 });
      tok(t, 214, "A4", { force: 0.8, damp: 0.9, pan: -0.15 });
      leaves(t, 210, 520, { level: 0.24, wind: 1, dry: 0.9 });
    },
    notify: (t) => {
      peck(t, 0, 7, "E5", { force: 0.95, gap: 45, pan: -0.15 });
      tok(t, 330, "A5", { force: 0.6, damp: 1.6, pan: 0.2 });
    },
    send: (t) => {
      // The seed of a maple, thrown and turning.
      for (let i = 0; i < 7; i++)
        t.whoosh({
          at: i * 27,
          len: 30,
          speed: [
            [0, 2],
            [0.5, 8 + 0.9 * i],
            [1, 2],
          ],
          thick: 1.5,
          q: 0.8,
          level: 0.9,
          pan: -0.4 + 0.18 * i,
        });
      snap(t, 0, { force: 0.5, by: 4, parts: 1, pan: -0.4 });
    },
    receive: (t) => {
      leaves(t, 0, 90, { level: 0.6, pan: -0.7, to: -0.2 });
      tok(t, 78, "D5", { force: 0.6, damp: 3.4, pan: -0.25 });
      tok(t, 136, "A4", { damp: 2.6, pan: -0.05 });
    },
    lock: (t) => {
      leaves(t, 0, 120, { level: 0.5, dry: 0.7 });
      tok(t, 118, "D4", { force: 1.1, damp: 2.6, dry: 0.8 });
      thud(t, 118, { force: 1.1, by: -4 });
    },
    unlock: (t) => {
      snap(t, 0, { force: 0.7, by: 0, parts: 2 });
      run(t, 60, ["D4", "A4", "E5"], 76, { from: -0.2, to: 0.2, damp: 1.6 });
      leaves(t, 60, 320, { level: 0.22, dry: 1.2, pan: -0.3, to: 0.3 });
    },
    celebrate: (t) => {
      run(t, 0, ["A4", "B4", "D5", "E5", "A5"], 70, {
        from: -0.5,
        to: 0.5,
        damp: 1.5,
      });
      leaves(t, 260, 760, {
        level: 0.6,
        pan: 0.6,
        to: -0.6,
        rate: 800,
        wind: 0.8,
      });
      peck(t, 372, 6, "A4", { force: 0.7, pan: -0.3 });
      tok(t, 640, "A5", { force: 0.9, damp: 0.8, pan: 0.2 });
      tok(t, 646, "D5", { force: 0.8, damp: 0.8, pan: -0.1 });
    },
  },
  hands: {
    notes: "A3 C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6",
    note: (t, at, name, { force = 1, damp = 1, pan = 0 } = {}) =>
      tok(t, at, name, { force, damp: 0.8 + 0.7 * damp, dry: 0.25, pan }),
    tap: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      t.strike(acorn, {
        at,
        force: 0.9 * force,
        contact: 0.16,
        hz: acorn.hz * 2 ** (by / 12),
        pan,
      }),
    land: (t, at, { force = 1, by = 0, pan = 0 } = {}) => {
      thud(t, at, { force: 0.9 * force, by, pan });
      return tok(t, at, shifted("D4", by), {
        force: 0.7 * force,
        damp: 5,
        dry: 0.7,
        pan,
      });
    },
    move: (t, at, len, { level = 1, up = 0, pan = 0, to = pan } = {}) =>
      leaves(t, at, len, {
        level: 0.6 * level,
        dry: 2 ** (0.4 * up),
        swell: up > 0 ? 1.8 : up < 0 ? 0.6 : 1.2,
        pan,
        to,
      }),
  },
};
