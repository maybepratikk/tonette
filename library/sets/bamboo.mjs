import { inTurn, shifted } from "../gestures.mjs";
import { bounces, note } from "../studio.mjs";

// Canes that knock together in a garden. Two things are heard at once: the
// wall, which is wood and stops soon, and the air shut inside it, which can
// only fit one, three and five quarters of a wave.
const wall = {
  name: "wall",
  hz: 1180,
  modes: [
    [1, 0.7],
    [1.58, 0.6],
    [2.42, 0.45],
    [3.7, 0.28],
    [5.2, 0.14],
  ],
  loss: 0.022,
  held: 130,
  size: 2.2,
  click: 0.35,
};
const inside = {
  name: "inside",
  hz: 440,
  modes: [
    [1, 1],
    [2.97, 0.3],
    [4.9, 0.1],
  ],
  loss: 0.013,
  held: 22,
};
const rock = {
  name: "rock",
  hz: 260,
  modes: [
    [1, 1],
    [1.7, 0.6],
    [2.8, 0.4],
  ],
  loss: 0.09,
  held: 120,
};

/** One cane is hit. Longer ones are lower, and their walls are too. */
const clack = (
  t,
  at,
  name,
  { force = 1, damp = 1, pan = 0, dry = 0.5, contact = 0.3 } = {},
) => {
  const hz = note(name);
  return t
    .strike(inside, {
      at,
      force,
      contact: contact * 2.4,
      hz,
      damp,
      pan,
      send: 0.35,
    })
    .strike(wall, {
      at,
      force: force * dry,
      contact,
      hz: wall.hz * (hz / 440) ** 0.5,
      damp: 1 + 0.25 * damp,
      rattle: 0.18,
      pan,
    });
};
/** Split ones, bound together. */
const rattle = (t, at, len, count, { force = 0.5, pan = 0, to = pan } = {}) => {
  for (let i = 0; i < count; i++) {
    const share = (i + 0.7 * t.random()) / count;
    t.strike(wall, {
      at: at + len * share,
      force: force * (0.4 + 0.6 * t.random()),
      contact: 0.16,
      hz: wall.hz * 2 ** (0.4 + 0.5 * t.either()),
      damp: 1.6,
      pan: pan + (to - pan) * share + 0.2 * t.either(),
    });
  }
  return t;
};
/** Someone blows over the end of one. */
const breath = (
  t,
  at,
  len,
  name,
  { level = 0.3, pan = 0, to = pan, bend = 0 } = {},
) => {
  const hz = note(name);
  const from = hz * 2 ** (bend / 12);
  return t
    .noise({
      at,
      len,
      hz: [
        [0, from],
        [0.3, hz],
        [1, hz],
      ],
      q: 14,
      level: level * 1.8,
      peak: 0.35,
      curve: 1.6,
      pan,
      to,
      send: 0.4,
    })
    .noise({
      at,
      len: len * 0.8,
      hz: hz * 4.2,
      q: 0.8,
      level: level * 0.22,
      peak: 0.25,
      pan,
      to,
    })
    .tone({
      at: at + len * 0.08,
      hz,
      level: level * 0.5,
      attack: len * 0.3,
      hold: len * 0.15,
      fade: len * 0.12,
      partials: [1, 0.06, 0.12],
      bend,
      bendFor: len * 0.12,
      pan,
      to,
      send: 0.4,
    });
};
const run = inTurn(clack, 2);

