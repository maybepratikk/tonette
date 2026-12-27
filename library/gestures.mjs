import { blown, rubbed } from "./studio.mjs";

// What the hands of every set have in common (`hands` in each of the sets).

const steps = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** The name of the note `by` half steps from this one. */
export function shifted(name, by) {
  if (!by) return name;
  const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/);
  const at = steps[letter] + (sharp ? 1 : 0) + 12 * octave + Math.round(by);
  return names[at % 12] + Math.floor(at / 12);
}

/** The pitches something goes through on its way up, down, or only past. */
export const way = (up, base = 1) =>
  (up > 0
    ? [
        [0, 900],
        [0.7, 3600],
        [1, 2900],
      ]
    : up < 0
      ? [
          [0, 3400],
          [0.35, 2600],
          [1, 800],
        ]
      : [
          [0, 1200],
          [0.5, 3000],
          [1, 1300],
        ]
  ).map(([share, hz]) => [share, hz * base]);

/** How fast a hand goes: it ends fast on its way up, and slows on its way down. */
export const pace = (up) =>
  up > 0
    ? [
        [0, 0.2],
        [0.75, 1],
        [1, 0.7],
      ]
    : up < 0
      ? [
          [0, 0.7],
          [0.25, 1],
          [1, 0.2],
        ]
      : [
          [0, 0.25],
          [0.5, 1],
          [1, 0.25],
        ];

/** A hand over something that has no gesture of its own for moving. */
export const over =
  (body, { bright = 1, level: much = 0.5 } = {}) =>
  (t, at, len, { level = 1, up = 0, pan = 0, to = pan } = {}) =>
    t
      .scrape({
        at,
        len,
        speed: rubbed(way(up, bright), 0.3, 0.55),
        grain: 0.3,
        level: level * much * 0.5,
        body,
        sings: 0.6,
        air: 0.6,
        pan,
        to,
      })
      .whoosh({
        at,
        len,
        speed: blown(way(up, bright * 0.8), 2, 0.55),
        thick: 2,
        q: 1,
        gusts: 0.15,
        level: level * much,
        pan,
        to,
        send: 0.4,
      });

/**
 * Notes one after another, each a little harder than the last, on whatever
 * `strike` plays. `usual` is how soon they stop, unless a run says otherwise.
 */
export const inTurn =
  (strike, usual) =>
  (t, at, names, gap, { from = 0, to = 0, damp = usual } = {}) =>
    names.forEach((name, i) =>
      strike(t, at + i * gap, name, {
        force: 0.6 + (0.35 * i) / names.length,
        damp,
        pan: from + ((to - from) * i) / Math.max(names.length - 1, 1),
      }),
    );
