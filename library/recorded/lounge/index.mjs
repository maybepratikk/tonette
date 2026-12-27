// The last set of the night. Hands snap, brush and tap; the vibraphone answers,
// always with a colour in it (a seventh, a ninth), and the bass says where home
// is. Everything swings: the second of two is always a little late.
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const snap = pick("snap", 6);
const brush = pick("brush", 6);
const tick = pick("tick", 4);
const rim = pick("rim", 2);
const skin = pick("skin", 2);
const foot = pick("foot", 2);
const ice = pick("ice", 6);
const sweep = pick("sweep", 2);

const vibe = (c, high, at = 0, level = 0, more = {}) =>
  c.note("vibes", high, at, level, { ...rings(700), ...more });
/** A hand laid on the bar as soon as it's struck. */
const dead = (c, high, at = 0, level = 0, more = {}) =>
  vibe(c, high, at, level, { long: 110, end: 85, ...more });
/** Two mallets in each hand. */
const four = (c, highs, at = 0, level = 0, more = {}) =>
  c.chord("vibes", highs, at, level, {
    ...rings(1200),
    roll: 8,
    wide: 0.35,
    ...more,
  });
const pluck = (c, high, at = 0, level = 0, more = {}) =>
  c.note(more.again ? "bass-again" : "bass", high, at, level, {
    ...rings(420),
    ...more,
  });

