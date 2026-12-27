// A bench under a lamp. It tells you things the way a repeating watch tells the
// time in the dark: by how many strikes, and which of its two gongs. A ding is
// high, a dong is low, and both together are a quarter. The larger moments are
// the quarters of a tower clock, which are from 1793: some of them come home,
// and those are a yes, and the first one leaves you waiting for the rest.
// Everything else is a small steel part that clicks into place.
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const tick = pick("tick", 6);
const tock = pick("tock", 6);
const notch = pick("notch", 9);
const snap = pick("snap", 8);
const part = pick("part", 6);
const wind = pick("wind", 3);

const DING = "B5";
const DONG = "G5";
/** The quarters: the first is open, and the others end where they should. */
const FIRST = ["B5", "A5", "G5", "D5"];
const HALF = ["G5", "A5", "B5", "G5"];
const LAST = ["D5", "A5", "B5", "G5"];
/** The gong of a clock, tuned. Below C5 it's a hand chime, or it would growl. */
const strike = (c, high, at = 0, level = 0, more = {}) =>
  c.note(/[A-G]#?4/.test(high) ? "chime" : "gong", high, at, level, {
    ...rings(900),
    ...more,
  });
/** Four strikes, and the clock that goes on behind them. */
const quarter = (c, highs, from, step, level = 0, last = 1100) =>
  highs.flatMap((high, k) => [
    strike(c, high, from + k * step, level, rings(k === 3 ? last : step * 2.4)),
    [tock(k), from + k * step, level - 9, { long: 100, end: 60 }],
  ]);
/** The comb of a music box: two octaves up, and thin as a hair. */
const comb = (c, high, at = 0, level = 0, more = {}) =>
  c.note("comb", high, at, level, { ...rings(420), ...more });
const tune = (c, highs, ats, level = 0, more = {}) =>
  highs.map((high, k) =>
    comb(
      c,
      high,
      ats[k] ?? k * ats,
      level,
      k === highs.length - 1 ? { ...rings(800), ...more } : more,
    ),
  );
/** Notches of a ratchet. `up` is how much tighter each one is. */
const ratchet = (
  ats,
  first = 0,
  level = 0,
  { up = 1, rate = 1, ...more } = {},
) =>
  ats.map((at, k) => [
    notch(k + first),
    at,
    level,
    { rate: rate * up ** k, ...more },
  ]);