export const bamboo = {
  id: "bamboo",
  name: "Bamboo",
  about: "Hollow canes knocking in a garden. Airy and unhurried.",
  suits: "wellbeing, travel, tea and slow software",
  kind: "outdoors",
  room: {
    // Out of doors: the ground, a fence, and little else.
    near: [
      [3.4, 0.4, 0],
      [11.5, 0.2, -0.7],
      [17.2, 0.16, 0.8],
      [29, 0.08, -0.3],
    ],
    tail: 0.34,
    bright: 3000,
    level: 0.1,
  },
  sounds: {
    hover: (t) => rattle(t, 0, 8, 1, { force: 1 }),
    click: (t) => clack(t, 0, "A4", { damp: 2.4, dry: 0.7 }),
    press: (t) => clack(t, 0, "D4", { damp: 3, dry: 0.5, contact: 0.5 }),
    release: (t) => clack(t, 0, "E5", { damp: 3, dry: 0.8, contact: 0.2 }),
    "double-click": (t) => {
      clack(t, 0, "A4", { force: 0.8, damp: 3.4, dry: 0.7, pan: -0.1 });
      clack(t, 96, "B4", { damp: 2.6, dry: 0.7, pan: 0.1 });
    },
    "long-press": (t) => {
      breath(t, 0, 250, "D4", { level: 0.4, bend: -2 });
      clack(t, 238, "A4", { force: 1.1, damp: 1.8 });
    },
    "toggle-on": (t) => {
      clack(t, 0, "E4", { force: 0.7, damp: 3.5, pan: -0.2 });
      clack(t, 72, "B4", { damp: 1.9, pan: 0.2 });
    },
    "toggle-off": (t) => {
      clack(t, 0, "B4", { force: 0.7, damp: 3.5, pan: 0.2 });
      clack(t, 72, "E4", { damp: 2.6, pan: -0.2, contact: 0.45 });
    },
    check: (t) => {
      clack(t, 0, "A4", { force: 0.6, damp: 3.2, dry: 0.8 });
      clack(t, 64, "E5", { damp: 1.6 });
    },
    uncheck: (t) => {
      clack(t, 0, "E5", { force: 0.55, damp: 4 });
      clack(t, 70, "G4", { force: 0.85, damp: 3, contact: 0.45 });
    },
    select: (t) => clack(t, 0, "D5", { damp: 2.6, dry: 0.4 }),
    slide: (t) => rattle(t, 0, 20, 2, { force: 1 }),
    "step-up": (t) => {
      rattle(t, 0, 6, 1, { force: 0.4 });
      clack(t, 24, "D5", { damp: 5, dry: 0.4 });
    },
    "step-down": (t) => {
      rattle(t, 0, 6, 1, { force: 0.4 });
      clack(t, 24, "E4", { damp: 5, dry: 0.4 });
    },
    key: (t) =>
      clack(t, 0, "G5", { force: 0.7, damp: 7, dry: 1.4, contact: 0.2 }),
    backspace: (t) =>
      clack(t, 0, "A4", { force: 0.5, damp: 8, dry: 1.2, contact: 0.36 }),
    enter: (t) => {
      clack(t, 0, "D4", { force: 1.1, damp: 2.8, dry: 1 });
      rattle(t, 14, 36, 3, { force: 0.35 });
    },
    tab: (t) => {
      breath(t, 0, 60, "E5", { level: 0.35 });
      clack(t, 36, "G4", { damp: 3 });
    },
    next: (t) => {
      breath(t, 0, 170, "D5", { level: 0.5, pan: -0.6, to: 0.6, bend: -5 });
      clack(t, 116, "D5", { force: 0.7, damp: 3, pan: 0.4 });
    },
    back: (t) => {
      breath(t, 0, 170, "A4", { level: 0.5, pan: 0.6, to: -0.6, bend: 5 });
      clack(t, 116, "A4", { force: 0.7, damp: 3.4, pan: -0.4 });
    },
    refresh: (t) => {
      // A gust goes through all of them.
      t.whoosh({
        len: 440,
        speed: [
          [0, 2],
          [0.45, 9],
          [1, 3],
        ],
        thick: 1.6,
        q: 0.9,
        level: 0.35,
        pan: -0.6,
        to: 0.6,
      });
      rattle(t, 60, 330, 11, { force: 0.4, pan: -0.5, to: 0.5 });
      run(t, 90, ["E4", "A4", "D5"], 120, { from: -0.4, to: 0.3, damp: 2.6 });
      clack(t, 460, "A4", { damp: 1.3 });
    },
    open: (t) => {
      clack(t, 0, "A4", { force: 0.6, damp: 3.6 });
      breath(t, 8, 130, "E5", { level: 0.4, bend: -3 });
      clack(t, 66, "E5", { force: 0.7, damp: 2.4 });
    },
    close: (t) => {
      breath(t, 0, 90, "E5", { level: 0.35, bend: 1 });
      clack(t, 58, "A4", { force: 0.95, damp: 3 });
    },
    expand: (t) =>
      run(t, 0, ["E4", "G4", "B4"], 40, { from: -0.2, to: 0.2, damp: 3 }),
    collapse: (t) =>
      run(t, 0, ["B4", "G4", "E4"], 37, { from: 0.2, to: -0.2, damp: 3.8 }),
    dialog: (t) => {
      clack(t, 0, "D4", { damp: 1.2, pan: -0.15 });
      breath(t, 20, 380, "A4", { level: 0.42, bend: -1 });
      clack(t, 104, "A4", { force: 0.8, damp: 1.3, pan: 0.15 });
    },
    lift: (t) => {
      rattle(t, 0, 30, 3, { force: 0.5 });
      clack(t, 38, "E5", { force: 0.7, damp: 3.4 });
    },
    drop: (t) => {
      for (const { at, force } of bounces({ gap: 96, keep: 0.5, count: 4 }))
        clack(t, at, "E4", { force: force * 1.1, damp: 3, dry: 0.9 });
      t.strike(rock, { force: 0.7, contact: 1.2 });
    },
    add: (t) => {
      clack(t, 0, "A4", { force: 0.8, damp: 2.4, pan: -0.15 });
      clack(t, 78, "D5", { force: 0.9, damp: 1.5, pan: 0.1 });
      rattle(t, 88, 60, 3, { force: 0.25, pan: 0.2 });
    },
    delete: (t) => {
      run(t, 0, ["D5", "B4", "G4", "E4"], 48, { from: 0.3, to: -0.3, damp: 4 });
      t.strike(rock, { at: 206, contact: 1, pan: -0.25 });
      rattle(t, 206, 90, 6, { force: 0.5, pan: -0.25 });
    },
    copy: (t) => {
      clack(t, 0, "B4", { force: 0.9, damp: 3.4, pan: -0.45 });
      clack(t, 78, "B4", { damp: 2.4, pan: 0.45 });
    },
    undo: (t) => {
      breath(t, 0, 140, "G4", { level: 0.42, bend: 7, pan: 0.4, to: -0.4 });
      clack(t, 96, "E4", { force: 0.9, damp: 3, pan: -0.35 });
    },
    like: (t) => {
      clack(t, 0, "E4", { force: 0.4, damp: 3.6 });
      clack(t, 48, "A5", { damp: 1.4, dry: 0.35 });
    },
    success: (t) => {
      clack(t, 0, "A4", { force: 0.8, damp: 1.6, pan: -0.2 });
      clack(t, 96, "D5", { force: 0.85, damp: 1.5 });
      clack(t, 192, "E5", { damp: 1, pan: 0.2 });
      breath(t, 200, 420, "E5", { level: 0.3 });
    },
    error: (t) => {
      for (const [at, name] of [
        [0, "D#4"],
        [130, "A3"],
      ]) {
        clack(t, at, name, { force: 1, damp: 4, dry: 1.4, contact: 0.2 });
        t.strike(rock, { at, force: 0.8, contact: 0.9 });
        rattle(t, at, 24, 2, { force: 0.6 });
      }
    },
    warning: (t) => {
      for (const at of [0, 168]) {
        clack(t, at, "B4", { force: 0.9, damp: 2.4, pan: -0.1 });
        clack(t, at + 9, "E5", { force: 0.7, damp: 2.4, pan: 0.1 });
      }
    },
    info: (t) => {
      clack(t, 0, "D5", { force: 0.9, damp: 1.2 });
      breath(t, 14, 240, "D5", { level: 0.22 });
    },
    progress: (t) => clack(t, 0, "A4", { damp: 6, dry: 0.2, contact: 0.5 }),
    complete: (t) => {
      // It fills, tips over, and knocks on the stone.
      breath(t, 0, 190, "E4", { level: 0.4, bend: -4 });
      clack(t, 170, "A4", { force: 1.1, damp: 1, dry: 0.7 });
      t.strike(rock, { at: 170, force: 0.6, contact: 0.8 });
      clack(t, 182, "E5", { force: 0.5, damp: 1, pan: 0.25 });
    },
    notify: (t) => {
      breath(t, 0, 150, "A5", { level: 0.34, pan: -0.2 });
      clack(t, 0, "A5", { force: 0.8, damp: 1.4, pan: -0.2 });
      clack(t, 136, "E5", { force: 0.95, damp: 1.1, pan: 0.2 });
    },
    send: (t) => {
      breath(t, 0, 210, "A5", { level: 0.5, bend: -9, pan: -0.3, to: 0.8 });
      clack(t, 0, "D5", { force: 0.6, damp: 3.4, pan: -0.25 });
    },
    receive: (t) => {
      breath(t, 0, 90, "D5", { level: 0.36, bend: 4, pan: -0.6, to: -0.1 });
      clack(t, 84, "G4", { damp: 2.2, pan: -0.05 });
    },
    lock: (t) => {
      clack(t, 0, "G4", { force: 0.7, damp: 3 });
      rattle(t, 40, 60, 4, { force: 0.4 });
      clack(t, 122, "D4", { force: 1.1, damp: 2.8, dry: 0.9 });
      t.strike(rock, { at: 122, force: 0.8, contact: 1 });
    },
    unlock: (t) => {
      rattle(t, 0, 50, 4, { force: 0.5 });
      run(t, 60, ["D4", "A4"], 78, { from: -0.15, to: 0, damp: 2 });
      breath(t, 196, 330, "E5", { level: 0.34 });
      clack(t, 214, "E5", { force: 0.9, damp: 1.1, pan: 0.15 });
    },
    celebrate: (t) => {
      run(t, 0, ["D4", "E4", "A4", "B4", "D5", "E5"], 62, {
        from: -0.5,
        to: 0.5,
        damp: 1.6,
      });
      rattle(t, 370, 260, 12, { force: 0.35, pan: -0.5, to: 0.5 });
      breath(t, 380, 700, "A5", { level: 0.36, bend: -1 });
      clack(t, 392, "A4", { force: 0.9, damp: 0.8, pan: -0.2 });
      clack(t, 400, "A5", { force: 0.7, damp: 0.8, pan: 0.2 });
    },
  },
  hands: {
    notes: "D4 E4 G4 A4 B4 D5 E5 G5 A5 B5 D6 E6",
    note: (t, at, name, { force = 1, damp = 1, pan = 0 } = {}) =>
      clack(t, at, name, { force, damp: 0.8 + 0.8 * damp, pan, dry: 0.35 }),
    tap: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      t.strike(wall, {
        at,
        force: 0.8 * force,
        contact: 0.16,
        hz: wall.hz * 2 ** ((by + 5) / 12),
        damp: 1.5,
        rattle: 0.18,
        pan,
      }),
    land: (t, at, { force = 1, by = 0, pan = 0 } = {}) =>
      clack(t, at, shifted("D4", by), {
        force: 1.1 * force,
        damp: 6,
        dry: 0.8,
        contact: 0.5,
        pan,
      }),
    move: (t, at, len, { level = 1, up = 0, pan = 0, to = pan } = {}) =>
      breath(t, at, len, up > 0 ? "D5" : up < 0 ? "G4" : "A4", {
        level: 0.45 * level,
        bend: -4 * up,
        pan,
        to,
      }),
  },
};
