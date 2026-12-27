// A carpenter's bench. Everything is work: a tap before a blow, a nail that
// sounds higher the further it's in, a ratchet that only turns one way. When
// something is done, a hammer comes down on the anvil and bounces, or someone
// hits the steel drum by the door. What went wrong
// is what every workshop knows: a bent nail, or steel on a stone floor.
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const thock = pick("thock", 5);
const mallet = pick("mallet", 5);
const nail = pick("nail", 4);
const plank = pick("plank", 4);
const click = pick("click", 5);
const tape = pick("tape", 5);
const latch = pick("latch", 3);
const steel = pick("steel", 4);
const saw = pick("saw", 5);
const file = pick("file", 3);

const drum = (c, high, at = 0, level = 0, more = {}) =>
  c.note("drum", high, at, level, { ...rings(800), ...more });
const anvil = (c, high, at = 0, level = 0, more = {}) =>
  c.note("anvil", high, at, level, { ...rings(700), ...more });
/** The hammer comes down on the anvil, and then it bounces, closer and closer. */
const bounces = (c, high, at, level, count = 3, more = {}) => {
  let gap = 150;
  let now = at;
  return Array.from({ length: count + 1 }, (_, k) => {
    const hit = anvil(c, high, now, level - k * 4.5, {
      ...(k === count ? rings(600) : rings(260)),
      ...more,
    });
    now += gap;
    gap *= 0.84;
    return hit;
  });
};
/** A nail that goes in: each blow a little higher than the last. */
const driven = (ats, level = 0, { from = 0.86, up = 1.1, ...more } = {}) =>
  ats.map((at, k) => [
    nail(k),
    at,
    level + (k === ats.length - 1 ? 1 : -1),
    { rate: from * up ** k, long: 170, end: 110, ...more },
  ]);