export const lounge = {
  id: "lounge",
  name: "Lounge",
  about:
    "A vibraphone, a double bass, brushes and snapping fingers. Late and easy.",
  suits: "music, dining, travel and anything after dark",
  kind: "recorded",
  recorded: true,
  edge: -11,
  sounds: {
    hover: (_, i) => [
      [tick(i), 0, 0, { rate: [1, 1.06, 0.95][i], long: 70, end: 50 }],
    ],
    click: (_, i) => [
      [rim(i), 0, 0, { rate: [1, 1.03, 1.05][i], long: 110 }],
      [skin(i, 1), 1, -6, { rate: 1.2, long: 90 }],
    ],
    press: (c, i) => [
      [skin(i), 0, -2, { rate: [0.9, 0.86, 0.94][i] }],
      pluck(c, "D3", 0, -2, { long: 110, end: 80, again: i === 1 }),
    ],
    release: (_, i) => [
      [foot(i), 0, 0, { rate: [1.1, 1.16, 1.22][i], long: 100, end: 60 }],
    ],
    "double-click": (_, i) => [
      [rim(i), 0, -2, { long: 90 }],
      [snap(i), [116, 124, 109][i], 0],
    ],
    "long-press": (c) => [
      [skin(0), 0, -4, { rate: 0.9 }],
      [sweep(1), 40, -8, { long: 320, end: 60, soft: 60 }],
      vibe(c, "D5", 360, 0, rings(420)),
    ],

    "toggle-on": (c, i) => [
      [["lighter-1", "lighter-2", "lighter-3"][i], 0, -1],
      vibe(c, "A4", 58, -2, rings(300)),
    ],
    "toggle-off": (_, i) => [
      [["lighter-3", "lighter-1", "lighter-2"][i], 0, 0, { rate: 0.82 }],
      [foot(i), 44, -6, { rate: 0.9, long: 130 }],
    ],
    check: (_, i) => [[snap(i), 0, 0]],
    uncheck: (_, i) => [
      [brush(i), 0, 0, { rate: [0.92, 0.88, 0.96][i], long: 190, end: 120 }],
    ],
    select: (c, i) => [
      [rim(i), 0, -5, { rate: 1.1, long: 60 }],
      dead(c, "F5", 1, 0, { long: [120, 110, 130][i] }),
    ],
    slide: (_, i) => [
      [tick(i, 1), 0, 0, { rate: [1.05, 1.11, 1][i], long: 90, end: 60 }],
      [skin(i), 0, -11, { rate: 1.5, long: 50 }],
    ],
    "step-up": (c, i) => [
      [tick(i, 2), 0, -6, { rate: 1.1, long: 60 }],
      dead(c, "D5", 0, 0, { long: [100, 92, 108][i] }),
    ],
    "step-down": (c, i) => [
      [tick(i, 2), 0, -6, { rate: 0.9, long: 60 }],
      dead(c, "G4", 0, 0, { long: [110, 102, 118][i] }),
    ],

    key: (_, i) => [
      [brush(i * 2), 0, 0, { rate: [1.24, 1.3, 1.18][i], long: 90, end: 60 }],
    ],
    backspace: (_, i) => [
      [skin(i), 0, -1, { rate: [1.3, 1.36, 1.24][i], long: 70 }],
      [brush(i * 2 + 1), 50, -4, { rate: 1.05, long: 80, end: 50 }],
    ],
    enter: (c, i) => [
      [[rim(0), snap(3), rim(1)][i], 0, -4],
      pluck(c, ["Bb2", "Bb2", "F3"][i], 2, 0, {
        ...rings([330, 300, 360][i]),
        again: i === 1,
      }),
    ],

    // Bass notes on the way somewhere.
    tab: (c, i) => [
      pluck(c, "C3", 0, -2, { long: 130, end: 70, again: i === 1 }),
      pluck(c, "D3", [118, 126, 110][i], 0, { ...rings(260), again: i !== 1 }),
      [tick(i), [118, 126, 110][i], -8, { long: 60 }],
    ],
    next: (_, i) => [
      [
        sweep(i),
        0,
        0,
        { rate: [1.25, 1.1, 1.35][i], long: 260, end: 120, pan: [-0.2, 0.25] },
      ],
      [snap(i), 236, -8],
    ],
    back: (_, i) => [
      [
        sweep(i, 1),
        0,
        0,
        { rate: [0.95, 1, 0.88][i], long: 300, end: 160, pan: [0.25, -0.2] },
      ],
      [skin(i), 262, -8, { rate: 0.9 }],
    ],
    refresh: (c) => [
      [brush(0), 0, -4],
      [brush(1), 196, -5, { rate: 1.05 }],
      [brush(2), 310, -4],
      [snap(2), 505, -4],
      ...["F4", "A4", "C5", "E5"].map((high, k) =>
        vibe(
          c,
          high,
          [0, 196, 310, 505][k],
          0,
          k === 3 ? rings(900) : { long: 210, end: 110 },
        ),
      ),
    ],

    open: (c, i) => [
      [foot(i), 0, -7],
      ...four(
        c,
        [
          ["D4", "A4", "C5"],
          ["D4", "G4", "C5"],
          ["F4", "A4", "D5"],
        ][i],
        4,
        0,
        { ...rings([520, 480, 560][i]), roll: 24 },
      ),
    ],
    close: (c, i) => [
      ...four(
        c,
        [
          ["D4", "A4"],
          ["D4", "G4"],
          ["F4", "A4"],
        ][i],
        0,
        -2,
        { long: 120, end: 60, roll: 2 },
      ),
      [foot(i, 1), 104, 0, { rate: [0.94, 0.9, 0.98][i] }],
    ],
    expand: (c, i) =>
      ["G4", "A4", "C5", "D5", "F5"].map((high, k) =>
        dead(c, high, k * [46, 43, 49][i], -4 + k, k === 4 ? rings(260) : {}),
      ),
    collapse: (c, i) =>
      ["F5", "C5", ["G4", "F4", "A4"][i]].map((high, k) =>
        dead(c, high, k * [58, 54, 62][i], -k, { long: 100 + k * 20 }),
      ),
    dialog: (c) => [
      pluck(c, "Eb3", 0, -2, rings(800)),
      ...four(c, ["G4", "Bb4", "D5", "F5"], 60, 0, {
        ...rings(1500),
        roll: 30,
      }),
    ],

    lift: (c, i) => [
      [ice(i), 0, -3],
      vibe(c, "C6", 26, 0, rings([240, 220, 260][i])),
    ],
    drop: (_, i) => [
      [
        ["tom-1", "tom-2", "tom-1"][i],
        0,
        -3,
        { rate: [1.1, 1.1, 1][i], long: 200, end: 130 },
      ],
      [rim(i), 2, -4, { rate: 0.8 }],
      [ice(i, 3), 58, -9],
    ],
    add: (c) => [
      vibe(c, "Bb4", 0, -2, rings(800)),
      vibe(c, "F5", 148, -1, rings(800)),
      [snap(3), 148, -6],
    ],
    // The bass slides off, and the glass is empty.
    delete: (c) => [
      pluck(c, "G3", 0, 0, { long: 420, end: 200, bend: [1, 0.62] }),
      [sweep(1), 40, -7, { rate: 0.9, long: 380, end: 240 }],
      ["tom-2", 420, -3, { rate: 0.84 }],
      [ice(2), 500, -11],
    ],
    copy: (_, i) => [
      [snap(i, 1), 0, -1, { pan: -0.1 }],
      [snap(i, 1), [102, 96, 109][i], -3, { rate: 1.08, pan: 0.1 }],
    ],
    undo: (c) => [
      [brush(3), 0, -4, { back: true, long: 160, end: 20, hit: 1 }],
      ...["E5", "D5", "A4"].map((high, k) =>
        dead(c, high, 20 + k * 62, 0, k === 2 ? rings(240) : { long: 80 }),
      ),
    ],
    like: (c, i) => [
      ["glass-1", 0, -3, { rate: [1, 1.12, 0.94][i], long: 420, end: 300 }],
      ...four(
        c,
        [
          ["A4", "E5"],
          ["C5", "E5"],
          ["G4", "D5"],
        ][i],
        36,
        0,
        { ...rings(480), roll: 26 },
      ),
    ],

    // Two, five, one, in half a second.
    success: (c) => [
      pluck(c, "F2", 0, -1, { long: 220, end: 80 }),
      ...four(c, ["Eb4", "A4", "D5"], 0, -3, { long: 200, end: 80, roll: 3 }),
      pluck(c, "Bb2", 226, 0, rings(700)),
      ...four(c, ["D4", "A4", "C5", "F5"], 226, 0, rings(1500)),
      [snap(1), 226, -8],
    ],
    error: (c) => [
      pluck(c, "E3", 0, 0, { long: 210, end: 80 }),
      ...four(c, ["Bb3", "E4", "F4"], 0, -2, { long: 130, end: 60, roll: 0 }),
      pluck(c, "Eb3", 218, 1, { long: 460, end: 260, bend: [1, 0.86] }),
      ["tom-1", 218, -5, { rate: 0.86 }],
    ],
    warning: (c) =>
      [0, 206].flatMap((at, k) => [
        ["open-1", at, -3, { long: 120, end: 40 }],
        ...four(c, ["Ab4", "D5"], at, 0, {
          ...(k ? rings(620) : { long: 130, end: 60 }),
          roll: 2,
        }),
      ]),
    info: (c) => [
      vibe(c, "F5", 0, 0, rings(1400)),
      ["glass-1", 4, -9, { long: 700, end: 500 }],
    ],

    progress: (_, i) => [
      [tick(i), 0, 0, { long: 100, end: 60 }],
      [tick(i, 1), 132, -4, { rate: 1.08, long: 80, end: 50 }],
    ],
    complete: (c) => [
      ...["F2", "G2", "A2"].map((high, k) =>
        pluck(c, high, k * 146, -2, { long: 150, end: 60, again: k === 1 }),
      ),
      ...[0, 146, 292].map((at, k) => [tick(k), at, -11]),
      pluck(c, "Bb2", 452, 0, rings(900)),
      ...four(c, ["D4", "A4", "C5", "F5"], 452, 0, rings(1500)),
      ["open-2", 452, -14, { long: 700, end: 600 }],
    ],

    notify: (c) => [
      vibe(c, "C5", 0, -2, rings(1000)),
      vibe(c, "D5", 5, -4, rings(1000)),
      vibe(c, "G5", 178, 0, rings(1300)),
    ],
    send: (c) => [
      [sweep(0), 0, 0, { rate: 1.3, long: 240, end: 130, pan: [-0.1, 0.35] }],
      vibe(c, "A5", 168, -3, { ...rings(330), pan: 0.3 }),
    ],
    receive: (c) => [
      [snap(4), 0, -5, { pan: 0.2 }],
      ...four(c, ["E4", "B4"], 92, 0, { ...rings(520), roll: 14 }),
    ],

    lock: (c) => [
      ["lighter-2", 0, -4, { rate: 0.9 }],
      pluck(c, "F2", 120, 0, { long: 330, end: 200 }),
      ["tom-1", 122, -4, { rate: 0.9 }],
      [rim(0), 124, -6],
    ],
    unlock: (c) => [
      ["lighter-1", 0, -2, { rate: 1.1 }],
      pluck(c, "F3", 110, -2, rings(420)),
      ...four(c, ["A4", "E5", "G5"], 110, 0, { ...rings(1300), roll: 48 }),
    ],
    // A break, a hit off the beat, and the last chord.
    celebrate: (c) => [
      ...[0, 78, 156, 234, 312].map((at, k) => [
        k % 2 ? skin(k) : brush(k),
        at,
        -5 + k * 0.8,
      ]),
      ...c.chord("mallet", ["D4", "G4", "Bb4", "F5"], 392, 0, {
        long: 150,
        end: 60,
        wide: 0.4,
        roll: 3,
      }),
      pluck(c, "G2", 392, -1, { long: 180, end: 80 }),
      ["open-1", 392, -8, { long: 160, end: 50 }],
      ...c.chord("mallet", ["Eb4", "A4", "C5", "G5"], 640, 0, {
        long: 150,
        end: 60,
        wide: 0.4,
        roll: 3,
      }),
      pluck(c, "F2", 640, -1, { long: 180, end: 80 }),
      [snap(0), 780, -6],
      ...c.chord("mallet", ["D4", "F4", "A4", "C5", "F5"], 920, 1, {
        ...rings(1250),
        wide: 0.5,
        roll: 10,
      }),
      pluck(c, "Bb2", 920, 0, rings(900)),
      ["open-2", 920, -7, { long: 1100, end: 950 }],
    ],

    // A bass player who's looking for the next tune.
    thinking: (c, i) => [
      pluck(c, ["F3", "A3", "G3"][i], 0, 0, {
        long: 230,
        end: 150,
        again: i === 1,
      }),
      [tick(i), 2, -5, { long: 60 }],
    ],
    answer: (c) => [
      vibe(c, "D5", 0, -2, { long: 150, end: 80 }),
      vibe(c, "F5", 122, 0, rings(480)),
      pluck(c, "Bb2", 122, -5, rings(320)),
    ],
    "answer-done": (c) => [
      dead(c, "F5", 0, -2),
      ...four(c, ["D4", "A4"], 138, 0, { ...rings(560), roll: 10 }),
      [snap(5), 138, -9],
    ],
    stop: () => [
      ["foot-1", 0, 0, { rate: 0.88 }],
      ["skin-2", 2, -3, { rate: 0.8 }],
    ],
    suggestion: () => [["ice-2", 0, 0, { rate: 1.1, long: 90 }]],
    accept: (c) => [
      [snap(2), 0, 0],
      pluck(c, "Bb2", 2, -3, { long: 260, end: 160 }),
    ],

    "mic-on": (c) => [
      ["foot-2", 0, -3, { rate: 1.1 }],
      [sweep(0), 24, -9, { rate: 1.2, long: 180, end: 90 }],
      vibe(c, "E5", 96, 0, rings(380)),
    ],
    "mic-off": (c) => [
      dead(c, "E5", 0, 0),
      [foot(0), 84, -4, { rate: 0.86 }],
      [skin(1), 86, -7, { rate: 0.8 }],
    ],
    // Snaps on two and four.
    ring: (c) => [
      ...["F5", "D5", "C5", "D5", "F5", "G5", "F5"].map((high, k) =>
        vibe(
          c,
          high,
          [0, 210, 330, 540, 870, 990, 1200][k],
          0,
          k === 6 ? rings(800) : { long: 230, end: 120 },
        ),
      ),
      ...["Bb2", "F3", "G2", "Bb2"].map((high, k) =>
        pluck(c, high, [0, 330, 660, 1200][k], -3, rings(330)),
      ),
      ...[330, 990].map((at, k) => [snap(k), at, -5]),
    ],
    "call-start": (c) => [
      pluck(c, "Bb2", 0, -1, rings(500)),
      pluck(c, "F3", 190, -2, rings(500)),
      ...four(c, ["A4", "D5", "F5"], 380, 0, { ...rings(900), roll: 14 }),
    ],
    "call-end": (c) => [
      ...four(c, ["A4", "D5"], 0, -2, { long: 160, end: 70 }),
      pluck(c, "F3", 176, -1, { long: 200, end: 90 }),
      pluck(c, "Bb2", 366, 0, { long: 480, end: 320 }),
      ["foot-1", 560, -10],
    ],
    join: (c) => [
      [ice(1), 0, -4, { pan: -0.2 }],
      [ice(4), 74, -5, { pan: 0.15 }],
      vibe(c, "D5", 120, 0, rings(420)),
    ],
    leave: (c) => [
      vibe(c, "D5", 0, -1, { long: 180, end: 100 }),
      vibe(c, "Bb4", 116, -1, rings(300)),
      ["foot-2", 250, -8, { rate: 0.9 }],
    ],

    paid: (c) => [
      ["glass-1", 0, -1, { rate: 1.06, long: 800, end: 600 }],
      ["glass-1", 92, -4, { rate: 1.34, long: 700, end: 500 }],
      pluck(c, "Eb3", 210, -3, rings(600)),
      ...four(c, ["G4", "Bb4", "D5", "A5"], 210, 0, {
        ...rings(1400),
        roll: 22,
      }),
    ],
    declined: (c) => [
      [rim(0), 0, -3],
      ...four(c, ["E4", "Bb4"], 0, 0, { long: 120, end: 50, roll: 0 }),
      [rim(1), 172, -3],
      ...four(c, ["E4", "Bb4"], 172, 0, { long: 120, end: 50, roll: 0 }),
      pluck(c, "E2", 340, 0, { long: 380, end: 240 }),
    ],
    coupon: (c) => [
      [sweep(1), 0, -4, { rate: 1.3, long: 200, end: 60 }],
      [snap(3), 196, -2],
      ...four(c, ["C5", "E5", "G5"], 214, 0, { ...rings(950), roll: 40 }),
    ],

    swap: (_, i) => [
      [brush(i), 0, -1, { rate: 1.15, long: 80, end: 50, pan: -0.3 }],
      [
        brush(i, 3),
        [56, 50, 62][i],
        0,
        { rate: 1.02, long: 110, end: 70, pan: 0.3 },
      ],
    ],
    snap: (c) => [
      [snap(4), 0, 0, { rate: 1.1, long: 90 }],
      dead(c, "A5", 2, -4),
    ],
    refuse: (_, i) => [
      [skin(i), 0, 0, { rate: 0.78, long: 110 }],
      [skin(i, 1), 98, -1, { rate: 0.72, long: 130 }],
    ],
    group: (c) => [
      ...["D4", "A4", "C5"].map((high, k) => dead(c, high, k * 70, -3)),
      ...four(c, ["D4", "A4", "C5"], 222, 1, {
        ...rings(330),
        roll: 0,
        wide: 0.1,
      }),
      [rim(0), 222, -7],
    ],
    ungroup: (c) => [
      ...four(c, ["D4", "A4", "C5"], 0, 0, {
        long: 90,
        end: 50,
        roll: 0,
        wide: 0,
      }),
      ...[ice(0), ice(3), ice(5)].map((id, k) => [
        id,
        112 + k * 74,
        -2,
        { pan: [-0.15, 0, 0.15][k] },
      ]),
    ],
    "zoom-in": (c) =>
      ["F3", "C4", "F4"].flatMap((high, k) => [
        pluck(
          c,
          high,
          k * 78,
          -1 + k * 0.5,
          k === 2 ? rings(300) : { long: 100, end: 60 },
        ),
        [tick(k), k * 78, -6, { long: 50 }],
      ]),
    "zoom-out": (c) =>
      ["C5", "F4", "C4"].map((high, k) =>
        vibe(
          c,
          high,
          k * 72,
          -k * 0.5,
          k === 2 ? rings(330) : { long: 100, end: 60 },
        ),
      ),
    archive: () => [
      ["brush-3", 0, -4, { rate: 0.9 }],
      ["sweep-2", 30, -4, { long: 240, end: 60 }],
      ["tom-2", 270, 0, { rate: 0.8, long: 260 }],
    ],

    command: (c) => [
      [rim(1), 0, -3],
      ...four(c, ["G4", "C5", "F5"], 1, 0, { long: 220, end: 150, roll: 0 }),
    ],
    found: (c) => [
      [snap(0), 0, -5],
      ...four(c, ["F4", "C5"], 90, -2, { long: 130, end: 70, roll: 2 }),
      vibe(c, "E5", 196, 0, rings(420)),
    ],
    "not-found": (c) => [
      [ice(0), 0, -5],
      dead(c, "D5", 82, -1),
      dead(c, "Db5", 206, 0, { long: 230, end: 170 }),
      pluck(c, "G2", 206, -4, { long: 260, end: 160 }),
    ],
    filter: (_, i) => [
      ...[0, 60, 114, 162].map((at, k) => [
        tick(k),
        at,
        -5 + k,
        { rate: 0.95 + k * 0.05, long: 60, end: 40 },
      ]),
      [rim(i), 232, 0],
    ],
    sort: (c) =>
      ["Bb4", "C5", "D5", "F5"].flatMap((high, k) => [
        dead(c, high, k * 68, -1, {
          long: k === 3 ? 200 : 60,
          end: 40,
          pan: -0.3 + k * 0.2,
        }),
        [tick(k), k * 68, -10, { long: 50 }],
      ]),

    upload: (c) => [
      ["sweep-1", 0, -5, { rate: 1.1, bend: [0.9, 1.5], long: 330, end: 90 }],
      ...["D4", "G4", "C5", "F5"].map((high, k) =>
        vibe(
          c,
          high,
          k * 78,
          -3 + k,
          k === 3 ? rings(360) : { long: 110, end: 60 },
        ),
      ),
    ],
    download: (c) => [
      vibe(c, "C5", 0, -2, { long: 120, end: 60 }),
      vibe(c, "A4", 104, -1, { long: 120, end: 60 }),
      pluck(c, "Bb2", 212, 0, rings(420)),
      vibe(c, "D4", 212, 0, rings(420)),
      ["rim-1", 212, -5, { rate: 0.8 }],
    ],
    share: (c) => [
      [snap(5), 0, -3],
      vibe(c, "C5", 84, 0, { ...rings(420), pan: -0.45 }),
      vibe(c, "G5", 128, 0, { ...rings(420), pan: 0.45 }),
    ],

    digit: (c, i) => [
      dead(c, ["F4", "G4", "A4"][i], 0, 0, { long: 130 }),
      [skin(i), 0, -6, { rate: 1.2, long: 60 }],
    ],
    verified: (c) => [
      [snap(1), 0, -1],
      [snap(4), 164, -1],
      pluck(c, "Bb2", 328, -2, rings(700)),
      ...four(c, ["F4", "A4", "D5"], 328, 0, { ...rings(1300), roll: 12 }),
    ],
    "not-verified": (c) => [
      [snap(1), 0, -2],
      ["tom-1", 168, -1, { rate: 0.86, long: 240 }],
      pluck(c, "B2", 168, 0, { long: 280, end: 180 }),
    ],

    play: (c) => [
      ["foot-1", 0, -4],
      pluck(c, "F3", 86, 0, rings(330)),
      vibe(c, "A4", 86, -3, rings(400)),
    ],
    pause: (_, i) => [
      ["open-1", 0, -2, { long: 110, end: 30 }],
      [foot(i), 104, 0],
    ],
    record: (c) => [
      [rim(0), 0, -2],
      [rim(1), 150, -2],
      vibe(c, "Bb3", 300, 0, rings(330)),
    ],
    "record-stop": (c) => [
      vibe(c, "Bb3", 0, -2, { long: 110, end: 40 }),
      [rim(0), 104, 0, { rate: 0.9 }],
    ],
    shutter: () => [
      ["lighter-3", 0, 0, { rate: 1.2, long: 70 }],
      ["rim-1", 66, -2, { rate: 1.2, long: 80 }],
    ],
    "time-up": (c) =>
      [0, 1, 2].flatMap((k) => [
        vibe(c, "D5", k * 330, -1, { long: 220, end: 100 }),
        vibe(
          c,
          "A5",
          k * 330 + 110,
          0,
          k === 2 ? rings(1000) : { long: 190, end: 90 },
        ),
        [tick(k), k * 330, -10],
      ]),

    mention: (c) => [
      [snap(3), 0, -4],
      [snap(5), 104, -4],
      vibe(c, "E5", 210, 0, rings(1000)),
      vibe(c, "G5", 216, -4, rings(1000)),
    ],
    reaction: (c) => [
      ["ice-1", 0, -2, { rate: 1.1 }],
      vibe(c, "D6", 42, 0, rings(280)),
    ],
    goal: (c) => [
      ...["F4", "A4", "C5", "E5", "G5"].map((high, k) =>
        vibe(c, high, k * 84, -3 + k * 0.4, { long: 200, end: 110 }),
      ),
      ["skin-1", 336, -6],
      ["brush-2", 420, -5],
      pluck(c, "Bb2", 520, 0, rings(800)),
      ...c.chord("mallet", ["D4", "A4", "C5", "F5"], 520, 1, {
        ...rings(1500),
        wide: 0.45,
        roll: 12,
      }),
      ["open-1", 520, -11, { long: 900, end: 780 }],
    ],
    "level-up": (c) => [
      ...["Bb2", "C3", "D3", "Eb3", "E3"].map((high, k) =>
        pluck(c, high, k * 118, -1, { long: 130, end: 60, again: k % 2 === 1 }),
      ),
      ...[0, 1, 2, 3, 4].map((k) => [k % 2 ? snap(k) : tick(k), k * 118, -8]),
      pluck(c, "F3", 596, 0, rings(700)),
      ...four(c, ["A4", "C5", "E5", "G5"], 596, 0, {
        ...rings(1500),
        roll: 18,
      }),
    ],
  },
};
