// A picture book that's read out loud, with a few musicians beside it. Everyone
// in it has an instrument, as in the old stories: the mouse is a plucked violin,
// the bird a recorder, the bear a bassoon, and whatever flies or falls is a
// whistle that slides. Feet are blocks of wood. It's timed the way cartoons
// are, in frames: a step is two or three of them, and there's always a gap
// before the joke.
import { note } from "../../studio.mjs";
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const toe = pick("toe", 3);
const block = pick("block", 4);
const thud = pick("thud", 3);
const page = pick("page", 6);
const pop = pick("pop", 4);
const bubble = pick("bubble", 3);

/** A frame of a film. */
const f = 1000 / 24;

/** The mouse. `other` is its second pluck of the same string. */
const mouse = (c, high, at = 0, level = 0, more = {}) =>
  c.note("pizz", high, at, level, { long: 210, end: 170, ...more });
const bird = (c, high, at = 0, level = 0, more = {}) =>
  c.note("pipe", high, at, level, { long: 190, end: 50, ...more });
const bear = (c, high, at = 0, level = 0, more = {}) =>
  c.note("bear", high, at, level, { long: 230, end: 70, ...more });
const bell = (c, high, at = 0, level = 0, more = {}) =>
  c.note("bells", high, at, level, { ...rings(700), ...more });
/** Notes one after another. */
const walk = (
  who,
  c,
  highs,
  step,
  { from = 0, level = 0, up = 0.4, ...more } = {},
) =>
  highs.map((high, k) =>
    who(c, high, from + k * step, level + (k - highs.length + 1) * up, more),
  );

/** From one note to another without a step between: up it flies, down it falls. */
function slide(c, from, to, ms, at = 0, level = 0, more = {}) {
  const [id, , , how] = c.note("whistle", from, at, level);
  const far = note(to) / note(from);
  const long = (ms * how.rate * Math.log(far)) / (1 - 1 / far);
  return [
    id,
    at,
    level,
    { ...how, to: long, bend: [1, far], hit: 0, soft: 8, end: 45, ...more },
  ];
}