export const workshop = {
  id: "workshop",
  name: "Workshop",
  about:
    "A hammer on an anvil, ratchets, a saw and a steel drum. Solid and quick.",
  suits: "tools, repairs, building and delivery",
  kind: "recorded",
  recorded: true,
  edge: -11,
  sounds: {
    hover: (_, i) => [
      [file(i), 0, 0, { rate: [1.5, 1.6, 1.42][i], long: 48, end: 32 }],
    ],
    click: (_, i) => [
      [thock(i), 0, 0, { rate: [1, 1.03, 1.06][i], long: 110, end: 70 }],
    ],
    press: (_, i) => [
      [plank(i), 0, 0, { rate: [0.9, 0.86, 0.94][i], long: 100, end: 60 }],
    ],
    release: (_, i) => [
      [latch(i, 2), 0, 0, { rate: [1.5, 1.58, 1.42][i], long: 50, end: 32 }],
    ],
    // First a tap, to know where. Then the blow.
    "double-click": (_, i) => [
      [thock(i), 0, -6, { rate: 1.24, long: 60, end: 40 }],
      [thock(i, 1), [112, 105, 120][i], 0, { rate: 0.98, long: 120, end: 80 }],
    ],
    "long-press": () => [
      ["ratchet-1", 0, -3, { rate: 0.9, long: 370, end: 30 }],
      ["latch-1", 400, 0, { rate: 0.94 }],
    ],

    "toggle-on": (_, i) => [
      [latch(i), 0, 0, { rate: [1.1, 1.16, 1.05][i], long: 130, end: 80 }],
      [
        steel(i),
        30,
        -9,
        { rate: [1.3, 1.24, 1.1][i], long: 110, end: 80, dark: 5 },
      ],
    ],
    "toggle-off": (_, i) => [
      [latch(i, 1), 0, 0, { rate: [0.84, 0.8, 0.88][i], long: 90, end: 40 }],
      [plank(i), 48, -2, { rate: 0.94, long: 110, end: 70 }],
    ],
    // A pencil line, and a tap on it.
    check: (_, i) => [
      [file(i), 0, 0, { rate: 1.4, long: 70, end: 30 }],
      [nail(i), [76, 71, 82][i], 0, { rate: 1.3, long: 110, end: 80 }],
    ],
    uncheck: (_, i) => [
      [file(i), 0, 0, { rate: [0.94, 0.9, 1][i], long: 130, end: 60 }],
    ],
    select: (_, i) => [
      [steel(i), 0, 0, { rate: [1.16, 1.22, 1.1][i], long: 90, end: 60 }],
      [thock(i), 0, -6, { long: 60 }],
    ],
    slide: (_, i) => [[click(i), 0, 0, { rate: [1, 1.05, 0.95][i], long: 45 }]],
    "step-up": (_, i) => [
      [nail(i), 0, 0, { rate: [1.5, 1.56, 1.44][i], long: 60, end: 40 }],
      [click(i), 0, -3, { rate: 1.2 }],
    ],
    "step-down": (_, i) => [
      [mallet(i), 0, 0, { rate: [0.96, 1, 0.92][i], long: 80, end: 50 }],
    ],

    key: (_, i) => [
      [
        thock(i * 2, 1),
        0,
        0,
        { rate: [1.22, 1.28, 1.16][i], long: 80, end: 55 },
      ],
    ],
    backspace: (_, i) => [
      [plank(i * 2), 0, 0, { rate: [1.24, 1.3, 1.18][i], long: 60, end: 35 }],
      [file(i), 34, -7, { rate: 1.2, long: 60, end: 40 }],
    ],
    enter: (_, i) => [
      [mallet(i), 0, 0, { rate: [0.84, 0.88, 0.8][i], long: 230, end: 160 }],
      [thock(i), 0, -3, { rate: 0.8 }],
    ],

    tab: (_, i) => [
      [tape(i, 1), 0, -1, { rate: 1.06, long: 60, end: 30 }],
      [tape(i, 2), [68, 63, 74][i], 0, { rate: 0.94, long: 90, end: 60 }],
    ],
    next: (_, i) => [
      [
        saw(i),
        0,
        0,
        { rate: [1.1, 1.15, 1.05][i], long: 160, end: 60, pan: [-0.05, 0.08] },
      ],
      [thock(i), 172, -4, { rate: 1.1, long: 90 }],
    ],
    back: (_, i) => [
      [
        saw(i, 2),
        0,
        0,
        { rate: [0.86, 0.9, 0.82][i], long: 200, end: 80, pan: [0.08, -0.05] },
      ],
      [plank(i), 206, -5, { rate: 1, long: 90, end: 60 }],
    ],
    refresh: () => [
      ["ratchet-2", 0, -1, { rate: 0.95, long: 420, end: 40 }],
      ["ratchet-3", 440, -1, { rate: 1.02, long: 420, end: 40 }],
      ["mallet-3", 900, 0, { rate: 1 }],
    ],

    // The toolbox.
    open: (_, i) => [
      ["latch-1", 0, -5, { rate: [1.2, 1.26, 1.14][i], long: 60 }],
      [
        ["case-1", "case-2", "case-1"][i],
        50,
        0,
        { rate: [0.96, 1.02, 0.9][i], long: 280, end: 190 },
      ],
      [steel(i), 150, -8, { rate: 0.9, long: 200, end: 140 }],
    ],
    close: (_, i) => [
      ["case-3", 0, 0, { rate: [0.94, 0.9, 0.98][i], long: 230, end: 140 }],
      [["chest-3", "chest-2", "chest-3"][i], 6, -4, { rate: 0.96 }],
    ],
    // A tape that's pulled out, a click for every stop, and runs back in.
    expand: (_, i) =>
      [0, 70, 132, 186].map((at, k) => [
        tape(k + i),
        at * [1, 0.93, 1.08][i],
        -2 + k * 0.6,
        { rate: 0.9 * 1.09 ** k, long: 80, end: 45 },
      ]),
    collapse: (_, i) => [
      [
        "ratchet-2",
        0,
        0,
        { bend: [1.5, 1], long: [190, 175, 205][i], end: 30 },
      ],
      [tape(i, 4), [200, 184, 216][i], 0, { rate: 0.86 }],
    ],
    dialog: (c) => [
      ["plank-2", 0, -4, { rate: 0.86 }],
      drum(c, "G4", 10, -1, rings(1100)),
      drum(c, "D5", 14, -3, rings(1100)),
    ],

    lift: (_, i) => [
      [steel(i, 1), 0, 0, { rate: [1.3, 1.36, 1.24][i], long: 150, end: 110 }],
      [file(i), 0, -8, { rate: 1.4, long: 70 }],
    ],
    drop: (_, i) => [
      [plank(i, 1), 0, 0, { rate: [0.8, 0.84, 0.76][i], long: 200, end: 130 }],
      [steel(i), 44, -10, { rate: 0.95, long: 130, end: 90 }],
    ],
    // One more nail.
    add: () => [
      ["thock-2", 0, -5, { rate: 1.3, long: 60 }],
      ...driven([150, 300], 0, { from: 1, up: 1.14 }),
      ["mallet-2", 300, -3, { rate: 1.1, long: 140 }],
    ],
    delete: () => [
      ["saw-run-1", 0, 0, { rate: 1.06, long: 470, end: 50 }],
      ["plank-4", 530, 0, { rate: 0.78, long: 260 }],
      ["plank-1", 622, -8, { rate: 0.9, long: 200, end: 150 }],
    ],
    copy: (_, i) => [
      [mallet(i), 0, -1, { long: 120, end: 60 }],
      [
        mallet(i, 1),
        [122, 115, 130][i],
        -2,
        { rate: 1.05, long: 170, end: 120 },
      ],
    ],
    undo: (_, i) => [
      [
        "ratchet-3",
        0,
        -1,
        { back: true, rate: 1.25, long: 190, end: 30, hit: 0 },
      ],
      [latch(i), 204, 0, { rate: 0.92, long: 130, end: 80 }],
    ],
    like: (c, i) => [
      [thock(i), 0, -5, { long: 70 }],
      drum(c, "C6", [4, 2, 7][i], 0, rings(420)),
      drum(c, "G6", [80, 74, 88][i], -4, rings(330)),
    ],

    // Tap, blow, and it's in.
    success: (c) => [
      ...driven([0, 130], -2, { from: 0.94, up: 1.14 }),
      ["mallet-3", 268, -1, { rate: 0.95 }],
      ...bounces(c, "G5", 268, 0, 3),
      drum(c, "C6", 270, -5, rings(900)),
    ],
    // The nail bends, and it falls.
    error: () => [
      ["nail-2", 0, -1, { rate: 0.9, long: 90, end: 40 }],
      ["steel-1", 120, 0, { rate: 0.62, long: 250, end: 130 }],
      ["steel-3", 272, -3, { rate: 0.7, long: 200, end: 130 }],
      ["steel-4", 366, -6, { rate: 0.76, long: 190, end: 130 }],
      ["plank-3", 120, -3, { rate: 0.7 }],
    ],
    warning: (c) =>
      [0, 170, 340].flatMap((at, k) => [
        anvil(
          c,
          "G5",
          at,
          k === 2 ? 0 : -1,
          k === 2 ? rings(500) : { long: 150, end: 80 },
        ),
        anvil(c, "C#6", at, -3, k === 2 ? rings(500) : { long: 150, end: 80 }),
      ]),
    info: (c) => [
      drum(c, "G5", 0, 0, rings(1100)),
      ["thock-1", 0, -6, { rate: 1.1, long: 80 }],
    ],

    progress: () => [
      ["click-1", 0, 0],
      ["click-3", 58, -1, { rate: 1.03 }],
      ["click-4", 116, -1, { rate: 1.06 }],
    ],
    complete: (c) => [
      ...driven([0, 150, 290], -2, { from: 0.86, up: 1.13 }),
      ["ratchet-1", 420, -6, { rate: 1.1, long: 170, end: 20 }],
      ["mallet-4", 620, 0, { rate: 0.94 }],
      ...bounces(c, "G5", 620, 0, 4),
      drum(c, "C5", 620, -3, rings(1200)),
    ],

    // Lunch.
    notify: (c) => [
      anvil(c, "C6", 0, -4, { long: 160, end: 90 }),
      anvil(c, "C6", 130, -4, { long: 160, end: 90 }),
      anvil(c, "F5", 260, 0, rings(1100)),
      ["mallet-3", 260, -3],
    ],
    send: () => [
      ["saw-3", 0, -2, { bend: [0.9, 1.5], long: 160, end: 50 }],
      ["case-3", 170, 0, { rate: 1.16, long: 180, end: 120, pan: 0.08 }],
    ],
    receive: (c) => [
      ["chest-3", 0, 0, { rate: 1.05 }],
      ["steel-2", 96, -7, { rate: 1.1, long: 160, end: 110 }],
      drum(c, "E5", 100, -3, rings(420)),
    ],

    lock: () => [
      ["ratchet-1", 0, -3, { rate: 0.86, long: 330, end: 20 }],
      ["latch-3", 350, 0, { rate: 0.8 }],
      ["chest-1", 352, -4],
    ],
    unlock: (c) => [
      ["latch-2", 0, 0, { rate: 1.05 }],
      ["ratchet-2", 90, -6, { rate: 1.2, long: 240, end: 60 }],
      drum(c, "G5", 340, 0, rings(900)),
      drum(c, "D6", 344, -3, rings(900)),
    ],
    // Everyone who has a hammer.
    celebrate: (c) => [
      ...[0, 90, 180, 360, 450, 540].map((at, k) => [
        k % 3 ? thock(k) : mallet(k),
        at,
        k % 3 ? -3 : 0,
        { rate: 0.94 + 0.04 * (k % 3), pan: [0, -0.08, 0.08][k % 3] },
      ]),
      ["saw-1", 180, -5, { rate: 1.1 }],
      ["saw-2", 540, -5, { rate: 1.1 }],
      ...[720, 780, 840, 900].map((at, k) => [
        plank(k),
        at,
        -4 + k,
        { rate: 0.9 + 0.07 * k },
      ]),
      ["mallet-1", 980, 0, { rate: 0.8 }],
      ...bounces(c, "G5", 980, 0, 4),
      drum(c, "C5", 980, -3, rings(1100)),
      drum(c, "G5", 980, -5, rings(1100)),
    ],

    // Someone measures, and measures again.
    thinking: (_, i) => [
      [
        file(i),
        0,
        0,
        { rate: [0.92, 0.86, 0.98][i], long: 130, end: 60, dark: 4 },
      ],
      [tape(i), [150, 140, 162][i], -6, { rate: 0.95, long: 60 }],
    ],
    answer: () => [
      ["thock-3", 0, -3, { rate: 1.14, long: 80 }],
      ["mallet-2", 104, 0, { rate: 1.06, long: 260, end: 190 }],
    ],
    "answer-done": (c) => [
      ["mallet-2", 0, -2, { rate: 1.06, long: 110, end: 60 }],
      ["thock-4", 112, -1, { rate: 0.9 }],
      drum(c, "C5", 114, -2, rings(520)),
    ],
    stop: () => [
      ["chest-2", 0, 0, { rate: 0.94 }],
      ["plank-3", 0, -4, { rate: 0.8, long: 120 }],
    ],
    suggestion: () => [["steel-3", 0, 0, { rate: 1.5, long: 110, end: 85 }]],
    accept: () => [
      ["thock-5", 0, -2, { rate: 1.06, long: 80 }],
      ["nail-3", 88, 0, { rate: 1.16, long: 150, end: 100 }],
    ],

    "mic-on": (c) => [
      ["latch-3", 0, 0, { rate: 1.2, long: 90, end: 50 }],
      drum(c, "E6", 60, -3, rings(280)),
    ],
    "mic-off": () => [
      ["latch-3", 0, 0, { rate: 0.9, long: 100, end: 50 }],
      ["thock-1", 92, -2, { rate: 0.8, long: 130 }],
    ],
    ring: (c) => [
      ...[0, 110, 220, 330, 440, 550].map((at, k) =>
        drum(c, k % 2 ? "G5" : "C6", at, k % 2 ? -2 : 0, {
          long: 170,
          end: 90,
        }),
      ),
      ...[900, 1010, 1120, 1230, 1340, 1450].map((at, k) =>
        drum(
          c,
          k % 2 ? "G5" : "C6",
          at,
          k % 2 ? -2 : 0,
          k === 5 ? rings(620) : { long: 170, end: 90 },
        ),
      ),
      ...[0, 440, 900, 1340].map((at, k) => [plank(k), at, -7]),
    ],
    "call-start": (c) => [
      ["thock-1", 0, -1],
      ["thock-2", 150, -1, { rate: 1.04 }],
      ["mallet-3", 330, 0, { rate: 0.96 }],
      anvil(c, "G5", 330, -1, rings(500)),
      anvil(c, "D6", 520, 0, rings(900)),
      ["mallet-1", 520, -4],
    ],
    "call-end": (c) => [
      drum(c, "G5", 0, -1, { long: 180, end: 90 }),
      drum(c, "C5", 160, -1, { long: 300, end: 180 }),
      ["case-3", 380, 0, { rate: 0.86 }],
    ],
    join: () => [
      ["mallet-1", 0, -1, { rate: 0.94, long: 110, end: 60 }],
      ["mallet-2", 140, 0, { rate: 0.98, long: 220, end: 150 }],
    ],
    leave: () => [
      ["steel-2", 0, -6, { rate: 1, long: 130, end: 80 }],
      ["plank-3", 40, -1, { rate: 0.96, long: 130, end: 80 }],
      ["chest-3", 190, -2, { rate: 0.86 }],
    ],

    paid: (c) => [
      ["chest-2", 0, -2, { rate: 1.1 }],
      ["steel-1", 110, -5, { rate: 1.3, long: 180, end: 120 }],
      ["steel-3", 176, -6, { rate: 1.44, long: 180, end: 120 }],
      anvil(c, "G6", 260, -2, rings(900)),
      drum(c, "C6", 262, 0, rings(1100)),
      drum(c, "G5", 262, -3, rings(1100)),
    ],
    declined: () => [
      ["ratchet-3", 0, -3, { rate: 0.8, long: 190, end: 30 }],
      ["latch-2", 206, 0, { rate: 0.7 }],
      ["latch-2", 340, 0, { rate: 0.66 }],
      ["chest-1", 342, -3, { rate: 0.86 }],
    ],
    coupon: (c) => [
      ["saw-1", 0, -2, { rate: 1.3, long: 120, end: 30 }],
      ["saw-2", 126, -2, { rate: 1.36, long: 110, end: 30 }],
      ["plank-2", 250, -3, { rate: 1.2, long: 120 }],
      drum(c, "E6", 262, 0, rings(800)),
      drum(c, "G6", 340, -2, rings(700)),
    ],

    swap: (_, i) => [
      [plank(i), 0, -1, { rate: 1.3, long: 60, end: 35, pan: -0.08 }],
      [
        thock(i),
        [58, 53, 64][i],
        0,
        { rate: 0.96, long: 90, end: 60, pan: 0.08 },
      ],
    ],
    snap: () => [
      ["tape-5", 0, 0, { rate: 1, long: 100 }],
      ["thock-3", 0, -5, { rate: 1.16, long: 70 }],
    ],
    refuse: () => [
      ["mallet-5", 0, 0, { rate: 0.76, long: 90, end: 50 }],
      ["mallet-5", 110, -1, { rate: 0.72, long: 130, end: 90 }],
      ["thock-2", 0, -5, { rate: 0.74 }],
    ],
    group: () => [
      ["plank-1", 0, -2, { rate: 1.16, long: 80, end: 40 }],
      ["plank-2", 80, -2, { rate: 1.08, long: 80, end: 40 }],
      ["plank-4", 156, -2, { rate: 1, long: 80, end: 40 }],
      ["latch-1", 244, 0, { rate: 0.94 }],
    ],
    ungroup: () => [
      ["latch-2", 0, 0, { rate: 1.16, long: 90, end: 50 }],
      ["plank-3", 104, -2, { rate: 1.1, long: 90, end: 50, pan: -0.08 }],
      ["plank-1", 176, -2, { rate: 1.2, long: 90, end: 50, pan: 0.08 }],
      ["steel-4", 262, -7, { rate: 1.2 }],
    ],
    "zoom-in": () => [
      ["ratchet-1", 0, 0, { bend: [0.86, 1.35], long: 300, end: 40 }],
      ["click-2", 304, -2, { rate: 1.2 }],
    ],
    "zoom-out": () => [
      ["click-2", 0, -3],
      ["ratchet-2", 24, 0, { bend: [1.3, 0.8], long: 300, end: 60 }],
    ],
    archive: () => [
      ["chest-1", 0, 0, { rate: 1.05, long: 260, end: 100 }],
      ["case-3", 268, -1, { rate: 0.8 }],
    ],

    command: () => [
      ["mallet-3", 0, 0, { rate: 1.14, long: 170, end: 120 }],
      ["tape-2", 0, -4, { rate: 0.9, long: 70 }],
    ],
    found: (c) => [
      ["steel-1", 0, -4, { rate: 1.1, long: 110, end: 60 }],
      ["steel-3", 96, -4, { rate: 1.2, long: 110, end: 60 }],
      drum(c, "G5", 200, 0, rings(480)),
      ["thock-1", 200, -5, { rate: 1.1 }],
    ],
    "not-found": () => [
      ["steel-1", 0, -2, { rate: 0.9, long: 110, end: 60 }],
      ["steel-4", 110, -3, { rate: 0.84, long: 110, end: 60 }],
      ["chest-3", 260, 0, { rate: 0.84 }],
    ],
    filter: () => [
      ["file-1", 0, -2, { rate: 1.1 }],
      ["file-2", 124, -1, { rate: 1.16 }],
      ["file-3", 244, 0, { rate: 1.22, long: 120, end: 60 }],
      ["thock-4", 356, -3, { rate: 1.2, long: 70 }],
    ],
    sort: () =>
      ["steel-2", "nail-1", "mallet-4", "plank-2"].map((id, k) => [
        id,
        k * 74,
        k === 3 ? 0 : -1,
        {
          rate: [1.3, 1.1, 1, 0.9][k],
          long: k === 3 ? 170 : 70,
          end: k === 3 ? 110 : 35,
          pan: -0.09 + k * 0.06,
        },
      ]),

    upload: () =>
      driven([0, 104, 200, 290], 0, {
        from: 0.8,
        up: 1.17,
        long: 120,
        end: 70,
      }),
    download: () => [
      ["ratchet-2", 0, 0, { bend: [1.35, 0.9], long: 270, end: 40 }],
      ["chest-1", 286, 0, { rate: 0.9 }],
    ],
    share: (c) => [
      ["thock-2", 0, -2, { rate: 1.1, long: 80 }],
      drum(c, "D5", 96, 0, { ...rings(330), pan: -0.12 }),
      drum(c, "A5", 156, 0, { ...rings(360), pan: 0.12 }),
    ],

    digit: (_, i) => [
      [click(i, 2), 0, -2, { rate: 0.86 }],
      [latch(i), 12, 0, { rate: [1.36, 1.42, 1.3][i], long: 70, end: 45 }],
    ],
    verified: (c) => [
      ["ratchet-1", 0, -4, { rate: 1.2, long: 230, end: 20 }],
      ["mallet-1", 250, -1, { rate: 0.96 }],
      ...["C6", "C6"].map((high, k) =>
        drum(
          c,
          high,
          400 + k * 130,
          -1 + k,
          k ? rings(900) : { long: 130, end: 60 },
        ),
      ),
      drum(c, "G5", 534, -3, rings(1000)),
    ],
    "not-verified": (c) => [
      ["mallet-5", 0, 0, { rate: 0.86, long: 130, end: 70 }],
      anvil(c, "C#6", 150, -2, { long: 130, end: 70 }),
      ["plank-4", 150, 0, { rate: 0.74 }],
    ],

    play: () => [
      ["latch-2", 0, -1, { rate: 1.16, long: 100, end: 50 }],
      ["saw-4", 100, -6, { rate: 1.1, long: 150, end: 60 }],
      ["saw-5", 260, -9, { rate: 1.1, long: 150, end: 80 }],
    ],
    pause: () => [
      ["chest-3", 0, 0, { rate: 1.16, long: 150 }],
      ["click-1", 0, -6],
    ],
    record: (c) => [
      ["click-5", 0, -3, { rate: 0.9 }],
      ["thock-1", 70, 0, { rate: 0.86 }],
      drum(c, "C5", 72, -3, rings(330)),
    ],
    "record-stop": () => [
      ["thock-1", 0, -2, { rate: 0.9, long: 100 }],
      ["latch-1", 100, 0, { rate: 1, long: 150, end: 90 }],
    ],
    shutter: () => [
      ["tape-1", 0, 0, { rate: 1.16, long: 60, end: 30 }],
      ["latch-3", 64, -1, { rate: 1.3, long: 100, end: 60 }],
    ],
    // The end of the day.
    "time-up": (c) =>
      [0, 260, 520, 780].flatMap((at, k) => [
        anvil(
          c,
          "Eb6",
          at,
          k % 2 ? -1 : 0,
          k === 3 ? rings(1200) : { long: 260, end: 110 },
        ),
        drum(c, "Eb5", at, -5, k === 3 ? rings(1100) : { long: 240, end: 110 }),
      ]),

    mention: (c) => [
      ["thock-4", 0, -2, { rate: 1.16, long: 80 }],
      ["thock-5", 112, -2, { rate: 1.16, long: 80 }],
      drum(c, "D6", 230, 0, rings(900)),
      drum(c, "A5", 234, -4, rings(900)),
    ],
    reaction: (c) => [
      ["nail-4", 0, 0, { rate: 1.44, long: 80, end: 55 }],
      drum(c, "A6", 14, -2, rings(230)),
    ],
    goal: (c) => [
      ...driven([0, 120, 232, 336], -2, {
        from: 0.8,
        up: 1.14,
        long: 130,
        end: 80,
      }),
      ["mallet-3", 520, 0, { rate: 0.86 }],
      anvil(c, "C6", 520, -3, rings(260)),
      ["mallet-1", 760, 0, { rate: 0.8 }],
      ...bounces(c, "F5", 760, 0, 4),
      drum(c, "C5", 760, -4, rings(1200)),
    ],
    "level-up": (c) => [
      ["ratchet-2", 0, -2, { bend: [0.8, 1.3], long: 470, end: 40 }],
      ...["C5", "E5", "G5", "C6"].map((high, k) =>
        drum(
          c,
          high,
          500 + k * 120,
          -1 + k * 0.3,
          k === 3 ? rings(1100) : rings(420),
        ),
      ),
      ["mallet-2", 860, -4, { rate: 0.9 }],
    ],
  },
};
