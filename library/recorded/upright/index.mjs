// A soft piano in a small room. A finger on a key is wood; what's said is said
// in chords, the way a pianist would: a question stays open, an answer comes
// home to F, and something that's off stops its strings.
import { pick } from "../pick.mjs";
import { rings } from "../rings.mjs";

const wood = pick("wood", 8);
const page = pick("page", 3);

/** One key, for as long as it's held. */
const key = (c, high, at = 0, level = 0, more = {}) =>
  c.note("felt", high, at, level, more);
/** One that's let go of at once: hardly a note. */
const dab = (c, high, at = 0, level = 0, more = {}) =>
  key(c, high, at, level, { long: 150, end: 115, ...more });
/** Several at once, a little spread and never quite together. */
const chord = (c, highs, at = 0, level = 0, more = {}) =>
  c.chord("felt", highs, at, level, { roll: 7, wide: 0.22, ...more });
/** With both hands. */
const grand = (c, highs, at = 0, level = 0, more = {}) =>
  c.chord("full", highs, at, level, { roll: 9, wide: 0.28, ...more });
/** One key after another. */
const line = (c, highs, step, level = 0, more = {}, from = 0) =>
  highs.map((high, k) =>
    key(c, high, from + (Array.isArray(step) ? step[k] : k * step), level, {
      ...more,
      ...(k === highs.length - 1 && more.last),
    }),
  );
const stopped = { long: 170, end: 90 };

