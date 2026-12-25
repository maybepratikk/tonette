import type { Body, Echo, Hit, Slide, Thing } from "./model";

// What things are made of, as data, and what a touch is with each. Nothing here
// knows what a sound is for: that's in jobs.ts. Where a value comes from is in
// docs/realistic-sounds.md. The rest were set by measuring, and then judged by
// ear.

/** How a job touches something. Each material does it in its own way. */
export interface Touch {
  /** When, in milliseconds. */
  at?: number;
  /**
   * - `press`: down and up again, if it's something that comes back up
   * - `hit`: down, and it stays there
   * - `light`: it's only touched
   * - `slide`: one thing drawn over the other
   */
  how: "press" | "hit" | "light" | "slide";
  /** The note, in semitones above Tap. */
  note?: number;
  /** How hard, where 1 is a tap. */
  force?: number;
  /** How soft the thing is that touches it, where 1 is as usual. */
  soft?: number;
  /** How fast it dies away: under 1 it sings, over 1 it's held. */
  damped?: number;
  /** Without what it stands on, so that only the note is heard. */
  clear?: boolean;
  slide?: Slide;
}

export interface Material {
  name: string;
  /** What's around it. */
  near: readonly Echo[];
  /** The highest note that's still pleasant, in semitones above Tap. */
  highest: number;
  touch: (touch: Touch) => Hit[];
}

/** A desk under it and a wall behind. */
const DESK: readonly Echo[] = [
  [0.9, 0.3, 0],
  [2.7, 0.14, -0.5],
  [4.3, 0.11, 0.6],
  [7.9, 0.06, -0.7],
  [11.3, 0.045, 0.7],
];

/** The case of a keyboard: large, soft in the middle and stuffed. */
const CASE: Body = {
  pitch: 205,
  modes: [
    [1, 1],
    [1.93, 0.9],
    [2.84, 0.62],
    [4.1, 0.4],
    [5.7, 0.25],
  ],
  loss: 0.09,
  held: 70,
};

/** The cap you press, and the housing it lands in. */
const CAP: Body = {
  pitch: 1180,
  modes: [
    [1, 0.5],
    [1.62, 0.42],
    [2.31, 0.36],
    [3.2, 0.24],
  ],
  crowd: { from: 1900, to: 9500, count: 26, level: 0.3 },
  loss: 0.036,
  held: 150,
};

/** The same cap on its way up, with nothing under it. */
const LOOSE: Body = { ...CAP, pitch: 1420, loss: 0.055 };

/** The part of a key you hear a note in, for the jobs that have to say one. */
const REED: Body = {
  pitch: 590,
  modes: [
    [1, 1],
    [2.1, 0.3],
    [3.3, 0.16],
  ],
  loss: 0.012,
  held: 26,
};

/** What a slide is heard through: a surface with no pitch to speak of. */
const surface = (from: number, to: number, held: number): Body => ({
  pitch: from,
  modes: [
    [1, 0.5],
    [1.7, 0.4],
  ],
  crowd: { from: from * 1.4, to, count: 22, level: 0.4 },
  loss: 0.06,
  held,
});

const PLASTIC = surface(900, 9000, 320);

/** A slide on a surface, which hardly has a note. */
const slid = (body: Body, { at = 0, note = 0, force = 1, slide }: Touch) => [
  {
    at,
    body,
    force,
    contact: 1,
    up: note / 2,
    slide: slide ?? { lasts: 100, peak: 0.5 },
  },
];

/** A key of a good keyboard, with this cap. */
const keyOf = (name: string, CAP: Body): Material => ({
  name,
  near: DESK,
  highest: 14,
  touch(touch) {
    const { at = 0, how, note = 0, force = 1, soft = 1, damped = 1 } = touch;
    if (how === "slide") return slid(PLASTIC, touch);
    // The cap follows the note, and the case it's in only a little.
    const same = { up: note, damped };
    const under = { up: note / 3, damped };
    const cap = (
      at: number,
      much: number,
      contact: number,
      rattle?: number,
    ) => ({
      at,
      body: CAP,
      force: much * force,
      contact: contact * soft,
      ...(rattle && { rattle }),
      ...same,
    });
    if (how === "light") return [cap(at, 0.5, 0.15, 0.25)];
    const lands = how === "press" ? at + 5.5 : at;
    const down: Hit[] = [cap(lands, 0.8, 0.17, 0.35)];
    if (!touch.clear)
      down.unshift({
        at: lands,
        body: CASE,
        force: 0.42 * force,
        contact: 1.1 * soft,
        ...under,
      });
    // A note that has to be heard as one needs something that holds it.
    if (damped < 1)
      down.push({
        at: lands,
        body: REED,
        force: 0.5 * force,
        contact: 0.5 * soft,
        up: note,
        damped: damped * 2,
      });
    if (how === "hit") return down;
    return [
      cap(at, 0.14, 0.2),
      ...down,
      {
        at: at + 84,
        body: LOOSE,
        force: 0.34 * force,
        contact: 0.15 * soft,
        rattle: 0.25,
        ...same,
      },
      {
        at: at + 84,
        body: CASE,
        force: 0.07 * force,
        contact: 0.9 * soft,
        ...under,
      },
    ];
  },
});

const key = keyOf("Key", CAP);

/**
 * The same with a cap that loses as little as its plastic was measured to, so a
 * finger on it does the rest, and that's strongest where a key was: at 3 to 4
 * kHz.
 */
const keycap = keyOf("Keycap", {
  ...CAP,
  modes: [
    [1, 0.3],
    [1.62, 0.32],
    [2.31, 0.5],
    [2.86, 0.9],
    [3.4, 0.5],
  ],
  crowd: { from: 1900, to: 8500, count: 26, level: 0.17 },
  loss: 0.012,
  held: 230,
});

export const materials = { key, keycap };
export type MaterialId = keyof typeof materials;

/** What each sounds like when it's just tapped. */
const tapped = ({ touch, near }: Material): Thing => ({
  hits: touch({ how: "press" }),
  near,
  level: 1,
});
export const things = {
  key: tapped(key),
  keycap: tapped(keycap),
};
