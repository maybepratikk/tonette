// A small room with doors made of paper. The zither isn't tuned like a piano:
// there are seven steps in its octave and they're almost the same size, and the
// left hand bends a string after it's plucked. So a yes is a note that's pushed
// up to where it belongs, and a no is one that's let go of. Nothing's in time,
// apart from the clapper, which says that a thought is finished.
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const log = pick("log", 3);
const lowLog = pick("log-low", 3);
const bamboo = pick("bamboo", 4);
const clap = pick("clap", 2);
const cup = pick("cup", 4);
const touch = pick("touch", 4);
const drip = pick("drip", 6);
const door = pick("slide", 4);
const shut = pick("stop", 3);

/** Its seven steps, as they were measured on a master's own instrument. */
const cents = [0, 171, 342, 514, 685, 887, 1028];
const step = (n) =>
  294 * 2 ** (Math.floor(n / 7) + cents[((n % 7) + 7) % 7] / 1200);

const pluck = (c, n, at = 0, level = 0, more = {}) =>
  c.note("tranh", step(n), at, level, { ...rings(700), ...more });
/** With the side of a hand on the strings. */
const damp = (c, n, at = 0, level = 0, more = {}) =>
  pluck(c, n, at, level, { long: 100, end: 80, dark: 3, ...more });
const sway = (c, n, at = 0, level = 0, more = {}) =>
  c.note("sway", step(n), at, level, { ...rings(900), ...more });
/** Plucked, and then bent: `by` is where it's going, and `ms` how long it takes. */
function press(c, n, at, level, by, ms, more = {}) {
  const [id, , , how] = c.note("tranh", step(n), at, level);
  return [
    id,
    at,
    level,
    {
      ...how,
      to: ms * how.rate * ((1 + by) / 2) * 1.02,
      bend: [1, by],
      end: ms * 0.6,
      ...more,
    },
  ];
}
const run = (c, steps, ats, level = 0, more = {}) =>
  steps.map((n, k) =>
    pluck(c, n, ats[k], level - 1 + k / steps.length, {
      ...rings(k === steps.length - 1 ? 700 : 300),
      ...more,
    }),
  );
const bell = (c, high, at = 0, level = 0, more = {}) =>
  c.note("bell", high, at, level, { ...rings(1100), ...more });
const bowl = (c, high, at = 0, level = 0, more = {}) =>
  c.note("bowl", high, at, level, { ...rings(1500), ...more });