export const storybook = {
  id: "storybook",
  name: "Storybook",
  about:
    "A plucked violin, a recorder, a bassoon and turning pages. Every one a character.",
  suits: "children, stories, games and learning",
  kind: "recorded",
  recorded: true,
  edge: -10,
  sounds: {
    hover: (_, i) => [
      [toe(i), 0, 0, { rate: [1.3, 1.38, 1.22][i], long: 50, end: 35 }],
    ],
    click: (_, i) => [
      [block(i), 0, 0, { rate: [1.04, 1.1, 0.98][i], long: 90, end: 60 }],
    ],
    press: (c, i) => [
      mouse(c, "G3", 0, 0, {
        other: i === 1,
        long: [110, 95, 125][i],
        end: 70,
      }),
    ],
    release: (c, i) => [
      mouse(c, "D5", 0, 0, { other: i === 1, long: [75, 68, 84][i], end: 50 }),
    ],
    "double-click": (_, i) => [
      [block(i), 0, -1, { rate: 1.12, long: 70, end: 45 }],
      [block(i, 1), [104, 98, 111][i], 0, { rate: 1.3, long: 90, end: 60 }],
    ],
    // It's pulled back, further and further, and off it goes.
    "long-press": (c) => [
      slide(c, "G5", "D6", 340, 0, -3),
      ["pop-2", 372, 0, { rate: 1.2, long: 130, end: 80 }],
    ],

    "toggle-on": (c, i) => [
      [pop(i), 0, -1, { rate: [1.5, 1.6, 1.42][i], long: 100, end: 70 }],
      mouse(c, "E5", 14, -1, { other: i === 1, long: 170, end: 130 }),
    ],
    "toggle-off": (c, i) => [
      [block(i), 0, -2, { rate: 0.78, long: 80, end: 50 }],
      mouse(c, "C4", 12, 0, {
        other: i === 1,
        bend: [1, 0.9],
        long: [120, 110, 132][i],
        end: 80,
      }),
    ],
    check: (c, i) => [
      [toe(i), 0, -5, { rate: 1.1, long: 60 }],
      bell(c, "G6", 2, 0, { long: [150, 135, 168][i], end: 110 }),
    ],
    uncheck: (c, i) => [
      [toe(i), 0, 0, { rate: 0.66, long: 70, end: 45 }],
      mouse(c, "A4", 0, -2, {
        other: i === 1,
        bend: [1, [0.7, 0.73, 0.67][i]],
        long: [150, 138, 162][i],
        end: 90,
      }),
    ],
    select: (c, i) => [
      mouse(c, "A4", 0, 0, {
        other: i === 1,
        long: [120, 110, 132][i],
        end: 85,
      }),
      [toe(i), 0, -7, { long: 50 }],
    ],
    slide: (_, i) => [
      [toe(i), 0, 0, { rate: [1.62, 1.7, 1.54][i], long: 38, end: 26 }],
    ],
    "step-up": (c, i) => [
      mouse(c, "C5", 0, 0, {
        other: i === 1,
        bend: [0.97, 1.2],
        long: [84, 78, 92][i],
        end: 55,
      }),
    ],
    "step-down": (c, i) => [
      mouse(c, "G4", 0, 0, {
        other: i === 1,
        bend: [1.03, [0.84, 0.86, 0.8][i]],
        long: [90, 84, 98][i],
        end: 55,
      }),
      [toe(i), 0, -9, { rate: 0.8, long: 40 }],
    ],

    key: (_, i) => [
      [toe(i), 0, 0, { rate: [0.96, 1.03, 0.9][i], long: 70, end: 50 }],
    ],
    backspace: (c, i) => [
      [toe(i, 1), 0, -4, { rate: 0.8, long: 60 }],
      mouse(c, "B3", 4, 0, { other: i === 1, long: [80, 74, 88][i], end: 50 }),
    ],
    enter: (c, i) => [
      [block(i, 1), 0, 0, { rate: [0.84, 0.88, 0.8][i], long: 130, end: 90 }],
      mouse(c, "C4", 6, -2, { other: i === 1, long: 200, end: 150 }),
    ],

    // One foot, then the other.
    tab: (_, i) => [
      [block(i, 2), 0, -2, { rate: 0.86, long: 80, end: 50 }],
      [block(i), [2 * f, 78, 90][i], 0, { rate: 1.16, long: 90, end: 60 }],
    ],
    next: (_, i) => [
      [
        page(i),
        0,
        0,
        {
          rate: [1.12, 1.06, 1.18][i],
          long: 330,
          end: 120,
          pan: [0.08, -0.08],
        },
      ],
    ],
    back: (_, i) => [
      [
        page(i, 3),
        0,
        0,
        { rate: [0.94, 0.9, 0.98][i], long: 360, end: 120, pan: [-0.08, 0.08] },
      ],
    ],
    // Once around the tree.
    refresh: (c) => [
      ...walk(mouse, c, ["C5", "E5", "G5", "E5", "C5", "G4"], 2 * f, {
        up: 0,
        long: 110,
        end: 60,
      }),
      bell(c, "C6", 13 * f, 0, rings(650)),
      ["toe-1", 13 * f, -4],
    ],

    open: (c, i) => [
      [page(i, 1), 0, -2, { rate: 1.05, long: 260, end: 110 }],
      ...walk(mouse, c, ["G4", "C5", "E5"], [42, 38, 47][i], {
        from: 90,
        up: 0.8,
      }),
    ],
    close: (c, i) => [
      [page(i, 4), 0, -3, { rate: 1.2, long: 170, end: 60 }],
      [thud(i), 180, 0, { rate: [1.16, 1.22, 1.1][i], long: 170, end: 120 }],
      mouse(c, "C4", 182, -5, { long: 150, end: 100 }),
    ],
    expand: (c, i) => [
      slide(
        c,
        ["C6", "B5", "C6"][i],
        ["G6", "G6", "A6"][i],
        [230, 215, 250][i],
      ),
    ],
    collapse: (c, i) => [
      slide(
        c,
        ["G6", "G6", "A6"][i],
        ["C6", "B5", "C6"][i],
        [190, 178, 208][i],
        0,
        -1,
      ),
      [toe(i), [196, 184, 214][i], -3, { rate: 1.1 }],
    ],
    // The curtain, and who's behind it.
    dialog: (c) => [
      mouse(c, "C4", 0, 0, rings(500)),
      mouse(c, "G4", 16, -1, rings(500)),
      mouse(c, "E5", 32, -1, rings(500)),
      ["ting-1", 32, -9, rings(1000)],
    ],

    lift: (c, i) => [
      mouse(c, "E5", 0, 0, {
        other: i === 1,
        bend: [0.94, 1.3],
        long: [130, 120, 142][i],
        end: 80,
      }),
    ],
    // Down it falls. And lands.
    drop: (c, i) => [
      slide(c, "E6", ["G5", "A5", "F#5"][i], [130, 120, 142][i], 0, -4),
      [thud(i), [138, 128, 150][i], 0, { rate: 1.24, long: 150, end: 100 }],
    ],
    add: (c) => [
      ["pop-1", 0, 0, { rate: 1.1, long: 150, end: 90 }],
      bell(c, "E6", 3 * f, -1, rings(260)),
      bell(c, "A6", 5 * f, 0, rings(700)),
    ],
    delete: (c) => [
      slide(c, "A6", "D5", 520, 0, -1),
      ["thud-1", 14 * f, 0, { rate: 0.92 }],
      bear(c, "D2", 14 * f, -4, { long: 200 }),
    ],
    copy: (c, i) => [
      mouse(c, "E5", 0, 0, { other: i === 1, long: 120, end: 80 }),
      mouse(c, ["E5", "E5", "E5"][i], [3 * f, 112, 137][i], -2, {
        other: i !== 1,
        long: 150,
        end: 110,
      }),
      [toe(i), [0, 112, 0][i], -6, { long: 50 }],
    ],
    undo: (c, i) => [
      ...walk(mouse, c, ["G5", "E5", "C5"], [58, 54, 63][i], {
        up: 0,
        long: 80,
        end: 50,
      }),
      [block(i), [178, 166, 193][i], 0, { rate: 0.94, long: 110, end: 70 }],
    ],
    like: (c, i) => [
      [bubble(i), 0, -3, { rate: 1.2, long: 130, end: 80 }],
      bell(c, "C6", 34, -1, rings(300)),
      bell(c, ["G6", "A6", "G6"][i], [90, 84, 97][i], 0, rings(420)),
    ],

    // Up a small ladder, two frames for each rung.
    success: (c) => [
      ...walk(bell, c, ["C6", "D6", "E6", "G6"], 2 * f, {
        up: 0.3,
        ...rings(380),
      }),
      bell(c, "C7", 9 * f, 1, rings(900)),
      mouse(c, "C4", 9 * f, -1, rings(400)),
      mouse(c, "G4", 9 * f, -2, rings(400)),
      ["ting-2", 9 * f, -12, rings(900)],
    ],
    // The mouse trips, and lands on the bear.
    error: (c) => [
      mouse(c, "G4", 0, -1, { long: 120, end: 70 }),
      mouse(c, "E4", 140, -1, { long: 90, end: 60 }),
      mouse(c, "C4", 230, -1, { long: 90, end: 60 }),
      bear(c, "F2", 330, 0, { long: 330, end: 140, bend: [1.03, 0.94] }),
      ["block-2", 330, -5, { rate: 0.7 }],
    ],
    // On tiptoe.
    warning: (c) => [
      ...walk(mouse, c, ["C4", "D#4", "F#4", "A4"], 3 * f, {
        up: 0.5,
        long: 130,
        end: 80,
      }),
      ...[0, 1, 2, 3].map((k) =>
        mouse(c, "C5", 12 * f + k * 70, -1 - k * 0.4, {
          other: k % 2 === 1,
          long: k === 3 ? 260 : 90,
          end: k === 3 ? 200 : 40,
        }),
      ),
    ],
    info: (c) => [
      bird(c, "G5", 0, -1, { long: 120, end: 40 }),
      bird(c, "D6", 3 * f, 0, { long: 260, end: 90 }),
      ["tink-1", 3 * f, -10],
    ],

    progress: () => [
      ["toe-1", 0, 0, { rate: 1.12, long: 60 }],
      ["toe-2", 3 * f, -1, { rate: 0.86, long: 80 }],
    ],
    complete: (c) => [
      ...walk(mouse, c, ["C4", "E4", "G4", "C5"], 2 * f, {
        long: 130,
        end: 80,
      }),
      ...walk(bell, c, ["E6", "G6"], 2 * f, { from: 8 * f, ...rings(400) }),
      bell(c, "C7", 13 * f, 1, rings(1100)),
      bell(c, "E6", 13 * f, -2, rings(1100)),
      mouse(c, "C4", 13 * f, -1, rings(500)),
      ["ting-1", 13 * f, -10, rings(1000)],
    ],

    // The clock on the wall knows this one.
    notify: (c) => [
      bird(c, "G5", 0, 0, { long: 200, end: 60 }),
      bird(c, "E5", 7 * f, 0, { long: 320, end: 130 }),
      bell(c, "E6", 7 * f, -9, rings(700)),
    ],
    send: (c) => [
      ["page-3", 0, -5, { rate: 1.3, long: 180, end: 90 }],
      ...walk(bird, c, ["G5", "B5", "D6"], 50, { up: 0.6, long: 70, end: 26 }),
      slide(c, "D6", "A6", 170, 160, -3),
    ],
    receive: (c) => [
      slide(c, "A6", "D6", 150, 0, -4),
      bird(c, "D6", 160, -1, { long: 80, end: 30 }),
      bird(c, "G5", 230, 0, { long: 180, end: 70 }),
      ["toe-1", 230, -5],
    ],

    lock: (c) => [
      ["wind-1", 0, -2, { rate: 1, long: 330, end: 30 }],
      ["block-3", 9 * f, 0, { rate: 0.8 }],
      bear(c, "C3", 9 * f, -4, { long: 150 }),
    ],
    unlock: (c) => [
      ["wind-2", 0, -4, { rate: 1.2, long: 200, end: 40 }],
      ["pop-3", 6 * f, -1, { rate: 1.1, long: 140 }],
      bell(c, "G5", 8 * f, 0, rings(500)),
      bell(c, "D6", 10 * f, 0, rings(700)),
    ],
    // Everyone in the book comes out to bow.
    celebrate: (c) => [
      ...["C4", "G4", "C4", "G4"].map((high, k) =>
        k % 2
          ? mouse(c, high, k * 6 * f, -3)
          : bear(c, "C3", k * 6 * f, -3, { long: 150 }),
      ),
      ...["G5", "A5", "G5", "E5", "G5", "C6"].map((high, k) =>
        bird(c, high, [0, 3, 6, 9, 12, 15][k] * f, 0, { long: 110, end: 40 }),
      ),
      ...[3, 9, 15, 21].map((at) => ["toe-1", at * f, -6]),
      ...["G6", "E6", "G6", "C7"].map((high, k) =>
        bell(c, high, (18 + k * 2) * f, -2, rings(300)),
      ),
      bear(c, "C3", 27 * f, -2, { long: 260 }),
      mouse(c, "G4", 27 * f, -2, rings(400)),
      mouse(c, "E5", 27 * f, -2, rings(400)),
      bell(c, "C7", 27 * f, 0, rings(1000)),
      ["ting-1", 27 * f, -7, rings(1100)],
      ["thud-1", 27 * f, -3],
    ],

    // Up and down, with its hands behind its back.
    thinking: (c, i) => [
      mouse(c, ["C4", "D#4", "D4"][i], 0, 0, { long: 120, end: 80 }),
      mouse(c, ["G4", "F#4", "A4"][i], [3 * f, 118, 131][i], -2, {
        long: 120,
        end: 80,
      }),
    ],
    answer: (c) => [
      mouse(c, "G4", 0, -2, { long: 90, end: 50 }),
      bird(c, "E5", 2 * f, 0, { long: 130, end: 40 }),
      bird(c, "G5", 5 * f, 0, { long: 210, end: 80 }),
    ],
    "answer-done": (c) => [
      mouse(c, "D5", 0, -1, { long: 100, end: 60 }),
      mouse(c, "C5", 3 * f, 0, rings(300)),
      mouse(c, "C4", 3 * f, -2, rings(300)),
    ],
    stop: (c) => [
      ["thud-2", 0, 0, { rate: 1.05, long: 150 }],
      mouse(c, "G3", 0, -2, { long: 100, end: 60 }),
    ],
    suggestion: () => [["tink-1", 0, 0, { rate: 0.84, long: 120, end: 90 }]],
    accept: (c) => [
      ["pop-1", 0, -1, { rate: 1.4, long: 90, end: 60 }],
      mouse(c, "G5", 2 * f, 0, { long: 160, end: 120 }),
    ],

    "mic-on": (c) => [
      ["pop-3", 0, -1, { rate: 1.3, long: 90, end: 50 }],
      bird(c, "C6", 2 * f, 0, { long: 160, end: 60 }),
    ],
    "mic-off": (c) => [
      bird(c, "C6", 0, -1, { long: 80, end: 30 }),
      ["block-1", 2 * f, 0, { rate: 0.8, long: 120 }],
    ],
    ring: (c) =>
      [0, 24 * f].flatMap((from, n) => [
        ...Array.from({ length: 8 }, (_, k) =>
          bird(c, k % 2 ? "E6" : "G5", from + k * 2 * f, k % 2 ? -2 : -1, {
            long: 80,
            end: 24,
          }),
        ),
        bird(c, "C6", from + 16 * f, 0, { long: n ? 300 : 220, end: 100 }),
        ...[0, 4, 8, 12, 16].map((at) =>
          mouse(c, at % 8 ? "G4" : "C4", from + at * f, -5),
        ),
      ]),
    "call-start": (c) => [
      ...walk(mouse, c, ["C4", "G4", "C5"], 3 * f, { up: 0.5 }),
      bird(c, "E5", 9 * f, 0, { long: 200, end: 60 }),
      bird(c, "G5", 14 * f, 0, { long: 300, end: 120 }),
    ],
    "call-end": (c) => [
      bird(c, "G5", 0, -1, { long: 130, end: 40 }),
      mouse(c, "E5", 4 * f, 0),
      mouse(c, "C5", 7 * f, 0),
      mouse(c, "C4", 10 * f, 0, rings(300)),
      ["thud-2", 10 * f, -5],
    ],
    join: (c) => [
      ["block-3", 0, -3, { rate: 0.86, long: 80 }],
      ["block-1", 3 * f, -1, { rate: 0.94, long: 80 }],
      mouse(c, "G4", 6 * f, -1, { long: 120 }),
      mouse(c, "D5", 8 * f, 0, rings(260)),
    ],
    leave: (c) => [
      mouse(c, "D5", 0, -1, { long: 120 }),
      mouse(c, "G4", 2 * f, 0, { long: 170 }),
      ["block-1", 5 * f, -3, { rate: 0.94, long: 80 }],
      ["block-3", 8 * f, -7, { rate: 0.86, long: 80 }],
    ],

    // A treasure.
    paid: (c) => [
      ["coin-1", 0, 0, { rate: 1.05, long: 420, end: 300 }],
      ["coin-2", 3 * f, -2, { rate: 1.15, long: 420, end: 300 }],
      ...walk(bell, c, ["G5", "C6", "E6", "G6"], 1.5 * f, {
        from: 5 * f,
        ...rings(500),
      }),
      mouse(c, "C4", 11 * f, -2, rings(400)),
    ],
    declined: (c) => [
      bear(c, "E3", 0, 0, { long: 150 }),
      bear(c, "D#3", 5 * f, 0, { long: 150 }),
      bear(c, "D3", 10 * f, 0, { long: 380, end: 200, bend: [1.02, 0.95] }),
    ],
    coupon: (c) => [
      ["page-3", 0, -4, { rate: 1.3, long: 170, end: 60 }],
      ["pop-1", 5 * f, -2, { rate: 1.3, long: 90 }],
      ...walk(bell, c, ["D6", "F#6", "A6", "D7"], 1.4 * f, {
        from: 6 * f,
        up: 0.3,
        ...rings(600),
      }),
    ],

    swap: (c, i) => [
      mouse(c, "G4", 0, -1, { long: 80, end: 50, pan: -0.12 }),
      mouse(c, "C5", [70, 64, 77][i], 0, {
        other: i === 1,
        long: 100,
        end: 70,
        pan: 0.12,
      }),
    ],
    snap: (c) => [
      ["block-4", 0, 0, { rate: 1.36, long: 70, end: 45 }],
      mouse(c, "C6", 0, -6, { long: 80, end: 50 }),
    ],
    refuse: (c) => [
      bear(c, "A2", 0, 0, { long: 90, end: 40 }),
      bear(c, "A2", 3 * f, 0, { long: 130, end: 50 }),
      ["toe-2", 0, -6, { rate: 0.7 }],
    ],
    group: (c) => [
      ...["E5", "C5", "G4"].map((high, k) =>
        mouse(c, high, k * 2 * f, -1, { long: 100, end: 60 }),
      ),
      ["thud-1", 6 * f, 0, { rate: 1.2, long: 140 }],
      mouse(c, "C4", 6 * f, -3),
    ],
    ungroup: (c) => [
      ["pop-2", 0, 0, { rate: 1.2, long: 100 }],
      mouse(c, "C5", 2 * f, -2, { pan: -0.15 }),
      mouse(c, "G5", 3.6 * f, -2, { pan: 0.15 }),
      mouse(c, "E5", 5 * f, -1, { pan: 0 }),
    ],
    "zoom-in": (c) => [
      slide(c, "D5", "D6", 280),
      bell(c, "D6", 296, -4, rings(280)),
    ],
    "zoom-out": (c) => [
      slide(c, "D6", "D5", 280),
      mouse(c, "D4", 296, -3, { long: 170 }),
    ],
    archive: () => [
      ["page-2", 0, -3, { rate: 0.94, long: 260, end: 90 }],
      ["thud-3", 270, 0, { rate: 0.94, long: 190 }],
      ["block-2", 270, -9, { rate: 0.7 }],
    ],

    command: (c) => [
      ["block-1", 0, 0, { rate: 1.1, long: 80 }],
      bell(c, "D6", 0, -2, rings(280)),
    ],
    // Behind the curtain? Under the bed? There.
    found: (c) => [
      mouse(c, "G4", 0, -2, { long: 90, end: 50 }),
      mouse(c, "A4", 3 * f, -2, { long: 90, end: 50 }),
      bell(c, "D6", 7 * f, 0, rings(420)),
      bell(c, "F#6", 8 * f, 0, rings(420)),
    ],
    "not-found": (c) => [
      mouse(c, "G4", 0, -1, { long: 90, end: 50 }),
      mouse(c, "A4", 3 * f, -1, { long: 90, end: 50 }),
      bear(c, "D#3", 8 * f, 0, { long: 220, end: 100, bend: [1.02, 0.96] }),
    ],
    filter: (c) => [
      ...walk(mouse, c, ["G5", "E5", "D5", "C5"], 1.5 * f, {
        up: 0.5,
        long: 80,
        end: 50,
      }),
      ["toe-2", 6 * f, -2],
    ],
    sort: () =>
      ["block-3", "block-1", "toe-1", "toe-3"].map((id, k) => [
        id,
        k * 72,
        k === 3 ? 0 : -1,
        {
          rate: [0.7, 0.9, 1.12, 1.4][k],
          long: 80,
          end: 55,
          pan: -0.09 + k * 0.06,
        },
      ]),

    upload: (c) => [
      slide(c, "G5", "G6", 300, 0, -1),
      ["pop-1", 316, 0, { rate: 1.4, long: 90 }],
    ],
    download: (c) => [
      slide(c, "G6", "G5", 260, 0, -2),
      ["thud-1", 276, 0, { rate: 1.1, long: 170 }],
      mouse(c, "G3", 278, -3),
    ],
    share: (c) => [
      mouse(c, "D5", 0, 0, { long: 120, pan: 0 }),
      bird(c, "A5", 2 * f, -1, { long: 110, end: 40, pan: -0.15 }),
      bell(c, "D6", 4 * f, 0, { ...rings(380), pan: 0.15 }),
    ],

    digit: (c, i) => [
      [toe(i), 0, -2, { rate: 1.2, long: 60 }],
      mouse(c, "E5", 0, 0, { other: i === 1, long: [90, 82, 100][i], end: 60 }),
    ],
    verified: (c) => [
      ["tink-2", 0, -8],
      mouse(c, "D4", 0, -1),
      ...walk(bell, c, ["D6", "A6"], 3 * f, { from: 3 * f, ...rings(420) }),
      bell(c, "D7", 10 * f, 0, rings(800)),
      mouse(c, "A4", 10 * f, -2, rings(400)),
    ],
    "not-verified": (c) => [
      ["block-3", 0, -2, { rate: 0.7, long: 90 }],
      bear(c, "F3", 0, 0, { long: 110, end: 50 }),
      bear(c, "C#3", 4 * f, 0, { long: 230, end: 110 }),
    ],

    // A music box that's wound up first.
    play: (c) => [
      ["wind-1", 0, -4, { rate: 1.3, long: 130, end: 30 }],
      bell(c, "G5", 4 * f, 0, rings(260)),
      bell(c, "E6", 7 * f, -1, rings(380)),
    ],
    pause: (c) => [
      bell(c, "E6", 0, -2, { long: 60, end: 30 }),
      ["block-2", 26, 0, { rate: 0.8, long: 110 }],
    ],
    record: (c) => [
      ["toe-1", 0, -4],
      bird(c, "A5", 2 * f, 0, { long: 230, end: 90 }),
    ],
    "record-stop": (c) => [
      bird(c, "A5", 0, -1, { long: 70, end: 26 }),
      ["block-1", 2.4 * f, -1, { rate: 0.86, long: 80 }],
      ["block-3", 5 * f, 0, { rate: 0.74, long: 120 }],
    ],
    shutter: () => [
      ["pop-3", 0, 0, { rate: 1.5, long: 70, end: 40 }],
      ["wind-2", 64, -4, { rate: 1.3, long: 130, end: 40 }],
    ],
    // Three o'clock.
    "time-up": (c) =>
      [0, 1, 2].flatMap((k) => [
        bird(c, "G5", k * 15 * f, 0, { long: 170, end: 50 }),
        bird(c, "E5", (k * 15 + 6) * f, 0, { long: 230, end: 90 }),
        bear(c, "C3", k * 15 * f, -7, { long: 120 }),
        ["toe-1", k * 15 * f, -7],
      ]),

    mention: (c) => [
      bird(c, "D6", 0, 0, { long: 90, end: 30 }),
      bird(c, "D6", 3 * f, 0, { long: 90, end: 30 }),
      bird(c, "F#6", 6 * f, 0, { long: 280, end: 120 }),
      mouse(c, "D4", 6 * f, -4, rings(300)),
    ],
    reaction: (c) => [
      ["bubble-2", 0, 0, { rate: 1.3, long: 110, end: 70 }],
      bell(c, "A6", 40, -3, rings(260)),
    ],
    goal: (c) => [
      ...["G4", "C5", "E5"].map((high, k) =>
        bird(c, high, k * 3 * f, -1, { long: 110, end: 36 }),
      ),
      bird(c, "G5", 9 * f, 0, { long: 210, end: 60 }),
      bird(c, "E5", 15 * f, 0, { long: 100, end: 36 }),
      bird(c, "G5", 18 * f, 0, { long: 380, end: 180 }),
      ...["C3", "G2", "C3"].map((high, k) =>
        bear(c, high, [0, 9, 18][k] * f, -3, { long: k === 2 ? 300 : 140 }),
      ),
      bell(c, "C7", 18 * f, -2, rings(1000)),
      ["ting-2", 18 * f, -9, rings(1000)],
      ["thud-1", 18 * f, -4],
    ],
    "level-up": (c) => [
      ...walk(mouse, c, ["C4", "D4", "E4", "G4"], 2 * f, {
        long: 110,
        end: 60,
      }),
      ...walk(bell, c, ["C6", "D6", "E6", "G6"], 2 * f, {
        from: 8 * f,
        ...rings(360),
      }),
      slide(c, "G5", "C7", 300, 17 * f, -4),
      bell(c, "C7", 25 * f, 0, rings(900)),
      ["ting-1", 25 * f, -8, rings(1000)],
    ],
  },
};
