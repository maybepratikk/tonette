// A street band, coming round the corner. There isn't a note in it: what tells
// you something is the rhythm, and whose drum it is. An open hand is a yes, and
// a hand that stays on the skin is a no. The patterns are the ones the players
// know: the clave, the bell of a samba, the roll that brings everyone back in.
// Nobody's exactly on the beat, and the last two of every four come early.
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const quinto = pick("quinto", 3);
const conga = pick("conga", 3);
const tumba = pick("tumba", 3);
const palm = pick("palm", 6);
const high = pick("high", 3);
const low = pick("low", 3);
const dry = pick("dry", 4);
const dull = pick("dull", 3);
const cow = pick("cow", 3);
const shut = pick("cow-shut", 3);
const clave = pick("clave", 4);
const bead = pick("bead", 2);
const rub = pick("rub", 4);
const shake = pick("shake", 4);
const jingle = pick("jingle", 3);
const tap = pick("tap", 2);
const up = pick("agogo-high", 2);
const down = pick("agogo-low", 2);

/** A sixteenth, at 140 beats a minute. */
const S = 107;
/** What's played where there's an x, and a little louder where there's an X. */
const grid = (pattern, who, { from = 0, level = 0, step = S, ...more } = {}) =>
  [...pattern].flatMap((mark, k) =>
    mark === "."
      ? []
      : [
          [
            typeof who === "string" ? who : who(k),
            from + k * step - (k % 4 > 1 ? step * 0.07 : 0),
            level + (mark === "X" ? 2.5 : 0),
            more,
          ],
        ],
  );
/** A roll that ends on `to`: closer and louder until it's there. */
const roll = (c, to, count, ms, level = 0, who = dry, more = {}) =>
  c
    .faster(to - ms, to - 34, count, 0.86)
    .map((at, k) => [
      who(k),
      at,
      level - 5 + (5 * k) / count,
      { long: 80, end: 45, rate: 1 + 0.02 * (k % 2), ...more },
    ]);