export const watchmaker = {
  id: "watchmaker",
  name: "Watchmaker",
  about:
    "Ticks, winding springs and a mantel clock that strikes. Small and precise.",
  suits: "calendars, timers, finance and craft",
  kind: "recorded",
  recorded: true,
  edge: -9,
  sounds: {
    hover: (_, i) => [
      [tick(i), 0, 0, { rate: [1.1, 1.17, 1.04][i], long: 50 }],
    ],
    click: (_, i) => [[snap(i), 0, 0, { long: 130, end: 60 }]],
    press: (_, i) => [
      [notch(i), 0, 0, { rate: [0.74, 0.78, 0.7][i], long: 90 }],
      [tock(i), 0, -5, { rate: 0.8, long: 90, end: 50 }],
    ],
    release: (_, i) => [
      [notch(i, 4), 0, 0, { rate: [1.3, 1.24, 1.36][i], long: 60, dark: 4 }],
    ],
    "double-click": (_, i) => [
      [snap(i, 2), 0, -1, { rate: 1.1, long: 70, end: 30 }],
      [snap(i, 2), [92, 87, 98][i], 0, { rate: 1.16, long: 110, end: 60 }],
    ],
    "long-press": (c) => [
      ...ratchet([0, 84, 160, 228, 290], 0, -3, { up: 1.05, rate: 0.9 }),
      strike(c, DING, 372, 0, rings(420)),
    ],

    "toggle-on": (_, i) => [
      [notch(i), 0, -3, { rate: 0.95 }],
      [snap(i, 3), [54, 50, 59][i], 0, { rate: 1.12, long: 130, end: 70 }],
    ],
    "toggle-off": (_, i) => [
      [snap(i, 5), 0, 0, { rate: 0.84, long: 90, end: 40 }],
      [part(i), [60, 55, 66][i], -5, { rate: 0.9, long: 110, end: 70 }],
    ],
    check: (c, i) => [
      [notch(i, 2), 0, -1, { rate: 1.1, long: 60 }],
      comb(c, "B6", [30, 27, 34][i], -1, rings(210)),
    ],
    uncheck: (_, i) => [
      [tick(i, 1), 0, -2, { rate: 0.8 }],
      [
        part(i, 3),
        [36, 32, 41][i],
        0,
        { rate: [0.82, 0.78, 0.87][i], long: 110, end: 70 },
      ],
    ],
    select: (c, i) => [
      [part(i), 0, 0, { rate: [1.1, 1.16, 1.04][i], long: 120, end: 80 }],
    ],
    slide: (_, i) => [
      [
        tock(i, 3),
        0,
        0,
        { rate: [1.45, 1.54, 1.36][i], long: 60, end: 40, dark: 4 },
      ],
    ],
    "step-up": (_, i) => [
      [notch(i, 1), 0, 0, { rate: [1.16, 1.22, 1.1][i], long: 45 }],
      [notch(i, 2), 34, -3, { rate: 1.26, long: 50 }],
    ],
    "step-down": (_, i) => [
      [notch(i, 1), 0, 0, { rate: [0.94, 0.98, 0.9][i], long: 45 }],
      [notch(i, 2), 38, -3, { rate: 0.84, long: 60 }],
    ],

    key: (_, i) => [
      [part(i * 2), 0, 0, { rate: [1.3, 1.38, 1.22][i], long: 70, end: 45 }],
    ],
    backspace: (_, i) => [
      [tock(i * 2, 1), 0, 0, { rate: [1.24, 1.3, 1.18][i], long: 60, end: 30 }],
      [tick(i), 46, -4, { rate: 0.85 }],
    ],
    enter: (_, i) => [
      [wind(i), 0, -4, { rate: 1.3, long: 120, end: 30 }],
      [snap(i, 6), 124, 0, { rate: 0.88, long: 180, end: 100 }],
    ],

    tab: (_, i) => [
      [
        tock(0),
        0,
        -1,
        { rate: [1.1, 1.15, 1.05][i], long: 100, end: 50, pan: -0.1 },
      ],
      [
        tock(1),
        [112, 106, 119][i],
        0,
        { rate: [1.1, 1.15, 1.05][i], long: 120, end: 60, pan: 0.1 },
      ],
    ],
    next: (_, i) =>
      ratchet(
        [0, 40, 76].map((at) => at * [1, 0.92, 1.1][i]),
        i * 2,
        0,
        { up: 1.08, long: 60 },
      ).concat([
        [snap(i), [118, 109, 128][i], -1, { rate: 1.2, long: 110, end: 60 }],
      ]),
    back: (_, i) => [
      [snap(i, 4), 0, -1, { rate: 1, long: 60, end: 20 }],
      ...ratchet(
        [46, 86, 122].map((at) => at * [1, 0.93, 1.08][i]),
        i * 2 + 1,
        0,
        { up: 0.92, rate: 1.05, long: 60 },
      ),
    ],
    // A whole turn of the crown.
    refresh: (c) => [
      ["wind-1", 0, -1, { long: 560, end: 40 }],
      ["wind-3", 420, -1, { rate: 1.06, long: 420, end: 60 }],
      strike(c, DING, 850, 0, rings(700)),
    ],

    // The lid of a pocket watch, on its spring.
    open: (c, i) => [
      [snap(i, 7), 0, 0, { rate: 1.16, long: 80, end: 40 }],
      ["spring-1", 20, -8, { rate: [1.3, 1.36, 1.24][i], long: 150, end: 100 }],
      strike(c, "D6", 70, -3, rings(330)),
    ],
    close: (_, i) => [
      ["spring-2", 0, -9, { rate: [1.4, 1.46, 1.34][i], long: 90, end: 30 }],
      [snap(i, 1), 84, 0, { rate: 0.8, long: 200, end: 110 }],
    ],
    expand: (_, i) =>
      ratchet(
        [0, 52, 98, 138, 172, 200].map((at) => at * [1, 0.93, 1.07][i]),
        i,
        0,
        { up: 1.07, rate: 0.86, long: 70 },
      ),
    collapse: (_, i) => [
      [
        "whirr-1",
        0,
        0,
        { bend: [1.35, 0.85], long: [230, 210, 250][i], end: 90 },
      ],
    ],
    dialog: (c) => [
      ["snap-3", 0, -8, { long: 90 }],
      strike(c, DONG, 70, -1, rings(1300)),
      strike(c, "D5", 74, -4, rings(1300)),
      ["gong-2", 70, -10, { long: 1200, end: 800 }],
    ],

    lift: (c, i) => [
      ["glass-1", 0, 0, { rate: [1.1, 1.16, 1.05][i], long: 260, end: 190 }],
      [tick(i), 2, -5],
    ],
    drop: (_, i) => [
      [
        ["tray-1", "tray-2", "tray-1"][i],
        0,
        0,
        { rate: [1.05, 1, 0.96][i], long: 180, end: 110 },
      ],
      [part(i, 2), 40, -9, { rate: 0.9, long: 120, end: 80 }],
    ],
    add: (c) => [
      [part(0), 0, -3],
      [snap(3), 96, -2, { long: 120 }],
      strike(c, "G6", 108, 0, rings(700)),
    ],
    // The spring lets go of all it had.
    delete: () => [
      ["snap-5", 0, -3, { rate: 0.86, long: 100 }],
      ["whirr-1", 50, 0, { bend: [1.5, 0.6], long: 520, end: 160 }],
      ["tray-2", 560, -4, { rate: 0.8 }],
      ["part-3", 640, -10, { rate: 0.8 }],
    ],
    copy: (_, i) => [
      [part(i), 0, -1, { rate: 1.05, long: 100, end: 60, pan: -0.1 }],
      [
        part(i),
        [104, 98, 111][i],
        -3,
        { rate: 1.12, long: 130, end: 90, pan: 0.1 },
      ],
    ],
    undo: () => [
      ["spring-2", 0, 0, { rate: 1.24, long: 210, end: 60 }],
      ...ratchet([0, 44, 92], 5, -6, { up: 0.9 }),
      [snap(4), 196, -1, { rate: 0.94, long: 130, end: 70 }],
    ],
    like: (c, i) => tune(c, ["G6", "B6"], [0, [58, 53, 64][i]], 0, rings(330)),

    // A quarter past: ding, dong, and the movement plays on.
    success: (c) => quarter(c, HALF, 0, 150, 0, 1300),
    error: () => [
      ["snap-7", 0, -2, { rate: 0.8, long: 80 }],
      ["whirr-1", 26, -3, { bend: [1.2, 0.7], long: 210, end: 60 }],
      ["gong-1", 236, 0, { rate: 0.5, long: 460, end: 320 }],
      ["tray-1", 236, -1, { rate: 0.7 }],
    ],
    warning: () => [
      ["alarm-1", 0, 0, { rate: 0.8, long: 190, end: 50 }],
      ["alarm-1", 300, 0, { rate: 0.8, long: 330, end: 170 }],
    ],
    // One strike.
    info: (c) => [
      strike(c, "D6", 0, 0, rings(1300)),
      [tock(2), 0, -8],
      [tock(3), 330, -12],
    ],

    progress: () => ratchet([0, 74, 148], 3, 0, { up: 1.04, long: 70 }),
    complete: (c) => [
      ...ratchet([0, 70, 134, 192], 0, -4, { up: 1.06 }),
      ...quarter(c, LAST, 300, 220, 0, 1200),
    ],

    notify: (c) => quarter(c, FIRST, 0, 255, 0, 1000),
    send: () => [
      [
        "whirr-1",
        0,
        -1,
        { bend: [0.9, 1.6], long: 260, end: 60, pan: [0, 0.12] },
      ],
      ["snap-2", 262, 0, { rate: 1.2, long: 100 }],
    ],
    receive: (c) => [
      [snap(6), 0, -3, { rate: 1.1, long: 80 }],
      strike(c, "D6", 84, 0, rings(520)),
      [tick(1), 84, -9],
    ],

    lock: () => [
      ...ratchet([0, 88, 170], 2, -2, { rate: 0.8 }),
      ["snap-7", 270, 0, { rate: 0.74 }],
      ["tray-1", 272, -3, { rate: 0.86 }],
    ],
    unlock: (c) => [
      ["snap-1", 0, 0, { rate: 0.96 }],
      ["wind-2", 90, -4, { rate: 1.2, long: 260, end: 60 }],
      strike(c, "D5", 350, -3, rings(900)),
      strike(c, "G5", 350, 0, rings(1000)),
    ],
    // The whole clock at noon, and its music box.
    celebrate: (c) => [
      ...tune(
        c,
        ["G6", "B6", "D7", "G7", "D7", "B6", "D7", "E7", "D7", "G7"],
        [0, 82, 164, 246, 328, 410, 492, 574, 656, 738],
        -4,
        {},
      ),
      ...quarter(c, HALF, 0, 246, -2, 700),
      strike(c, "D6", 984, -1, rings(1100)),
      strike(c, "G5", 984, 0, rings(1100)),
      strike(c, "G4", 984, -2, rings(1100)),
      ["tock-2", 984, -8],
    ],

    // Just the clock. The next one is always the other way.
    thinking: (_, i) => [
      [tock(i), 0, 0, { rate: [1, 1.02, 0.97][i], long: 170, end: 100 }],
    ],
    answer: (c) => [
      [snap(0), 0, -3, { rate: 1.2, long: 70 }],
      ...tune(c, ["B6", "D7"], [64, 146], 0, rings(400)),
    ],
    "answer-done": (c) => [
      comb(c, "D7", 0, -2, rings(300)),
      strike(c, "G5", 126, 0, rings(560)),
      [notch(2), 126, -8],
    ],
    stop: () => [
      ["snap-4", 0, 0, { rate: 0.72, long: 150 }],
      ["tray-2", 2, -6],
    ],
    suggestion: () => [["glass-1", 0, 0, { rate: 1.5, long: 140, end: 110 }]],
    accept: () => [
      [notch(5), 0, -2, { rate: 0.9, long: 60 }],
      ["snap-6", 58, 0, { rate: 1, long: 130 }],
      [part(1), 60, -8],
    ],

    "mic-on": (c) => [
      ["snap-8", 0, 0, { rate: 1.06, long: 100 }],
      strike(c, "E6", 60, -1, rings(300)),
    ],
    "mic-off": () => [
      ["snap-8", 0, 0, { rate: 0.76, long: 120 }],
      [tock(3), 98, -4, { rate: 0.76, long: 130, end: 80 }],
    ],
    ring: (c) => [
      ...tune(
        c,
        ["D7", "B6", "G6", "B6", "D7", "E7", "D7"],
        [0, 130, 260, 390, 520, 650, 780],
        0,
        {},
      ),
      ...tune(c, ["G7", "E7", "D7", "B6"], [1040, 1170, 1300, 1430], 0, {}),
      ...[
        ["G5", 0],
        ["E5", 520],
        ["D5", 1040],
        ["G5", 1430],
      ].map(([high, at]) => strike(c, high, at, -3, rings(620))),
    ],
    "call-start": (c) => [
      ["wind-2", 0, -4, { rate: 1.1, long: 190, end: 40 }],
      strike(c, "G5", 200, 0, rings(1000)),
      strike(c, "D6", 380, -1, rings(900)),
    ],
    "call-end": (c) => [
      strike(c, "D6", 0, -1, { long: 230, end: 100 }),
      strike(c, "D5", 200, -1, { long: 330, end: 180 }),
      ["snap-1", 500, 0, { rate: 0.76 }],
    ],
    join: (c) => [
      [tock(0), 0, -2, { long: 110 }],
      [tock(1), 160, -2, { long: 110 }],
      strike(c, DING, 160, -1, rings(480)),
    ],
    leave: (c) => [
      [tock(2), 0, -3, { rate: 0.95, long: 100 }],
      [tock(3), 130, -5, { rate: 0.9, long: 110 }],
      [tock(4), 280, -9, { rate: 0.86, long: 130, end: 90 }],
      strike(c, "D5", 0, -5, rings(380)),
    ],

    paid: (c) => [
      ["snap-3", 0, -3, { rate: 1.1, long: 90 }],
      ...ratchet([70, 116, 158, 196], 1, -5, { up: 1.08 }),
      strike(c, "D6", 270, 0, rings(1100)),
      strike(c, "G6", 274, -1, rings(1100)),
      comb(c, "D7", 390, -5, rings(800)),
    ],
    declined: (c) => [
      ["snap-6", 0, -1, { rate: 0.84, long: 80 }],
      ["snap-6", 138, -1, { rate: 0.8, long: 80 }],
      ["snap-6", 276, 0, { rate: 0.72, long: 150 }],
      strike(c, "F#4", 276, -1, { long: 420, end: 280 }),
      strike(c, "G4", 276, -2, { long: 420, end: 280 }),
    ],
    coupon: (c) => [
      ["whirr-1", 0, -4, { rate: 1.25, long: 230, end: 50 }],
      ["snap-2", 236, -3, { rate: 1.1 }],
      ...tune(c, ["B6", "D7", "G7"], [250, 318, 386], 0, {}),
    ],

    swap: (_, i) => [
      [part(i), 0, 0, { rate: 1.24, long: 70, end: 40, pan: -0.1 }],
      [
        part(i, 3),
        [52, 47, 58][i],
        0,
        { rate: 0.98, long: 90, end: 60, pan: 0.1 },
      ],
    ],
    snap: () => [
      ["snap-6", 0, 0, { rate: 1.3, long: 90 }],
      ["tray-1", 0, -10, { rate: 1.3, long: 90 }],
    ],
    refuse: () => [
      ["notch-3", 0, 0, { rate: 0.66 }],
      ["notch-4", 84, 0, { rate: 0.62 }],
      ["tock-2", 86, -4, { rate: 0.7, long: 120 }],
    ],
    group: () => [
      ["part-1", 0, -2, { long: 80, end: 40 }],
      ["part-2", 74, -2, { long: 80, end: 40 }],
      ["part-4", 142, -2, { long: 80, end: 40 }],
      ["snap-1", 226, 0, { rate: 0.92 }],
    ],
    ungroup: () => [
      ["snap-4", 0, -1, { rate: 1.24, long: 80 }],
      ["part-5", 88, -2, { rate: 1, pan: -0.15 }],
      ["part-6", 156, -3, { rate: 1.1, pan: 0.15 }],
      ["part-2", 248, -5, { rate: 1.2 }],
    ],
    "zoom-in": () => [
      ["wind-3", 0, 0, { bend: [0.9, 1.4], long: 250, end: 70 }],
      ["glass-1", 210, -7, { rate: 1.3, long: 180, end: 130 }],
    ],
    "zoom-out": () => [
      ["glass-1", 0, -7, { rate: 1.3, long: 120, end: 80 }],
      ["wind-3", 20, 0, { bend: [1.3, 0.85], long: 260, end: 80 }],
    ],
    archive: () => [
      ["part-3", 0, -4, { long: 100 }],
      ["snap-5", 150, -1, { rate: 0.8, long: 130 }],
      ["tray-2", 154, 0, { rate: 0.76 }],
    ],

    command: (c) => [
      ["snap-7", 0, 0, { rate: 0.94, long: 100 }],
      strike(c, "G4", 2, -3, { long: 230, end: 160 }),
      strike(c, "D5", 2, -3, { long: 230, end: 160 }),
    ],
    found: (c) => [
      ...ratchet([0, 46, 88], 4, -3, { up: 1.05, long: 60 }),
      strike(c, DING, 150, 0, rings(520)),
    ],
    "not-found": () => [
      ...ratchet([0, 70, 146, 230], 2, -1, { up: 0.93, rate: 0.95, long: 70 }),
      ["tock-4", 340, 0, { rate: 0.72, long: 180, end: 110 }],
    ],
    filter: () => [
      ["whirr-1", 0, -2, { rate: 1.1, long: 210, end: 40 }],
      ["tick-3", 214, -4],
      ["snap-8", 270, 0, { rate: 1.16, long: 100 }],
    ],
    sort: () =>
      ["part-1", "part-4", "part-2", "part-5"].map((id, k) => [
        id,
        k * 62,
        k === 3 ? 0 : -2,
        {
          rate: 0.9 * 1.09 ** k,
          long: k === 3 ? 170 : 55,
          end: k === 3 ? 110 : 25,
          pan: -0.12 + k * 0.08,
        },
      ]),

    upload: () => [
      ...ratchet([0, 64, 122, 174, 220, 260, 294], 0, -2, {
        up: 1.06,
        rate: 0.84,
        long: 60,
      }),
      ["snap-2", 340, 0, { rate: 1.2, long: 110 }],
    ],
    download: () => [
      ["spring-1", 0, -2, { bend: [1.4, 0.9], long: 300, end: 80 }],
      ["tray-1", 306, 0, { rate: 0.9 }],
      ["snap-7", 308, -5, { rate: 0.8 }],
    ],
    share: (c) => [
      ["snap-3", 0, -3, { rate: 1.2, long: 70 }],
      comb(c, "G6", 70, 0, { ...rings(330), pan: -0.15 }),
      comb(c, "D7", 128, 0, { ...rings(360), pan: 0.15 }),
    ],

    // The dial of a safe that's as small as a watch.
    digit: (_, i) => [
      [notch(i, 5), 0, 0, { rate: [0.8, 0.84, 0.76][i], long: 80 }],
      [snap(i), 30, -5, { rate: 1.3, long: 60 }],
    ],
    verified: (c) => [
      ["snap-7", 0, -1, { rate: 0.8 }],
      ["wind-1", 90, -6, { rate: 1.3, long: 160, end: 40 }],
      strike(c, DING, 270, 0, rings(1000)),
      strike(c, DING, 420, -1, rings(1100)),
      strike(c, "D6", 570, 0, rings(1200)),
    ],
    "not-verified": () => [
      ["notch-1", 0, 0, { rate: 0.7 }],
      ["notch-2", 80, 0, { rate: 0.66 }],
      ["gong-1", 190, -2, { rate: 0.56, long: 260, end: 190 }],
      ["tray-2", 190, 0, { rate: 0.72 }],
    ],

    play: () => [
      ["snap-1", 0, 0, { rate: 1.14, long: 90 }],
      [tick(0), 140, -5],
      [tick(3), 250, -8],
    ],
    pause: () => [
      ["tick-2", 0, -5],
      ["snap-4", 78, 0, { rate: 0.88, long: 160 }],
    ],
    record: (c) => [
      ["snap-3", 0, -1, { rate: 0.84, long: 110 }],
      ["pocket-1", 130, -2],
      strike(c, "G5", 130, -3, rings(300)),
    ],
    "record-stop": () => [
      ["pocket-2", 0, -3],
      ["snap-5", 74, 0, { rate: 0.9, long: 170 }],
    ],
    shutter: () => [
      ["snap-6", 0, 0, { rate: 1.36, long: 50, end: 20 }],
      ["whirr-1", 30, -8, { rate: 1.8, long: 60, end: 20 }],
      ["snap-2", 92, -2, { rate: 1.1, long: 100 }],
    ],
    "time-up": () => [
      ["snap-7", 0, -9, { long: 60 }],
      ["alarm-1", 10, 0, { long: 640, end: 60 }],
      ["alarm-1", 900, 0, { long: 900, end: 420 }],
    ],

    mention: (c) => [
      strike(c, "D6", 0, -1, { long: 200, end: 100 }),
      strike(c, "D6", 118, -1, { long: 260, end: 130 }),
      strike(c, "G6", 236, 0, rings(1000)),
    ],
    reaction: (c) => [comb(c, "G7", 0, 0, rings(230)), [tick(5), 0, -5]],
    // Three quarters, and then the hour.
    goal: (c) => [
      ...quarter(c, LAST, 0, 165, -2, 420),
      strike(c, "D6", 740, -1, rings(1300)),
      strike(c, "G5", 740, 0, rings(1300)),
      strike(c, "G4", 740, -1, rings(1300)),
      strike(c, "B5", 880, -2, rings(1100)),
      ["tock-1", 740, -7],
    ],
    "level-up": (c) => [
      ...ratchet([0, 76, 146, 210, 268, 320, 366, 406], 0, -4, {
        up: 1.05,
        rate: 0.84,
      }),
      ...["G5", "B5", "D6", "G6"].map((high, k) =>
        strike(
          c,
          high,
          460 + k * 96,
          -1 + k * 0.3,
          rings(k === 3 ? 1100 : 700),
        ),
      ),
      ...tune(c, ["D7", "G7"], [860, 940], -6, {}),
    ],
  },
};