export const teahouse = {
  id: "teahouse",
  name: "Teahouse",
  about: "A zither, bamboo, clay cups, water and paper doors. Slow and clear.",
  suits: "wellness, tea, travel and calm apps",
  kind: "recorded",
  recorded: true,
  edge: -11,
  sounds: {
    hover: (_, i) => [
      [
        drip([0, 4, 1][i]),
        0,
        0,
        { rate: [1.1, 1.06, 1.03][i], long: 50, end: 35 },
      ],
    ],
    click: (_, i) => [
      [log(i), 0, 0, { rate: [1.5, 1.56, 1.44][i], long: 100, end: 70 }],
      [bamboo(i), 0, -9, { rate: 0.68, long: 60 }],
    ],
    press: (_, i) => [
      [
        lowLog(i),
        0,
        0,
        { rate: [1.34, 1.28, 1.4][i], long: 90, end: 60, dark: 6 },
      ],
      [cup(i), 0, -7, { rate: 0.8, long: 60 }],
    ],
    release: (_, i) => [
      [
        clap(i),
        0,
        0,
        { rate: [1.5, 1.42, 1.58][i], long: 46, end: 30, dark: 6 },
      ],
    ],
    "double-click": (_, i) => [
      [log(i), 0, -1, { rate: 1.6, long: 80, end: 50 }],
      [clap(i), 0, -7, { long: 40 }],
      [log(i, 1), [126, 118, 135][i], 0, { rate: 1.9, long: 100, end: 70 }],
      [clap(i, 1), [126, 118, 135][i], -6, { rate: 1.1, long: 50 }],
    ],
    // The cup fills, and it's full.
    "long-press": () => [
      ["pour-1", 0, -2, { bend: [0.8, 1.5], long: 400, end: 40 }],
      ["drip-1", 420, 0, { rate: 1.1 }],
    ],

    "toggle-on": (c, i) => [
      press(c, 4, 0, 0, [1.104, 1.12, 1.09][i], [230, 212, 250][i], {
        other: i === 1,
      }),
      [touch(i, 2), 0, [-12, -10, -8][i], { long: 40 }],
    ],
    "toggle-off": (c, i) => [
      press(c, 4, 0, -1, [0.88, 0.86, 0.9][i], [190, 174, 208][i], { dark: 3 }),
      [log(i), 0, -5, { rate: [1.1, 1.16, 1.04][i], long: 70 }],
    ],
    check: (c, i) => [
      [clap(i), 0, -1, { rate: [1, 1.04, 0.92][i], long: 80, end: 55 }],
      damp(c, 9, 4, -2, { long: [160, 148, 174][i], end: 120 }),
    ],
    uncheck: (c, i) => [
      press(c, 7, 0, 0, [0.86, 0.84, 0.88][i], [150, 138, 162][i]),
      [lowLog(i), 0, -7, { rate: 1.5, long: 60 }],
    ],
    select: (c, i) => [
      damp(c, [7, 7, 8][i], 0, 0, { long: [110, 100, 124][i], end: 80 }),
      [bamboo(i), 0, -6, { rate: 0.62, long: 60 }],
    ],
    slide: (c, i) => [
      damp(c, 11, 0, 0, { long: [40, 36, 44][i], end: 28 }),
      [touch(i, 2), 0, [-8, -5, -7][i], { rate: [1, 1.1, 0.9][i], long: 28 }],
    ],
    "step-up": (c, i) => [
      press(c, 8, 0, 0, [1.1, 1.12, 1.08][i], [92, 84, 102][i]),
      [touch(i, 2), 0, -9, { long: 30 }],
    ],
    "step-down": (c, i) => [
      press(c, 5, 0, 0, [0.91, 0.89, 0.93][i], [96, 88, 106][i]),
      [touch(i, 2), 0, -9, { rate: 0.8, long: 30 }],
    ],

    key: (_, i) => [
      [log(i), 0, 0, { rate: [2.1, 2.24, 1.96][i], long: 60, end: 42 }],
      [bamboo(i), 0, -4, { rate: [0.6, 0.64, 0.56][i], long: 50, end: 32 }],
    ],
    backspace: (_, i) => [
      [lowLog(i), 0, 0, { rate: [1.5, 1.6, 1.42][i], long: 70, end: 45 }],
      [bamboo(i, 1), 0, -5, { rate: 0.47, long: 60 }],
    ],
    enter: (_, i) => [
      [lowLog(i), 0, 0, { rate: [1.2, 1.25, 1.15][i], long: 200, end: 150 }],
      [cup(i), 4, -4, { long: 100 }],
    ],

    tab: (_, i) => [
      [log(i), 0, -1, { rate: 1.7, long: 80, end: 50 }],
      [clap(i), 0, -7, { long: 40 }],
      [lowLog(i), [98, 91, 106][i], 0, { rate: 1.6, long: 110, end: 80 }],
      [clap(i, 1), [98, 91, 106][i], -6, { rate: 0.86, long: 50 }],
    ],
    next: (_, i) => [
      [
        door(i),
        0,
        0,
        { rate: [1.2, 1.26, 1.14][i], long: 200, end: 80, pan: [-0.08, 0.1] },
      ],
      [shut(i), 196, -3, { rate: 1.3, long: 100, end: 60 }],
    ],
    back: (_, i) => [
      [
        door(i, 1),
        0,
        0,
        { rate: [1, 1.05, 0.95][i], long: 230, end: 90, pan: [0.1, -0.08] },
      ],
      [bamboo(i), 226, -3, { rate: 0.47, long: 100, end: 60 }],
    ],
    refresh: (c) => [
      ["fall-1", 0, -2, { from: 300, rate: 1.5, long: 430, end: 200 }],
      pluck(c, 0, 440, -1, rings(500)),
      pluck(c, 4, 640, -1, rings(500)),
      press(c, 5, 860, 0, 1.12, 640),
    ],

    // First a crack, then all of it.
    open: (_, i) => [
      [door(i), 0, -4, { rate: 1.3, long: 90, end: 50 }],
      [door(i, 1), [120, 112, 129][i], 0, { rate: 1.1, long: 230, end: 100 }],
      [shut(i), [336, 322, 352][i], -2, { rate: 1.1, long: 150, end: 100 }],
    ],
    close: (_, i) => [
      [door(i, 2), 0, -1, { rate: 1.24, long: 180, end: 60 }],
      [shut(i, 1), [184, 172, 198][i], 0, { rate: 0.94, long: 170, end: 110 }],
    ],
    expand: (_, i) => [
      [
        ["rise-1", "rise-2", "rise-1"][i],
        0,
        0,
        { from: 200, rate: [2.1, 2, 2.3][i], long: 330, end: 190 },
      ],
    ],
    collapse: (_, i) => [
      [
        ["fall-1", "fall-2", "fall-1"][i],
        0,
        0,
        { from: 200, rate: [2.1, 2, 2.3][i], long: 270, end: 90 },
      ],
      [log(i), 262, -5, { rate: 1.2, long: 90 }],
    ],
    dialog: (c) => [
      bowl(c, "C#4", 0, -1, rings(1100)),
      pluck(c, -3, 0, 0, rings(700)),
      pluck(c, 4, 130, -3, rings(700)),
    ],

    lift: (_, i) => [
      [
        touch(i),
        0,
        0,
        { rate: [0.86, 0.9, 0.82][i], long: 150, end: 110, dark: 5 },
      ],
      [cup(i), 0, -5, { rate: 1.4, long: 60 }],
    ],
    drop: (_, i) => [
      [cup(i), 0, 0, { rate: [0.82, 0.86, 0.78][i], long: 150, end: 90 }],
      [lowLog(i), 0, -4, { rate: 1.4, long: 130, end: 90 }],
    ],
    add: (c) => [
      ["drip-2", 0, 0, { rate: 1 }],
      pluck(c, 4, 120, -1, rings(420)),
      press(c, 7, 270, 0, 1.104, 560),
    ],
    // What's left in the cup goes out.
    delete: (c) => [
      ["pour-1", 0, 0, { bend: [1.4, 0.7], long: 470, end: 130 }],
      ["drip-3", 500, -5, { rate: 0.9 }],
      ["cup-1", 610, 0, { rate: 0.8 }],
      ["log-low-1", 610, -3, { rate: 1.2, long: 200, end: 150 }],
      pluck(c, -3, 612, -6, rings(300)),
    ],
    copy: (c, i) => [
      pluck(c, 7, 0, 0, { long: 130, end: 90 }),
      sway(c, 7, [130, 121, 140][i], -2, { long: 260, end: 190 }),
      [clap(i), 0, -10, { long: 40 }],
    ],
    undo: (c, i) => [
      [
        ["fall-1", "fall-2", "fall-1"][i],
        0,
        -2,
        { from: 500, rate: [2.4, 2.3, 2.6][i], long: 190, end: 60 },
      ],
      damp(c, [0, 1, 0][i], [186, 174, 199][i], 0, { long: 190, end: 140 }),
    ],
    like: (c, i) => [
      pluck(c, [7, 8, 7][i], 0, -2, { long: 200, end: 140 }),
      sway(c, [9, 11, 11][i], [104, 97, 112][i], 0, { long: 430, end: 300 }),
    ],

    // Every string, into one note that's pushed up to where it belongs.
    success: (c) => [
      ["rise-1", 0, -4, { from: 250, rate: 2, long: 340, end: 130 }],
      ["clap-1", 330, -6],
      press(c, 7, 330, 0, 1.104, 900),
      pluck(c, 0, 332, -4, rings(900)),
      bell(c, "F#7", 340, -13, rings(1100)),
    ],
    // The string's let go of, twice.
    error: (c) => [
      press(c, 1, 0, 0, 0.87, 330),
      ["log-low-1", 0, -4, { long: 200, end: 140 }],
      press(c, 0, 280, 0, 0.84, 520),
      ["log-low-2", 280, -3, { rate: 0.94, long: 260, end: 190 }],
    ],
    // The wooden fish, faster and faster.
    warning: (c) => [
      ...[0, 210, 380, 510, 610].map((at, k) => [
        `log-${(k % 3) + 1}`,
        at,
        -2 + k * 0.4,
        { rate: 1.24, long: 130, end: 90 },
      ]),
      pluck(c, 3, 610, -2, rings(420)),
      pluck(c, 4, 622, -3, rings(420)),
    ],
    info: (c) => [c.note("wind", "G6", 0, 0, rings(900)), ["touch-3", 0, -8]],

    progress: () => [
      ["drip-1", 0, 0, { rate: 1.2, long: 90, end: 60 }],
      ["drip-4", 134, -2, { rate: 1.1, long: 90, end: 60 }],
    ],
    complete: (c) => [
      ...run(c, [0, 2, 4, 5], [0, 210, 370, 560], -1),
      ["rise-2", 700, -9, { from: 300, rate: 2.2, long: 240, end: 120 }],
      press(c, 7, 930, 0, 1.0, 1100),
      pluck(c, 0, 934, -2, rings(1100)),
      pluck(c, 4, 950, -4, rings(1000)),
      bowl(c, "C5", 930, -7, rings(1200)),
      ["clap-1", 930, -7],
    ],

    notify: (c) => [
      bell(c, "E7", 0, -1, rings(1300)),
      pluck(c, 4, 0, -2, rings(500)),
      sway(c, 7, 210, 0, rings(900)),
    ],
    send: () => [
      [
        "rise-1",
        0,
        0,
        { from: 500, rate: 2.2, long: 250, end: 190, pan: [-0.06, 0.12] },
      ],
      ["slide-1", 0, -6, { rate: 1.4, long: 190, end: 90 }],
    ],
    receive: (c) => [
      ["cup-2", 0, 0, { rate: 0.94 }],
      pluck(c, 9, 104, -2, { long: 170, end: 110 }),
      pluck(c, 7, 226, -1, rings(380)),
    ],

    lock: (c) => [
      ["slide-3", 0, -3, { rate: 1.1, long: 300, end: 90 }],
      ["stop-2", 310, 0, { rate: 0.9 }],
      ["bamboo-2", 470, -1, { rate: 0.42 }],
      pluck(c, -3, 474, -5, rings(260)),
    ],
    unlock: (c) => [
      ["bamboo-1", 0, -2, { rate: 0.52 }],
      ["slide-1", 110, -3, { rate: 1.1, long: 270, end: 100 }],
      pluck(c, 4, 330, -1, rings(500)),
      sway(c, 7, 480, 0, rings(800)),
    ],
    // A happy piece, and those are quick.
    celebrate: (c) => [
      ...run(
        c,
        [7, 8, 9, 11, 9, 8, 7, 5, 7, 9],
        [0, 120, 240, 360, 540, 660, 780, 900, 1080, 1200],
        -1,
        { long: 240, end: 160 },
      ),
      ...[0, 360, 720, 1080].map((at, k) => [`clap-${(k % 2) + 1}`, at, -5]),
      ...[0, 720].map((at) => pluck(c, 0, at, -3, rings(600))),
      ...[360, 1080].map((at) => pluck(c, 4, at, -4, rings(500))),
      ["rise-2", 1200, -7, { from: 300, rate: 2.2, long: 250, end: 120 }],
      pluck(c, 14, 1440, 0, rings(760)),
      pluck(c, 7, 1444, -1, rings(760)),
      pluck(c, 0, 1448, -2, rings(760)),
      bell(c, "F#7", 1440, -7, rings(760)),
      ["clap-1", 1440, -4],
    ],

    thinking: (_, i) => [
      [drip(i * 3), 0, -1, { rate: [0.94, 1, 1.04][i], long: 110, end: 80 }],
      [bamboo(i), [142, 131, 153][i], -4, { rate: 0.5, long: 90, end: 60 }],
    ],
    answer: (c) => [
      pluck(c, 5, 0, -2, { long: 190, end: 120 }),
      press(c, 7, 130, 0, 1.104, 420),
    ],
    "answer-done": (c) => [
      pluck(c, 5, 0, -2, { long: 150, end: 90 }),
      pluck(c, 4, 120, -1, rings(420)),
      pluck(c, -3, 124, -3, rings(420)),
      ["clap-2", 120, -5],
    ],
    stop: () => [
      ["hand-1", 0, -2, { long: 120, end: 70 }],
      ["log-low-2", 0, 0, { rate: 1.3, long: 120, end: 80 }],
    ],
    suggestion: (c) => [c.note("wind", "E6", 0, 0, { long: 140, end: 110 })],
    accept: (c) => [
      ["clap-1", 0, -1, { long: 70 }],
      pluck(c, 7, 70, 0, { long: 240, end: 180 }),
    ],

    "mic-on": (c) => [
      ["bamboo-3", 0, -1, { rate: 0.62, long: 70 }],
      press(c, 9, 74, 0, 1.08, 250),
    ],
    "mic-off": (c) => [
      press(c, 9, 0, -1, 0.92, 130),
      ["log-1", 120, 0, { rate: 1.1, long: 110, end: 80 }],
    ],
    // The string's shaken like a small bell, and then it waits.
    ring: (c) =>
      [0, 1000].flatMap((from, n) => [
        ...Array.from({ length: 7 }, (_, k) =>
          pluck(c, k % 2 ? 11 : 9, from + k * 84, -3 + k * 0.35, {
            long: 150,
            end: 90,
          }),
        ),
        sway(c, 11, from + 590, 0, rings(n ? 480 : 380)),
        bell(c, "B6", from, -8, rings(640)),
        ["clap-1", from + 590, -7],
      ]),
    "call-start": (c) => [
      bowl(c, "C#4", 0, -3, rings(1300)),
      pluck(c, 0, 90, -1, rings(500)),
      pluck(c, 4, 320, -1, rings(500)),
      sway(c, 7, 590, 0, rings(800)),
    ],
    "call-end": (c) => [
      pluck(c, 7, 0, 0, { long: 260, end: 170 }),
      pluck(c, 4, 170, 0, { long: 280, end: 190 }),
      pluck(c, 0, 380, 0, rings(600)),
      ["clap-2", 380, -4],
      ["stop-2", 640, -5, { rate: 0.9 }],
    ],
    // Someone at the door.
    join: (c) => [
      ["log-low-1", 0, -2, { rate: 1.3, long: 90, end: 60 }],
      ["log-low-3", 130, -1, { rate: 1.3, long: 90, end: 60 }],
      ["slide-2", 240, -5, { rate: 1.3, long: 200, end: 100 }],
      pluck(c, 7, 380, -1, rings(320)),
    ],
    leave: (c) => [
      pluck(c, 4, 0, -1, { long: 260, end: 180 }),
      ["slide-4", 90, -4, { rate: 1.1, long: 230, end: 90 }],
      ["stop-1", 330, -2, { rate: 1, long: 150, end: 100 }],
    ],

    paid: (c) => [
      ["coins-1", 0, -1, { rate: 1 }],
      ["cup-3", 190, -5, { rate: 0.9 }],
      pluck(c, 5, 250, -2, rings(400)),
      press(c, 7, 380, 0, 1.104, 760),
      pluck(c, 0, 384, -3, rings(800)),
      bell(c, "E7", 384, -8, rings(1000)),
    ],
    declined: (c) => [
      ["hand-1", 0, -2, { long: 160, end: 90 }],
      press(c, 3, 0, 0, 0.9, 260),
      ["log-low-1", 0, -3, { rate: 1, long: 180, end: 120 }],
      press(c, 1, 270, 0, 0.88, 480),
    ],
    coupon: (c) => [
      ["slide-2", 0, -6, { rate: 1.5, long: 140, end: 50 }],
      ["clap-1", 150, -4],
      ...run(c, [7, 9, 11, 14], [150, 230, 320, 430], 0),
      c.note("wind", "G6", 434, -7, rings(800)),
    ],

    swap: (c, i) => [
      damp(c, 4, 0, 0, { long: 80, end: 55, pan: -0.14 }),
      damp(c, [8, 9, 8][i], [84, 77, 92][i], 0, {
        long: 110,
        end: 80,
        pan: 0.14,
      }),
    ],
    snap: () => [
      ["bamboo-1", 0, 0, { rate: 0.78, long: 60, end: 40 }],
      ["clap-1", 0, -2, { rate: 1.1, long: 60, end: 40 }],
    ],
    refuse: () => [
      ["log-low-1", 0, 0, { rate: 1.06, long: 100, end: 60 }],
      ["log-low-2", 132, 0, { rate: 1, long: 150, end: 100 }],
      ["hand-1", 0, -6, { long: 90, end: 50 }],
    ],
    group: (c) => [
      damp(c, 9, 0, -2),
      damp(c, 7, 78, -2),
      damp(c, 5, 150, -1),
      ["cup-1", 236, 0, { rate: 0.86 }],
      damp(c, 0, 238, -2, { long: 200, end: 150 }),
    ],
    ungroup: (c) => [
      ["touch-1", 0, -3, { rate: 0.9, long: 120, end: 80, dark: 4 }],
      damp(c, 5, 90, -1, { long: 150, end: 110, pan: -0.15 }),
      damp(c, 11, 174, -1, { long: 150, end: 110, pan: 0.15 }),
      damp(c, 8, 250, 0, { long: 220, end: 170 }),
    ],
    "zoom-in": (c) => [
      ["rise-1", 0, -1, { from: 700, rate: 1.9, long: 270, end: 110 }],
      damp(c, 14, 262, 0, { long: 190, end: 150 }),
    ],
    "zoom-out": (c) => [
      ["fall-1", 0, -1, { from: 150, rate: 1.9, long: 270, end: 110 }],
      damp(c, 0, 262, 0, { long: 200, end: 160 }),
    ],
    archive: () => [
      ["lid-2", 0, -2, { rate: 0.9, long: 210, end: 120 }],
      ["cup-1", 220, 0, { rate: 0.76, long: 150 }],
      ["log-low-3", 220, -5, { rate: 1.2, long: 140, end: 100 }],
    ],

    command: (c) => [
      ["clap-2", 0, 0, { rate: 0.94, long: 90 }],
      damp(c, 4, 0, -1, { long: 210, end: 160 }),
    ],
    found: (c) => [
      ["drip-1", 0, -3],
      ["drip-4", 128, -3],
      sway(c, 9, 270, 0, rings(480)),
      ["clap-1", 270, -8],
    ],
    "not-found": (c) => [
      ["drip-1", 0, -2],
      ["drip-4", 140, -2],
      press(c, 2, 310, 0, 0.88, 330),
    ],
    filter: (c) => [
      ["slide-2", 0, -6, { rate: 1.5, long: 280, end: 120 }],
      damp(c, 11, 0, -1, { long: 70 }),
      damp(c, 9, 76, -1, { long: 70 }),
      damp(c, 7, 144, -1, { long: 70 }),
      damp(c, 5, 206, 0, { long: 150, end: 110 }),
    ],
    sort: () =>
      ["log-low-1", "log-low-2", "log-1", "log-2"].flatMap((id, k) => [
        [
          id,
          k * 82,
          k === 3 ? 0 : -1,
          {
            rate: [1.2, 1.5, 1.44, 1.86][k],
            long: k === 3 ? 140 : 80,
            end: k === 3 ? 100 : 50,
            pan: -0.12 + k * 0.08,
          },
        ],
        [`clap-${(k % 2) + 1}`, k * 82, -6, { rate: 0.8 + k * 0.1, long: 50 }],
      ]),

    upload: (c) => [
      ["pour-1", 0, -1, { bend: [0.75, 1.7], long: 360, end: 60 }],
      pluck(c, 11, 372, 0, { long: 210, end: 160 }),
    ],
    download: (c) => [
      ["fall-2", 0, -2, { from: 500, rate: 2, long: 250, end: 80 }],
      ["cup-3", 256, 0, { rate: 0.84 }],
      pluck(c, 0, 258, -1, rings(300)),
    ],
    share: (c) => [
      pluck(c, 7, 0, 0, { long: 160, end: 110 }),
      pluck(c, 4, 96, -1, { long: 220, end: 160, pan: -0.15 }),
      pluck(c, 11, 186, 0, { long: 300, end: 220, pan: 0.15 }),
    ],

    digit: (c, i) => [
      [touch(i, 2), 0, -2, { rate: [1, 1.06, 0.94][i], long: 60, dark: 3 }],
      damp(c, [7, 7, 8][i], 0, -1, { long: [80, 74, 90][i], end: 60 }),
    ],
    // A seal, in red.
    verified: (c) => [
      ["seal-1", 0, 0, { rate: 0.94 }],
      ["slide-1", 90, -8, { rate: 1.5, long: 120, end: 50 }],
      pluck(c, 4, 240, -1, rings(500)),
      pluck(c, 7, 350, -1, rings(600)),
      press(c, 9, 500, 0, 1.0, 800),
      bell(c, "F#7", 500, -10, rings(900)),
    ],
    "not-verified": (c) => [
      ["seal-2", 0, -2, { rate: 0.86 }],
      press(c, 3, 0, 0, 0.94, 140),
      press(c, 1, 150, 0, 0.88, 310),
      ["log-low-1", 150, -5, { rate: 1, long: 140 }],
    ],

    play: (c) => [
      ["clap-1", 0, -1, { long: 80 }],
      pluck(c, 4, 150, -1, { long: 220, end: 150 }),
      pluck(c, 7, 290, 0, rings(360)),
    ],
    pause: (c) => [
      pluck(c, 7, 0, -1, { long: 64, end: 20 }),
      ["hand-1", 46, 0, { rate: 1.2, long: 100, end: 60 }],
    ],
    record: (c) => [
      ["touch-4", 0, -3, { rate: 1 }],
      c.note("wind", "C6", 80, 0, { long: 330, end: 240 }),
    ],
    "record-stop": (c) => [
      c.note("wind", "C6", 0, 0, { long: 80, end: 30 }),
      ["clap-1", 76, -1, { long: 80 }],
      ["log-low-2", 190, 0, { rate: 1.3, long: 120, end: 80 }],
    ],
    shutter: () => [
      ["bamboo-2", 0, 0, { rate: 0.83, long: 50, end: 30 }],
      ["slide-1", 40, -3, { rate: 1.9, long: 70, end: 30 }],
      ["stop-3", 100, -2, { rate: 1.5, long: 70, end: 40 }],
    ],
    "time-up": (c) =>
      [0, 520, 960].flatMap((at, k) => [
        bowl(c, "C5", at, 0, rings(k === 2 ? 1200 : 700)),
        pluck(c, k === 2 ? 0 : 4, at, -5, rings(600)),
        ["clap-1", at, -8],
      ]),

    mention: (c) => [
      pluck(c, 11, 0, -1, { long: 130, end: 80 }),
      pluck(c, 11, 140, 0, { long: 130, end: 80 }),
      press(c, 9, 300, 0, 1.12, 620),
      bell(c, "B6", 300, -8, rings(800)),
    ],
    reaction: (c) => [
      ["drip-4", 0, 0, { rate: 1.2, long: 80 }],
      damp(c, 14, 44, -2, { long: 190, end: 150 }),
    ],
    goal: (c) => [
      ["rise-2", 0, -4, { from: 250, rate: 1.7, long: 420, end: 160 }],
      ...run(c, [7, 9, 11], [410, 530, 650], -1),
      press(c, 13, 800, 0, 1.12, 900),
      pluck(c, 0, 800, -2, rings(900)),
      pluck(c, 7, 806, -2, rings(900)),
      ...[410, 800].map((at) => ["clap-1", at, -3]),
      bell(c, "F#7", 800, -7, rings(1200)),
      bowl(c, "C5", 800, -9, rings(1200)),
    ],
    "level-up": (c) => [
      ...run(c, [0, 1, 2, 4, 5, 7], [0, 150, 280, 390, 480, 560], -1),
      ["rise-1", 620, -5, { from: 300, rate: 2, long: 330, end: 140 }],
      sway(c, 14, 950, 0, rings(1000)),
      pluck(c, 7, 954, -2, rings(1000)),
      bell(c, "E7", 950, -8, rings(1100)),
      ["clap-1", 950, -5],
    ],
  },
};