export const carnival = {
  id: "carnival",
  name: "Carnival",
  about: "Congas, cowbells, shakers and a whistle. All rhythm, no tune.",
  suits: "sport, dance, travel and events",
  kind: "recorded",
  recorded: true,
  edge: -10,
  sounds: {
    hover: (_, i) => [
      [tap(i), 0, 0, { rate: [1.2, 1.28, 1.36][i], long: 45, end: 32 }],
      [bead(i), 0, -6, { long: 30 }],
    ],
    click: (_, i) => [
      [dry(i), 0, 0, { rate: [1.06, 1.1, 1.02][i], long: 95, end: 60 }],
    ],
    press: (_, i) => [
      [palm(i, 2), 0, 0, { rate: [1.16, 1.2, 1.3][i], long: 120, end: 80 }],
      [dull(i), 0, -5, { long: 70, end: 50 }],
    ],
    release: (_, i) => [
      [dry(i, 1), 0, 0, { rate: [1.5, 1.58, 1.42][i], long: 60, end: 42 }],
    ],
    "double-click": (_, i) => [
      [dull(i), 0, -2, { rate: 1.1, long: 80, end: 50 }],
      [dry(i, 1), [96, 90, 103][i], 0, { rate: 1.16, long: 95, end: 60 }],
    ],
    // Everyone waits for that one hit.
    "long-press": (c) => [
      ...roll(c, 390, 7, 390, -1),
      ["conga-1", 390, 0, rings(260)],
      ["high-1", 390, -3, rings(200)],
    ],

    // The hand's off the bell, or on it.
    "toggle-on": (_, i) => [
      [cow(i), 0, 0, { rate: [1.14, 1.18, 1.1][i], long: 210, end: 160 }],
      [dry(i), 0, -7, { long: 60 }],
    ],
    "toggle-off": (_, i) => [
      [shut(i), 0, 0, { rate: [0.92, 0.96, 0.66][i], long: 80, end: 50 }],
      [palm(i), 0, -3, { rate: 1.2, long: 100, end: 60 }],
    ],
    check: (_, i) => [
      [clave(i), 0, 0, { rate: [0.62, 0.65, 0.6][i], long: 100, end: 70 }],
    ],
    uncheck: (_, i) => [
      ["scrape-1", 0, 0, { bend: [1.7, 1], long: [130, 120, 142][i], end: 50 }],
      [dull(i), 0, -5, { long: 60 }],
    ],
    select: (_, i) => [
      [up(i), 0, 0, { rate: [1, 1.03, 0.97][i], long: 85, end: 60 }],
      [dry(i), 0, -6, { long: 60 }],
    ],
    slide: (_, i) => [
      [bead(i), 0, 0, { rate: [1, 1.12, 0.86][i], long: 34, end: 22 }],
      [tap(i), 0, -8, { rate: [1.4, 1.6, 1.5][i], long: 24 }],
    ],
    "step-up": (_, i) => [
      [high(i), 0, 0, { rate: [1.26, 1.3, 1.22][i], long: 85, end: 55 }],
    ],
    "step-down": (_, i) => [
      [low(i), 0, 0, { rate: [1.08, 1.11, 1.05][i], long: 90, end: 58 }],
      [dull(i), 0, -3, { rate: 1.1, long: 50 }],
      [tap(i), 0, -8, { long: 40 }],
    ],

    // The heel of a hand, and its fingertips.
    key: (_, i) => [
      [palm(i), 0, 0, { rate: [1.5, 1.56, 1.66][i], long: 70, end: 48 }],
      [tap(i), 0, -9, { rate: 1.1, long: 40 }],
    ],
    backspace: (_, i) => [
      [rub(i), 0, 0, { rate: [1.3, 1.4, 1.2][i], long: 70, end: 40 }],
      [palm(i, 4), 0, -2, { rate: 1.3, long: 70, end: 40 }],
    ],
    enter: (_, i) => [
      [conga(i), 0, 0, { rate: [1.16, 1.2, 1.12][i], long: 220, end: 170 }],
      [dry(i), 0, 0, { long: 70 }],
      [clave(i), 0, -8, { rate: 0.6, long: 60 }],
    ],

    tab: (_, i) => [
      [low(i), 0, -1, { rate: 1.1, long: 80, end: 50 }],
      [high(i), [80, 75, 86][i], 0, { rate: 1.05, long: 120, end: 85 }],
    ],
    next: (_, i) => [
      [
        rub(i),
        0,
        0,
        { rate: [1.06, 1.12, 1][i], long: 180, end: 70, pan: [-0.08, 0.1] },
      ],
      [quinto(i), 120, -5, { long: 120, end: 80 }],
    ],
    back: (_, i) => [
      [
        rub(i, 1),
        0,
        0,
        {
          bend: [1.15, 0.8],
          long: [180, 168, 194][i],
          end: 80,
          pan: [0.1, -0.08],
        },
      ],
      [tumba(i), 110, -5, { rate: 1.1, long: 130, end: 90 }],
    ],
    // Once round the bar.
    refresh: () => [
      ...grid("X.xXx.X.", shake, { level: -3 }),
      ...grid("x..x..x.", (k) => (k ? "high-1" : "low-1"), {
        long: 120,
        end: 80,
      }),
      ["conga-1", 8 * S, 1, rings(300)],
      ["cow-1", 8 * S, -4, rings(260)],
    ],

    open: (_, i) => [
      [quinto(i), 0, -1, { long: 130, end: 70 }],
      [conga(i), [92, 86, 99][i], 0, { rate: 1.02, long: 260, end: 190 }],
      [cow(i), [92, 86, 99][i], -7, { long: 180, end: 130 }],
    ],
    close: (_, i) => [
      [tumba(i), 0, -1, { long: 120, end: 60 }],
      [palm(i, 4), [92, 86, 99][i], 0, { rate: 1.1, long: 120, end: 70 }],
      [shut(i), [92, 86, 99][i], -8, { rate: 0.8 }],
    ],
    expand: (_, i) =>
      [tumba(i), conga(i), quinto(i), high(i)].map((id, k) => [
        id,
        k * [58, 54, 63][i],
        -2 + k * 0.7,
        k === 3 ? rings(190) : { long: 90, end: 50 },
      ]),
    collapse: (_, i) =>
      [high(i), quinto(i), conga(i), palm(i, 4)].map((id, k) => [
        id,
        k * [50, 46, 55][i],
        -1 + k * 0.3,
        { long: k === 3 ? 120 : 80, end: 48 },
      ]),
    dialog: () => [
      ["big-1", 0, 0, rings(600)],
      ["tumba-3", 0, -2, rings(400)],
      ["cow-2", 0, -4, rings(420)],
      ["rub-2", 60, -9, { long: 220, end: 120 }],
    ],

    lift: (_, i) => [
      [shake(i, 2), 0, 0, { rate: [1.3, 1.4, 1.2][i], long: 120, end: 70 }],
      [high(i), 40, -4, { rate: 1.36, long: 90, end: 60 }],
    ],
    drop: (_, i) => [
      [tumba(i), 0, 0, { rate: [1.06, 1.1, 1.02][i], long: 200, end: 150 }],
      [bead(i), 0, -7],
    ],
    add: () => [
      ["low-1", 0, -2, { long: 100, end: 60 }],
      ["high-1", S, -1, { long: 100, end: 60 }],
      ["cow-1", 2.94 * S, 0, rings(420)],
      ["conga-2", 2.94 * S, -2, rings(300)],
    ],
    delete: () => [
      ["scrape-2", 0, 0, { bend: [1.2, 0.8], long: 480, end: 60 }],
      ["tumba-3", 520, 1, { rate: 0.9, ...rings(320) }],
      ["palm-5", 520, -2],
    ],
    copy: (_, i) => [
      [quinto(i), 0, 0, { rate: 1.12, long: 90, end: 50 }],
      [dry(i), 0, -1, { long: 50 }],
      [quinto(i, 1), [S, 101, 114][i], -1, { rate: 1.16, long: 170, end: 120 }],
      [dry(i, 1), [S, 101, 114][i], -2, { long: 50 }],
    ],
    undo: (_, i) => [
      [
        "scrape-1",
        0,
        0,
        { bend: [1.7, 0.9], long: [190, 176, 206][i], end: 40 },
      ],
      [low(i), 196, 0, { rate: 1.1, long: 160, end: 110 }],
      [tap(i), 196, -6],
    ],
    like: (_, i) => [
      [up(i), 0, -1, { rate: 1.12, long: 90, end: 50 }],
      [down(i), [80, 75, 86][i], -2, { rate: 1.12, long: 90, end: 50 }],
      [up(i, 1), [160, 150, 172][i], 0, { rate: 1.12, long: 250, end: 190 }],
    ],

    // The roll that brings the whole band back in, on one.
    success: (c) => [
      ...roll(c, 330, 8, 330),
      ["cow-2", 330, 0, rings(520)],
      ["conga-1", 330, 0, rings(360)],
      ["big-1", 330, -3, rings(500)],
      ["jingle-1", 330, -6, rings(300)],
      ["high-2", 330 + 1.5 * S, -3, rings(200)],
      ["cow-1", 330 + 3 * S, -2, rings(420)],
    ],
    // Somebody lost the beat, and it all rattles to a stop.
    error: () => [
      ["low-1", 0, -1, { long: 90, end: 50 }],
      ["palm-5", 130, 0, { rate: 0.9 }],
      ["cow-shut-3", 130, -3, { rate: 0.6 }],
      ["rattle-1", 250, -2, { rate: 0.86, long: 560, end: 420 }],
      ["tumba-3", 250, 0, { rate: 0.86, long: 220, end: 150 }],
    ],
    // One whistle after another: get ready.
    warning: () => [
      ["whistle-1", 0, 0, { rate: 1.02, long: 130, end: 40 }],
      ["whistle-1", 190, 0, { rate: 1.02, long: 130, end: 40 }],
      ["whistle-1", 380, 1, { rate: 1.02, long: 280, end: 120 }],
      ...[0, 190, 380].map((at) => ["dull-1", at, -5]),
    ],
    info: () => [
      ["agogo-high-1", 0, 0, rings(420)],
      ["agogo-low-1", 1.5 * S, -1, rings(520)],
      ["bead-1", 0, -9],
      ["bead-2", 1.5 * S, -9],
    ],

    progress: () => [
      ["palm-1", 0, 0, { rate: 1.4, long: 70, end: 40 }],
      ["tap-1", 0, -6, { long: 50 }],
      ["tap-2", S, 0, { rate: 0.9, long: 60, end: 40 }],
    ],
    complete: (c) => [
      ...grid("X.x.xx.x", (k) => dry(k), { level: -2, long: 90, end: 55 }),
      ...grid("x...x...", "shake-1", { level: -7, long: 90 }),
      ...roll(c, 11 * S, 6, 270, 0, high),
      ["cow-low-1", 11 * S, 0, rings(600)],
      ["cow-2", 11 * S, -2, rings(600)],
      ["conga-1", 11 * S, 0, rings(360)],
      ["big-2", 11 * S, -3, rings(500)],
    ],

    // The bell of a samba: low, then the high one three times.
    notify: () => [
      ["agogo-low-1", 0, 0, { long: 210, end: 110 }],
      ["agogo-high-1", 2.93 * S, 0, { long: 120, end: 60 }],
      ["agogo-high-2", 3.95 * S, -1, { long: 180, end: 100 }],
      ["agogo-high-1", 5.93 * S, 0, rings(620)],
      ...grid("x..xx.x", bead, { level: -10 }),
    ],
    send: () => [
      ["scrape-1", 0, 0, { bend: [0.9, 1.4], long: 170, end: 50 }],
      ["high-1", 176, 0, { rate: 1.16, long: 170, end: 120, pan: 0.08 }],
    ],
    receive: () => [
      ["quinto-1", 0, -1, { long: 100, end: 60 }],
      ["tumba-1", S, 0, { long: 230, end: 170 }],
      ["cow-low-1", S, -5, rings(260)],
    ],

    lock: () => [
      ["clave-1", 0, -1, { rate: 0.62 }],
      ["clave-2", 1.94 * S, -1, { rate: 0.62 }],
      ["cow-shut-1", 3.9 * S, 0, { rate: 0.8 }],
      ["palm-5", 3.9 * S, 0],
    ],
    unlock: () => [
      ["cow-shut-1", 0, -1, { rate: 0.9 }],
      ["cow-1", 1.5 * S, 0, rings(380)],
      ["quinto-1", 1.5 * S, -2, rings(240)],
      ["high-1", 2.94 * S, -1, rings(260)],
    ],
    // The parade.
    celebrate: () => [
      ...grid("X.x.xx.x.x.x.xx.", (k) => dry(k), {
        level: -4,
        long: 80,
        end: 50,
      }),
      ...grid(
        "X..xx.XXX..xx.XX",
        (k) => ([3, 4, 11, 12].includes(k) ? up(k) : down(k)),
        { level: -4, long: 130, end: 70 },
      ),
      ...grid("xxxxxxxxxxxxxxxx", (k) => bead(k), { level: -12 }),
      ...grid("....X.......X...", "big-1", { level: -1, long: 330, end: 200 }),
      ...grid("X.......X.......", "tumba-1", { level: -4, long: 220 }),
      ...grid("....x.......x.xx", (k) => conga(k), {
        level: -3,
        long: 150,
        end: 90,
      }),
      ["whistle-1", 8 * S, -7, { long: 140, end: 40 }],
      ["cow-2", 16 * S, 0, rings(460)],
      ["conga-1", 16 * S, 1, rings(340)],
      ["big-2", 16 * S, 0, rings(460)],
      ["jingle-1", 16 * S, -3, rings(360)],
    ],

    thinking: (_, i) => [
      [palm(i, 2), 0, -1, { rate: [1.3, 1.36, 1.5][i], long: 80, end: 50 }],
      [tap(i), [S, 101, 114][i], -3, { rate: 0.9, long: 60 }],
      [bead(i), [S, 101, 114][i], -9],
    ],
    answer: () => [
      ["conga-1", 0, -1, { long: 120, end: 70 }],
      ["quinto-2", 0.94 * S, 0, { rate: 1.06, long: 130, end: 70 }],
      ["high-1", 2.4 * S, 0, rings(210)],
    ],
    "answer-done": () => [
      ["high-3", 0, -2, { long: 90, end: 50 }],
      ["high-1", S, -1, { long: 90, end: 50 }],
      ["tumba-1", 1.94 * S, 0, rings(260)],
      ["clave-1", 1.94 * S, -7, { rate: 0.62 }],
    ],
    stop: () => [
      ["palm-5", 0, 0, { rate: 1.06 }],
      ["cow-shut-3", 0, -3, { rate: 0.72 }],
    ],
    suggestion: () => [
      ["clave-4", 0, 0, { rate: 0.72, long: 90, end: 65, dark: 4 }],
    ],
    accept: () => [
      ["dry-1", 0, -2, { long: 70, end: 40 }],
      ["cow-1", 0.8 * S, 0, { rate: 1.2, ...rings(230) }],
    ],

    "mic-on": () => [
      ["shake-1", 0, -4, { rate: 1.2, long: 70 }],
      ["quinto-1", 74, 0, { rate: 1.12, long: 200, end: 150 }],
    ],
    "mic-off": () => [
      ["quinto-1", 0, -2, { rate: 1.16, long: 70, end: 40 }],
      ["dry-2", 0, -4, { long: 50 }],
      ["palm-4", 84, 0, { rate: 1.3 }],
      ["bead-1", 84, -7],
    ],
    ring: () =>
      [0, 8.6 * S].flatMap((from, n) => [
        ...grid("X..xx.xx", (k) => (k ? up(k) : "agogo-low-1"), {
          from,
          step: 100,
          long: 160,
          end: 90,
        }),
        ...grid("X...X...", "conga-1", {
          from,
          step: 100,
          level: -3,
          rate: 1.1,
          long: 150,
          end: 100,
        }),
        ...grid("x.x.x.x.", (k) => shake(k / 2), {
          from,
          step: 100,
          level: -10,
          long: 80,
        }),
        ...(n
          ? [
              ["agogo-low-1", from + 800, 0, rings(300)],
              ["conga-2", from + 800, -2, rings(240)],
            ]
          : []),
      ]),
    // Three, and the two that answer.
    "call-start": () => [
      ...grid("X..x..X", clave, { level: -1, rate: 0.62 }),
      ...grid("x..x", (k) => (k ? "conga-1" : "tumba-1"), {
        from: 3 * S,
        level: -4,
        long: 140,
      }),
      ["quinto-1", 8 * S, 0, rings(320)],
      ["cow-1", 8 * S, -4, rings(420)],
    ],
    "call-end": () => [
      ["cow-shut-1", 0, -1, { rate: 0.9 }],
      ["cow-shut-1", 1.94 * S, -1, { rate: 0.9 }],
      ["tumba-3", 3.94 * S, 0, { rate: 1, ...rings(320) }],
      ["palm-5", 3.94 * S, -3],
      ["cow-low-1", 3.94 * S, -5, rings(300)],
    ],
    join: () => [
      ["shake-3", 0, -5, { rate: 1.1, long: 130 }],
      ["low-1", 0.9 * S, -1, { long: 110, end: 70 }],
      ["high-1", 1.7 * S, 0, rings(220)],
    ],
    leave: () => [
      ["high-1", 0, -1, { long: 100, end: 60 }],
      ["low-1", 0.8 * S, 0, { long: 150, end: 100 }],
      ["shake-4", 1.6 * S, -8, { rate: 1, long: 160, end: 110 }],
    ],

    // There's a hat going round.
    paid: () => [
      ["jingle-2", 0, -1, rings(260)],
      ["jingle-1", S, -2, { rate: 1.08, ...rings(260) }],
      ["cow-1", 2.4 * S, -1, { rate: 1.12, long: 160, end: 90 }],
      ["cow-1", 3.9 * S, 0, { rate: 1.12, ...rings(560) }],
      ["conga-1", 3.9 * S, 0, rings(340)],
      ["jingle-3", 3.9 * S, -5, rings(320)],
    ],
    // One long whistle, and the band stops.
    declined: () => [
      ["whistle-2", 0, 0, { bend: [1, 0.84], long: 420, end: 60 }],
      ["palm-5", 480, 0, { rate: 0.96 }],
      ["cow-shut-3", 480, -2, { rate: 0.6 }],
      ["dull-1", 480, -3],
    ],
    coupon: () => [
      ["rub-1", 0, -3, { rate: 1.2, long: 120 }],
      ["rub-2", 1.1 * S, -3, { rate: 1.3, long: 120 }],
      ["jingle-1", 2.3 * S, -2, rings(300)],
      ["agogo-high-1", 2.3 * S, 0, { rate: 1.12, ...rings(560) }],
    ],

    swap: (_, i) => [
      [low(i), 0, 0, { long: 70, end: 40, pan: -0.14 }],
      [
        high(i),
        [62, 57, 68][i],
        0,
        { rate: 1.08, long: 90, end: 60, pan: 0.14 },
      ],
    ],
    snap: () => [
      ["clave-3", 0, 0, { rate: 0.7, long: 70, end: 45 }],
      ["dry-2", 0, -2, { rate: 1.2, long: 60 }],
    ],
    refuse: () => [
      ["cow-shut-3", 0, 0, { rate: 0.62, long: 90, end: 50 }],
      ["cow-shut-3", 118, 0, { rate: 0.58, long: 120, end: 70 }],
      ["palm-5", 118, -3],
    ],
    group: () => [
      ["high-1", 0, -2, { long: 70, end: 40 }],
      ["quinto-1", 0.7 * S, -2, { long: 80, end: 45 }],
      ["conga-1", 1.4 * S, -1, { long: 80, end: 45 }],
      ["palm-6", 2.2 * S, 0, { rate: 1.1 }],
      ["cow-shut-1", 2.2 * S, -5, { rate: 0.8 }],
    ],
    ungroup: () => [
      ["cow-shut-1", 0, 0, { rate: 0.94 }],
      ["conga-1", 0.9 * S, -1, { long: 90, end: 50, pan: -0.14 }],
      ["high-1", 1.6 * S, -1, { long: 90, end: 50, pan: 0.14 }],
      ["quinto-1", 2.3 * S, 0, rings(190)],
    ],
    "zoom-in": () => [
      ["scrape-2", 0, 0, { bend: [0.9, 1.7], long: 320, end: 40 }],
      ["high-2", 326, -2, { rate: 1.2, long: 130, end: 90 }],
    ],
    "zoom-out": () => [
      ["scrape-2", 0, 0, { bend: [1.6, 0.8], long: 320, end: 60 }],
      ["low-2", 322, -3, { rate: 0.9, long: 130, end: 90 }],
    ],
    archive: () => [
      ["rub-3", 0, -3, { rate: 0.9, long: 210, end: 80 }],
      ["tumba-2", 216, -1, { long: 110, end: 60 }],
      ["palm-6", 216, 0],
    ],

    command: () => [
      ["clave-2", 0, -1, { rate: 0.66, long: 80 }],
      ["quinto-1", 0, 0, { rate: 1.1, long: 170, end: 120 }],
    ],
    found: () => [
      ["bead-1", 0, -3],
      ["bead-2", 0.8 * S, -3],
      ["agogo-high-1", 1.8 * S, 0, rings(420)],
      ["dry-1", 1.8 * S, -5],
    ],
    "not-found": () => [
      ["bead-1", 0, -1],
      ["bead-2", 0.8 * S, -1],
      ["dull-1", 1.8 * S, -2, { rate: 0.86 }],
      ["palm-5", 1.8 * S, 0, { rate: 0.96 }],
    ],
    filter: () => [
      ...grid("x.x.x", (k) => shake(k / 2), {
        step: 58,
        level: -1,
        rate: 1.2,
        long: 80,
        end: 45,
      }),
      ["dry-1", 350, 0, { rate: 1.1 }],
    ],
    sort: () =>
      ["high-1", "low-1", "quinto-1", "tumba-1"].map((id, k) => [
        id,
        k * 74,
        k === 3 ? 0 : -1,
        {
          long: k === 3 ? 170 : 80,
          end: k === 3 ? 120 : 45,
          pan: -0.12 + k * 0.08,
        },
      ]),

    upload: () =>
      ["tumba-1", "conga-1", "quinto-1", "low-1", "high-1"].map((id, k) => [
        id,
        k * 72,
        -2 + k * 0.5,
        k === 4 ? rings(200) : { long: 85, end: 48 },
      ]),
    download: () => [
      ...["high-1", "low-1", "conga-1"].map((id, k) => [
        id,
        k * 78,
        -2,
        { long: 85, end: 48 },
      ]),
      ["big-2", 246, 0, rings(360)],
      ["tumba-1", 246, -1, rings(260)],
    ],
    share: () => [
      ["conga-1", 0, 0, { long: 100, end: 60 }],
      ["high-1", 0.8 * S, 0, { long: 110, end: 70, pan: -0.15 }],
      ["agogo-high-1", 1.6 * S, 0, { ...rings(360), pan: 0.15 }],
    ],

    digit: (_, i) => [
      [quinto(i), 0, 0, { rate: [1.2, 1.24, 1.16][i], long: 80, end: 55 }],
      [tap(i), 0, -5, { rate: 1.2, long: 40 }],
    ],
    verified: (c) => [
      ["clave-1", 0, -1, { rate: 0.66 }],
      ["clave-2", S, -1, { rate: 0.66 }],
      ...roll(c, 3.4 * S, 5, 170, 0, high),
      ["cow-2", 3.4 * S, 0, { rate: 1.12, ...rings(640) }],
      ["quinto-1", 3.4 * S, 0, rings(320)],
      ["jingle-1", 3.4 * S, -7, rings(260)],
    ],
    "not-verified": () => [
      ["clave-1", 0, -1, { rate: 0.6 }],
      ["cow-shut-3", 1.2 * S, 0, { rate: 0.66 }],
      ["palm-6", 1.2 * S, 0, { rate: 0.96 }],
    ],

    play: () => [
      ["shake-1", 0, -3, { rate: 1.1, long: 80 }],
      ["conga-1", 0.94 * S, 0, { long: 150, end: 90 }],
      ["shake-2", 1.94 * S, -7, { rate: 1.2, long: 80 }],
      ["quinto-1", 2.92 * S, -2, rings(190)],
    ],
    pause: () => [
      ["conga-1", 0, 0, { rate: 1.12, long: 60, end: 26 }],
      ["dry-1", 0, -2, { long: 40, end: 20 }],
      ["palm-3", 40, -2, { rate: 1.3 }],
      ["cow-shut-1", 40, -7, { rate: 0.8 }],
    ],
    record: () => [
      ["palm-4", 0, -4, { rate: 1.2 }],
      ["whistle-1", 60, 0, { rate: 0.94, long: 130, end: 50, dark: 5 }],
    ],
    "record-stop": () => [
      ["quinto-1", 0, -1, { long: 80, end: 40 }],
      ["palm-6", S, 0, { rate: 1.05 }],
      ["bead-1", S, -7],
    ],
    shutter: () => [
      ["clave-1", 0, 0, { rate: 0.8, long: 50, end: 30 }],
      ["rub-3", 46, -2, { rate: 1.5, long: 90, end: 50 }],
    ],
    "time-up": () => [
      ["whistle-1", 0, 0, { long: 190, end: 50 }],
      ["whistle-1", 3 * S, 0, { long: 190, end: 50 }],
      ["whistle-2", 6 * S, 1, { long: 760, end: 260 }],
      ...[0, 3, 6].map((at) => ["conga-1", at * S, -2, rings(260)]),
      ["big-1", 6 * S, -2, rings(500)],
    ],

    mention: () => [
      ["agogo-high-1", 0, 0, { rate: 1.12, long: 90, end: 50 }],
      ["agogo-high-2", 0.95 * S, 0, { rate: 1.12, long: 90, end: 50 }],
      ["agogo-low-1", 1.94 * S, -1, { rate: 1.12, long: 100, end: 60 }],
      ["agogo-high-1", 3.4 * S, 0, { rate: 1.12, ...rings(560) }],
    ],
    reaction: () => [
      ["high-1", 0, 0, { rate: 1.3, long: 100, end: 70 }],
      ["jingle-3", 30, -6, { rate: 1.2, ...rings(200) }],
    ],
    // What the whole stadium claps.
    goal: () => [
      ...grid("X.X.xxX.xxxX.xX", (k) => (k % 2 ? conga(k) : low(k)), {
        step: 104,
        level: -1,
        long: 120,
        end: 70,
      }),
      ...grid("X.X.xxX.xxxX.xX", (k) => jingle(k), {
        step: 104,
        level: -9,
        long: 110,
        end: 70,
      }),
      ["big-1", 14 * 104, 0, rings(500)],
      ["cow-2", 14 * 104, -1, rings(560)],
      ["whistle-2", 15.4 * 104, -5, { long: 420, end: 200 }],
    ],
    "level-up": (c) => [
      ...[
        "tumba-1",
        "conga-1",
        "quinto-1",
        "low-1",
        "high-1",
        "cow-low-1",
        "cow-1",
      ].map((id, k) => [id, k * S, -2 + k * 0.2, { long: 130, end: 70 }]),
      ...roll(c, 10 * S, 8, 320, 0, high),
      ["agogo-high-1", 10 * S, 0, rings(700)],
      ["agogo-low-1", 10 * S, -2, rings(700)],
      ["conga-1", 10 * S, 0, rings(360)],
      ["big-1", 10 * S, -2, rings(500)],
    ],
  },
};