export const upright = {
  id: "upright",
  name: "Upright",
  about: "A felt-soft piano, and the wood under its keys. Quiet and close.",
  suits: "journals, meditation, reading and portfolios",
  kind: "recorded",
  recorded: true,
  edge: -14,
  sounds: {
    hover: (_, i) => [
      [wood(i), 0, 0, { rate: [1.5, 1.62, 1.4][i], long: 80, end: 60 }],
    ],
    click: (c, i) => [[wood(i), 0, 0], dab(c, "F5", 3, -5)],
    press: (_, i) => [
      [wood(i, 4), 0, 0, { rate: [0.84, 0.88, 0.8][i] }],
      ["down-1", 2, -7, { rate: 1.3, long: 130 }],
    ],
    release: (_, i) => [
      [wood(i, 1), 0, 0, { rate: [1.34, 1.42, 1.28][i], long: 90, end: 60 }],
      ["up-2", 4, -7, { rate: 1.7, long: 110, end: 70 }],
    ],
    "double-click": (c, i) => [
      [wood(i), 0, -3],
      dab(c, "A5", 2, -3),
      [wood(i, 3), [112, 104, 118][i], -2],
      dab(c, "A5", [114, 106, 120][i], -1),
    ],
    "long-press": (c) => [
      [wood(4), 0, -3, { rate: 0.86 }],
      ...chord(c, ["F4", "C5"], 330, 0, rings(420)),
    ],

    // On is a string that's free to ring. Off is the same one, stopped.
    "toggle-on": (c, i) => [
      [wood(i), 0, -5],
      key(c, "C5", 3, 0, rings([620, 580, 640][i])),
    ],
    "toggle-off": (c, i) => [
      [wood(i, 2), 0, -4, { rate: 0.9 }],
      dab(c, "C5", 2, -1, { long: 120 }),
      ["up-1", 118, -4, { rate: [1.2, 1.26, 1.14][i], long: 170 }],
    ],
    check: (c, i) => [
      dab(c, "E5", 0, [-5, -7, -3][i], { long: 70, end: 40 }),
      c.note(
        i === 1 ? "full" : "felt",
        "F5",
        [44, 34, 54][i],
        0,
        rings([360, 300, 420][i]),
      ),
    ],
    uncheck: (c, i) => [
      [wood(i, 5), 0, -2, { rate: 0.8 }],
      dab(c, "D4", 3, 0, { long: [170, 160, 180][i] }),
    ],
    select: (c, i) => [
      [wood(i, 2), 0, -2, { rate: 1.06 }],
      dab(c, "A4", 2, -2),
    ],
    slide: (_, i) => [
      [wood(i), 0, 0, { rate: [1.3, 1.36, 1.25][i], long: 70, end: 50 }],
    ],
    "step-up": (c, i) => [
      [wood(i, 1), 0, -4, { rate: 1.12, long: 80 }],
      dab(c, "C6", 2, 0, { long: 110 }),
    ],
    "step-down": (c, i) => [
      [wood(i, 4), 0, -1, { rate: 0.94, long: 90 }],
      dab(c, "G4", 2, -2, { long: 110 }),
    ],

    key: (_, i) => [
      [
        wood(i * 2 + 1),
        0,
        0,
        { rate: [1.1, 1.18, 1.03][i], long: 120, end: 80 },
      ],
    ],
    backspace: (_, i) => [
      [wood(i * 2, 4), 0, 0, { rate: [0.84, 0.88, 0.8][i], long: 130 }],
      [wood(i, 1), 52, -8, { rate: 1.3, long: 70 }],
    ],
    enter: (c, i) => [
      [wood(i, 6), 0, -4],
      ...chord(c, ["F3", "C4"], 2, 0, {
        long: 300,
        end: 200,
        roll: [5, 8, 3][i],
      }),
    ],

    tab: (c, i) => [
      ...["F5", "G5", "A5"].map((high, k) =>
        dab(c, high, k * [44, 41, 47][i], -3 + k * 1.5, {
          long: 80 + k * 50,
          end: 60,
        }),
      ),
      [wood(i), 0, -7],
    ],
    next: (c, i) => [
      [page(i), 0, 0, { rate: 1.12, long: 380, end: 200, pan: [0.15, -0.1] }],
      [wood(i), 214, -9, { rate: 0.9 }],
    ],
    back: (c, i) => [
      [
        page(i, 1),
        0,
        0,
        { rate: 0.94, long: 420, end: 220, pan: [-0.1, 0.15] },
      ],
    ],
    // A turn: around the note, and back on it.
    refresh: (c) => [
      ...line(c, ["G4", "A4", "G4", "F4", "G4"], [0, 95, 180, 275, 400], -1, {
        ...rings(240),
        last: rings(900),
      }),
      ["down-1", 0, -9],
    ],

    open: (c, i) =>
      chord(c, ["F4", "C5", "G5"], 0, 0, {
        ...rings(600),
        roll: [38, 34, 42][i],
      }),
    close: (c, i) => [
      ...chord(c, ["F4", "C5"], 0, -3, { ...stopped, roll: 4 }),
      [`lid-${i + 1}`, 92, 0, { rate: 1.05, long: 230 }],
    ],
    // Two hands that move apart, and together again.
    expand: (c, i) =>
      [
        ["G4", "A4"],
        ["F4", "C5"],
        ["C4", "F5"],
      ].flatMap((both, k) =>
        chord(c, both, k * [88, 82, 94][i], -2 + k, {
          ...(k === 2 ? rings(420) : stopped),
          wide: 0.1 + k * 0.2,
          roll: 2,
        }),
      ),
    collapse: (c, i) =>
      [
        ["C4", "F5"],
        ["F4", "C5"],
        ["G4", "A4"],
      ].flatMap((both, k) =>
        chord(c, both, k * [78, 74, 82][i], -k, {
          long: 150,
          end: 90,
          wide: 0.5 - k * 0.2,
          roll: 2,
        }),
      ),
    dialog: (c) => [
      ["lid-2", 0, -9, { rate: 1.2 }],
      ...chord(c, ["Bb3", "F4", "C5", "D5"], 60, 0, {
        ...rings(1500),
        roll: 42,
      }),
    ],

    lift: (c, i) => [
      [wood(i, 1), 0, -6, { rate: 1.3 }],
      key(c, "E5", 14, 0, { ...rings([300, 280, 320][i]), soft: 6 }),
    ],
    drop: (c, i) => [
      ["down-2", 0, -2, { rate: [1.1, 1.16, 1.05][i], long: 190 }],
      dab(c, "F3", 0, 0, { long: 230, end: 170 }),
    ],
    add: (c) => [
      dab(c, "D5", 0, -4, { long: 80, end: 50 }),
      dab(c, "E5", 52, -3, { long: 80, end: 50 }),
      ...chord(c, ["F5", "C6"], 108, 0, { ...rings(950), roll: 14 }),
    ],
    // A chord that loses its notes, until the pedal comes up.
    delete: (c) => [
      key(c, "A4", 0, -1, { long: 150, end: 60 }),
      key(c, "F4", 6, -1, { long: 300, end: 60 }),
      key(c, "Db4", 12, 0, { long: 470, end: 70 }),
      ["up-1", 150, -9],
      ["up-2", 300, -8],
      ["up-1", 468, -3, { rate: 0.9 }],
    ],
    copy: (c, i) => [
      c.note(i === 1 ? "full" : "felt", "D5", 0, -1, {
        long: 160,
        end: 90,
        pan: -0.15,
      }),
      c.note(
        i === 2 ? "full" : "felt",
        "D6",
        [98, 88, 108][i],
        [-4, -2, -5][i],
        { ...rings(260), pan: 0.2 },
      ),
    ],
    undo: (c) =>
      line(c, ["A5", "G5", "E5", "C5"], [0, 46, 88, 126], 0, {
        long: 90,
        end: 60,
        last: rings(330),
      }),
    like: (c, i) => [
      key(c, "F4", 0, -4, rings(600)),
      key(c, "A5", [6, 3, 9][i], 0, rings(620)),
      c.note(i === 1 ? "full" : "felt", "C6", [78, 84, 70][i], -6, rings(480)),
    ],

    // An amen: from B flat home to F.
    success: (c) => [
      ...chord(c, ["D4", "F4", "Bb4"], 0, -2, { long: 260, end: 120 }),
      ...chord(c, ["C4", "F4", "A4", "F5"], 215, 0, {
        ...rings(1450),
        roll: 16,
      }),
    ],
    error: (c) => [
      ...chord(c, ["E3", "F3", "B3"], 0, 0, { long: 200, end: 70, roll: 0 }),
      ["up-1", 185, -9],
      ...chord(c, ["Eb3", "E3", "Bb3"], 240, 0, {
        long: 330,
        end: 170,
        roll: 0,
      }),
      ["up-2", 540, -10],
    ],
    warning: (c) =>
      [0, 210].flatMap((at) =>
        chord(c, ["B3", "F4", "B4"], at, at ? 0 : -1, {
          ...(at ? rings(700) : stopped),
          roll: 3,
        }),
      ),
    info: (c) => [
      key(c, "E4", 0, -5, rings(1200)),
      key(c, "E5", 8, 0, rings(1300)),
    ],

    progress: (c) => [
      [wood(3), 0, -3, { rate: 1.1, long: 80 }],
      dab(c, "D5", 2, 0, { long: 170, end: 130 }),
    ],
    complete: (c) => [
      ...chord(c, ["Bb3", "E4", "C5"], 0, -2, { long: 260, end: 90 }),
      ...chord(c, ["C4", "E4", "Bb4", "D5"], 230, -1, { long: 300, end: 110 }),
      ...grand(c, ["F3", "A4", "C5", "F5"], 500, 0, {
        ...rings(1500),
        roll: 26,
      }),
    ],

    notify: (c) => [
      key(c, "C5", 0, -2, rings(1100)),
      ...chord(c, ["F5", "A5"], 190, 0, { ...rings(1300), roll: 14 }),
    ],
    send: (c) =>
      line(c, ["C5", "D5", "F5", "G5", "C6"], [0, 42, 80, 114, 146], [0][0], {
        long: 70,
        end: 50,
        last: { ...rings(330), pan: 0.25 },
      }),
    receive: (c) => [
      ...line(c, ["C6", "G5"], 58, -4, { long: 80, end: 50, pan: 0.2 }),
      ...chord(c, ["C5", "E5"], 122, 0, { ...rings(480), roll: 5 }),
    ],

    lock: (c) => [
      ...chord(c, ["F3", "C4"], 0, -2, { long: 220, end: 110, roll: 4 }),
      ["lid-1", 190, 0, { rate: 0.94 }],
      ["down-1", 200, -5],
    ],
    unlock: (c) => [
      ["lid-3", 0, -4, { rate: 1.24, long: 120 }],
      ...chord(c, ["C4", "G4", "D5", "A5"], 90, 0, {
        ...rings(1300),
        roll: 56,
      }),
    ],
    celebrate: (c) => [
      ...["F3", "C4", "F4", "A4", "C5", "F5", "A5", "C6"].map((high, k) =>
        c.note(
          "full",
          high,
          c.faster(0, 560, 8, 0.8)[k],
          -5 + k * 0.6,
          rings(1100),
        ),
      ),
      ...[0, 1, 2, 3, 4, 5].map((k) =>
        c.note("full", k % 2 ? "D6" : "C6", 640 + k * 62, -5, {
          long: 90,
          end: 50,
        }),
      ),
      ...grand(c, ["F3", "C4", "A4", "C5", "F5", "F6"], 1040, 1, {
        ...rings(1150),
        roll: 11,
      }),
    ],

    // Someone who hums while they think: the next note is never the same.
    thinking: (c, i) => [
      dab(c, ["A4", "C5", "G4"][i], 0, 0, { long: 260, end: 220, soft: 5 }),
    ],
    answer: (c) => [
      key(c, "G4", 0, -3, { long: 170, end: 110 }),
      key(c, "A4", 130, 0, rings(480)),
    ],
    "answer-done": (c) => [
      key(c, "A4", 0, -2, { long: 180, end: 110 }),
      ...chord(c, ["F4", "C4"], 150, 0, { ...rings(560), roll: 10 }),
    ],
    stop: (c) => [
      ...chord(c, ["Eb4", "F4", "G4"], 0, 0, { long: 90, end: 40, roll: 0 }),
      ["up-1", 70, 0, { rate: 1.05, long: 220 }],
    ],
    suggestion: (c) => [dab(c, "C6", 0, 0, { long: 130, end: 110, soft: 4 })],
    accept: (c) => [
      [wood(0), 0, -6],
      ...chord(c, ["F4", "A4", "C5"], 2, 0, { long: 230, end: 140, roll: 2 }),
    ],

    // The pedal: the strings are open, and then they're not.
    "mic-on": (c) => [
      ["down-1", 0, -1, { rate: 1.2 }],
      ...chord(c, ["D5", "G5"], 74, -1, { ...rings(520), roll: 6 }),
    ],
    "mic-off": (c) => [
      ...chord(c, ["D5", "G5"], 0, -2, { long: 110, end: 60, roll: 2 }),
      ["up-2", 96, 0, { rate: 1.05 }],
    ],
    ring: (c) => [
      ...["C5", "F5", "A5", "F5", "C5", "F5", "Bb5", "F5"].map((high, k) =>
        key(c, high, k * 135, k % 4 ? -2 : 0, { long: 230, end: 150 }),
      ),
      ...["C5", "F5", "A5"].map((high, k) =>
        key(
          c,
          high,
          1080 + k * 135,
          0,
          k === 2 ? rings(720) : { long: 230, end: 150 },
        ),
      ),
      ...["F3", "D4", "F3"].map((high, k) =>
        key(c, high, k * 540, -3, rings(520)),
      ),
    ],
    "call-start": (c) => [
      ...chord(c, ["F3", "C4"], 0, -2, { ...rings(900), roll: 12 }),
      ...chord(c, ["C5", "F5"], 250, 0, { ...rings(900), roll: 12 }),
    ],
    "call-end": (c) => [
      ...chord(c, ["C5", "F5"], 0, -2, { long: 210, end: 90 }),
      ...chord(c, ["F3", "C4"], 220, 0, { long: 420, end: 260 }),
      ["up-1", 560, -8],
    ],
    join: (c) => [
      key(c, "F4", 0, -3, rings(650)),
      key(c, "A4", 125, 0, rings(560)),
    ],
    leave: (c) => [
      key(c, "A4", 0, 0, { long: 130, end: 60 }),
      key(c, "F4", 2, -1, rings(560)),
      ["up-2", 122, -10],
    ],

    paid: (c) => [
      ...line(c, ["C6", "F6"], 62, -4, { long: 90, end: 60, last: rings(500) }),
      ...chord(c, ["F4", "A4", "D5", "G5"], 170, 0, {
        ...rings(1500),
        roll: 20,
      }),
      key(c, "F3", 170, -4, rings(1200)),
    ],
    declined: (c) =>
      [0, 190].flatMap((at) => [
        ...chord(c, at ? ["Db4", "E4", "G4"] : ["E4", "G4", "Bb4"], at, 0, {
          long: at ? 260 : 110,
          end: at ? 170 : 40,
          roll: 0,
        }),
        ["up-1", at + (at ? 240 : 100), -9],
      ]),
    coupon: (c) => [
      ...[0, 1, 2, 3, 4, 5].map((k) =>
        key(c, k % 2 ? "Bb5" : "A5", k * 56, -4 + k * 0.5, {
          long: 80,
          end: 45,
        }),
      ),
      ...chord(c, ["F5", "A5", "C6"], 356, 0, { ...rings(900), roll: 10 }),
    ],

    swap: (c, i) => [
      dab(c, i % 2 ? "E5" : "A4", 0, -2, { long: 90, end: 60, pan: -0.25 }),
      dab(c, i % 2 ? "A4" : "E5", [48, 44, 53][i], 0, { long: 130, pan: 0.25 }),
    ],
    snap: (c) => [
      [wood(4), 0, 0, { rate: 1.16 }],
      ...chord(c, ["F5", "C6"], 1, -2, { long: 120, end: 90, roll: 0 }),
    ],
    refuse: (c) =>
      [0, 104].flatMap((at) => [
        [wood(at ? 5 : 1), at, -3, { rate: 0.8 }],
        ...chord(c, ["E4", "F4"], at, -1, { long: 80, end: 40, roll: 0 }),
      ]),
    group: (c) => [
      ...line(c, ["C5", "A4", "F4"], 66, -3, { long: 90, end: 50 }),
      ...chord(c, ["F4", "A4", "C5"], 214, 1, {
        long: 300,
        end: 210,
        roll: 0,
        wide: 0,
      }),
    ],
    ungroup: (c) => [
      ...chord(c, ["F4", "A4", "C5"], 0, 0, {
        long: 100,
        end: 50,
        roll: 0,
        wide: 0,
      }),
      ...["F4", "C5", "A4"].map((high, k) =>
        dab(c, high, 130 + k * 68, -2, { long: 160, pan: [-0.35, 0.35, 0][k] }),
      ),
    ],
    "zoom-in": (c) =>
      ["F4", "F5", "F6"].map((high, k) =>
        key(
          c,
          high,
          k * 62,
          -3 + k * 1.5,
          k === 2 ? rings(330) : { long: 110, end: 70 },
        ),
      ),
    "zoom-out": (c) =>
      ["C6", "C5", "C4"].map((high, k) =>
        key(
          c,
          high,
          k * 62,
          -2 + k,
          k === 2 ? rings(360) : { long: 90, end: 60 },
        ),
      ),
    archive: (c) => [
      ["page-2", 0, -3, { rate: 1.2, long: 230, end: 90 }],
      ["lid-1", 226, 0, { rate: 0.88 }],
      dab(c, "C4", 226, -7),
    ],

    command: (c) => [
      [wood(6), 0, -3, { rate: 0.94 }],
      ...chord(c, ["C4", "G4", "D5"], 1, 0, { long: 200, end: 140, roll: 0 }),
    ],
    // A held note that leans on the one beside it, until it's found.
    found: (c) => [
      key(c, "F4", 0, -4, rings(620)),
      key(c, "Bb4", 2, -1, { long: 160, end: 80 }),
      key(c, "A4", 150, 0, rings(500)),
    ],
    "not-found": (c) => [
      key(c, "F4", 0, -4, { long: 360, end: 130 }),
      key(c, "Bb4", 2, -1, { long: 170, end: 80 }),
      key(c, "B4", 165, 0, { long: 230, end: 130 }),
      ["up-1", 372, -11],
    ],
    filter: (c) =>
      ["A5", "G5", "E5", "C5", "A4"].map((high, k) =>
        dab(c, high, [0, 34, 74, 122, 180][k], -4 + k, {
          long: 60 + k * 26,
          end: 50,
        }),
      ),
    sort: (c) =>
      ["C5", "D5", "E5", "F5", "G5"].map((high, k) =>
        dab(c, high, k * 54, k === 4 ? 0 : -2, {
          long: k === 4 ? 230 : 62,
          end: k === 4 ? 180 : 30,
          pan: -0.3 + k * 0.15,
        }),
      ),

    upload: (c) =>
      ["C4", "F4", "A4", "C5", "F5"].map((high, k) =>
        key(
          c,
          high,
          c.faster(0, 270, 5, 0.75)[k],
          -7 + k * 1.8,
          k === 4 ? rings(400) : { long: 160, end: 110 },
        ),
      ),
    download: (c) => [
      ...["F5", "C5", "A4"].map((high, k) =>
        key(c, high, k * 66, -4 + k, { long: 120, end: 80 }),
      ),
      key(c, "F3", 206, 0, rings(500)),
      ["down-2", 206, -6],
    ],
    share: (c) => [
      key(c, "F4", 0, -1, { long: 330, end: 220 }),
      key(c, "C5", 112, -1, { ...rings(420), pan: -0.4 }),
      key(c, "A5", 142, -1, { ...rings(420), pan: 0.4 }),
    ],

    digit: (c, i) => [
      [wood(i, 3), 0, -7, { rate: 1.04 }],
      dab(c, ["C5", "D5", "E5"][i], 0, 0, { long: 140 }),
    ],
    // Suspended, and then let go of.
    verified: (c) => [
      ...chord(c, ["C4", "F4", "Bb4"], 0, -2, { long: 300, end: 120, roll: 5 }),
      key(c, "A4", 250, 0, rings(1200)),
      ...chord(c, ["F3", "F4", "C5"], 250, -2, { ...rings(1300), roll: 8 }),
    ],
    "not-verified": (c) => [
      ...chord(c, ["C4", "F4", "Bb4"], 0, -2, { long: 160, end: 60, roll: 3 }),
      ...chord(c, ["C4", "Gb4", "B4"], 200, 0, {
        long: 250,
        end: 150,
        roll: 0,
      }),
      ["up-1", 440, -10],
    ],

    play: (c) => [
      ["down-1", 0, -8, { rate: 1.2 }],
      key(c, "F4", 0, -2, rings(520)),
      key(c, "A5", 74, 0, rings(500)),
    ],
    pause: (c) => [
      key(c, "F4", 0, -2, { long: 120, end: 50 }),
      key(c, "A5", 3, -1, { long: 120, end: 50 }),
      ["up-1", 108, -2, { rate: 1.12, long: 200 }],
    ],
    record: (c) => [
      [wood(4), 0, -3, { rate: 0.8 }],
      key(c, "F3", 2, 0, rings(480)),
      key(c, "F5", 128, -5, rings(330)),
    ],
    "record-stop": (c) => [
      key(c, "F3", 0, 0, { long: 150, end: 60 }),
      ["lid-3", 116, -1, { rate: 1.1, long: 190 }],
    ],
    shutter: () => [
      [wood(1), 0, 0, { rate: 1.4, long: 60 }],
      ["lid-3", 62, -1, { rate: 1.34, long: 130 }],
    ],
    "time-up": (c) =>
      [0, 230, 460, 860].flatMap((at, k) =>
        chord(c, ["F5", "C6"], at, 0, {
          ...(k === 3 ? rings(1200) : { long: 190, end: 110 }),
          roll: 4,
        }),
      ),

    mention: (c) => [
      ...[0, 105].map((at) => key(c, "A5", at, -2, { long: 95, end: 50 })),
      key(c, "C6", 230, 0, rings(950)),
      key(c, "F5", 236, -5, rings(900)),
    ],
    reaction: (c) => [
      dab(c, "E6", 0, -5, { long: 50, end: 30 }),
      key(c, "F6", 36, 0, rings(300)),
      dab(c, "F5", 38, -5, { long: 200 }),
    ],
    goal: (c) => [
      ...[0, 120, 240].flatMap((at) =>
        c.chord("full", ["F4", "C5"], at, -3, {
          long: 110,
          end: 60,
          wide: 0.2,
        }),
      ),
      ...grand(c, ["Bb3", "F4", "D5"], 380, -1, { long: 330, end: 160 }),
      ...grand(c, ["F3", "C4", "A4", "C5", "F5"], 700, 1, {
        ...rings(1400),
        roll: 15,
      }),
    ],
    // Up a step, up a step, and then where it opens.
    "level-up": (c) =>
      [
        ["F4", "A4", "C5"],
        ["G4", "B4", "D5"],
        ["A4", "C#5", "E5"],
      ].flatMap((tones, k) => [
        ...grand(c, tones, k * 210, -2 + k, {
          ...(k === 2 ? rings(1500) : { long: 220, end: 90 }),
          roll: k === 2 ? 14 : 4,
        }),
        ...(k === 2
          ? line(c, ["A5", "C#6", "E6"], 70, -4, rings(900), 540)
          : []),
      ]),
  },
};
