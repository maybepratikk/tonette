import { contacts, PAIR, passing, ringing, type Sound } from "./engine";
import type { SoundId } from "./sounds";

// How loud and long a sound can be before it bothers people, and a quick way
// to tell from its settings.

/** How often a sound plays decides how long and loud it can be. */
const CONSTANT: SoundId[] = ["tick", "type", "step", "digit", "progress"];
const FREQUENT: SoundId[] = [
  "tap",
  "toggle",
  "select",
  "check",
  "open",
  "expand",
  "swipe",
  "lift",
  "drop",
  "copy",
  "undo",
  "send",
  "like",
  "count",
];

// Set by measuring the originals and every preset, which are just inside
// them at the volume they come with.
export const limits = {
  constant: { loud: -22, long: 0.25 },
  frequent: { loud: -18, long: 0.8 },
  rare: { loud: -13, long: 2 },
};
/** Quieter than this and nobody notices it. */
export const QUIET = -42;
/** How far under its limit a sharp sound has to stay. */
export const SHARP_UNDER = 4;

export const levelOf = (id: SoundId) =>
  CONSTANT.includes(id)
    ? limits.constant
    : FREQUENT.includes(id)
      ? limits.frequent
      : limits.rare;

const STEP = 0.01;
/** Decibels, from a power. */
const db = (power: number) => 10 * Math.log10(power + 1e-12);
/** The power of each wave at full level. */
const POWER = {
  sine: 0.5,
  triangle: 1 / 3,
  square: 1,
  sawtooth: 1 / 3,
  pulse: 0.25,
};
/** What reaches one ear of a sound in the middle. */
const CENTRE = 0.5;

/** How much power a filter leaves at one frequency, wherever its cutoff is. */
function passed({ filter, resonance }: Sound, cutoff: number, hz: number) {
  const at = hz / cutoff;
  if (filter === "none") return 1;
  if (filter === "bandpass") {
    const q = 0.7 + resonance / 2;
    return 1 / (1 + (q * (at - 1 / at)) ** 2);
  }
  const q = 10 ** (resonance / 20);
  const under = (1 - at ** 2) ** 2 + (at / q) ** 2;
  return (filter === "lowpass" ? 1 : at ** 4) / under;
}

/** The power, over a stretch of it, of something that fades from 1 to `end`. */
function fading(from: number, to: number, end: number, lasts: number) {
  const a = Math.max(from, 0);
  const b = Math.min(to, lasts);
  if (b <= a) return 0;
  const rate = (2 * Math.log(end)) / lasts;
  return (Math.exp(rate * b) - Math.exp(rate * a)) / rate;
}

/**
 * How loud a sound is and how long it's heard, worked out from its settings:
 * a few decibels off what `analyse` in check.ts hears, but quick enough for
 * every sound on every move of a slider. A room's tail comes and goes, so it's
 * taken at its loudest, or as it mostly is with `typical`.
 */
export function outline(s: Sound, typical = false) {
  const noteAt = (i: number) => (i * s.gap) / 1000;
  const attack = Math.max(s.attack, 0.5) / 1000;
  const hold = s.hold / 1000;
  const decay = Math.max(s.decay, 2) / 1000;
  const clickFor = Math.max(s.clickLength, 1) / 1000;
  const even = Math.min(Math.sqrt(8000 / s.clickTone), 5);
  const driven = 1 + s.drive * 24;

  const size = s.room > 0 ? s.roomSize : 0;
  const hits = contacts(s.clicks);
  const lasts =
    noteAt(s.notes - 1) +
    Math.max(attack + hold + decay, clickFor + hits[hits.length - 1]);
  const stepped = s.wave === "pulse" && s.material === "none";
  const powers = new Float64Array(Math.ceil((lasts + size) / STEP) + 1);
  let energy = 0;
  for (let note = 0; note < s.notes; note++) {
    const up = 2 ** ((note * s.interval) / 12);
    // Everything pitched: how high it is, its power, and how long it rings.
    const voices = [
      ...(s.material === "none"
        ? [{ times: 1, power: POWER[s.wave], lasts: 1, beats: 0 }]
        : ringing(s, s.pitch * up).map(({ times, beside, level, lasts }) => ({
            times,
            power: level ** 2 / 2,
            lasts,
            beats: beside ? (beside - times) * s.pitch * up : 0,
          }))),
      { times: 0.5, power: s.depth ** 2 / 2, lasts: 1, beats: 0 },
    ].filter(({ power }) => power > 0);
    const fadingOf = (from: number, to: number, lasts: number) => {
      if (!stepped)
        return fading(
          from,
          to,
          s.material === "none" ? 0.0002 / Math.max(s.tone, 0.001) : 0.0002,
          decay * lasts,
        );
      const left = (t: number) =>
        (1 - Math.min(Math.max(t / decay, 0), 1)) ** 3;
      return ((left(from) - left(to)) * decay) / 3;
    };
    // Noise through a band as wide as it is high, which narrows at the top.
    const click =
      (((s.click * even) ** 2 / 3) * ((1.57 * s.clickTone * up) / 22050)) /
      (1 + ((s.clickTone * up) / 8000) ** 2.5);
    const start = noteAt(note);
    for (let i = Math.floor(start / STEP); i * STEP < start + lasts; i++) {
      const t = (i + 0.5) * STEP - start;
      if (t < 0 || i >= powers.length) continue;
      // Either can be over within one step, so they're averaged over it.
      const from = Math.max(t - STEP / 2, 0);
      const to = t + STEP / 2;
      const top = attack + hold;
      const rising = Math.min(to, attack);
      const before =
        Math.max(rising ** 3 - from ** 3, 0) / (3 * attack ** 2) +
        Math.max(Math.min(to, top) - Math.max(from, attack), 0);
      let clicked = 0;
      hits.forEach((hit, n) => {
        const at = Math.min(Math.max((t - hit) / clickFor, 0), 1);
        clicked +=
          0.36 ** n *
          (s.swell > 0
            ? passing(s.swell, at) ** 4 *
              (0.4 + 0.9 * passing(s.swell, at)) *
              STEP
            : fading(from - hit, to - hit, 1e-4, clickFor));
      });
      const left = Math.max(1 - t / (attack + hold + decay), 0);
      const cutoff = s.cutoff * 2 ** (s.sweep * left);
      let toned = 0;
      for (const { times, power, lasts, beats } of voices)
        toned +=
          power *
          // A pair starts in step, and drifts in and out of it.
          (beats
            ? PAIR ** 2 +
              (1 - PAIR) ** 2 +
              2 * PAIR * (1 - PAIR) * Math.cos(2 * Math.PI * beats * t)
            : 1) *
          passed(s, cutoff, s.pitch * up * times) *
          (before + fadingOf(from - top, to - top, lasts));
      const fromTone = ((s.tone * 0.5) ** 2 * toned) / STEP;
      // Noise is wide: some gets past a filter that isn't where it is, but
      // little gets through two narrow ones.
      const through = passed(s, cutoff, s.clickTone * up);
      const fromClick =
        ((click * clicked) / STEP) *
        (s.filter === "bandpass" ? through * 0.6 : Math.sqrt(through));
      let power = fromTone + fromClick;
      if (s.drive > 0) {
        const x = Math.sqrt(power * 2);
        power =
          (Math.tanh(x * driven) * (1 - s.drive * 0.4)) ** 2 *
          (x * driven > 1 ? 0.8 : 0.5);
      }
      powers[i] += power;
      // A room makes more of a tone than of noise, and moving air is
      // somewhere between. Measured.
      energy +=
        (fromTone * (typical ? 2 : 4) + fromClick * (s.swell > 0 ? 1.5 : 0.6)) *
        STEP;
    }
  }

  if (size) {
    // The room holds on to what was played and lets it go over its length.
    const tail = (s.room * 1.5) ** 2 * energy;
    const from = lasts / 4;
    for (let i = 0; i < powers.length; i++) {
      const left = 1 - (i * STEP - from) / size;
      if (left > 0 && left <= 1) powers[i] += tail * left ** 6;
    }
  }

  let loudest = 0;
  let peak = 0;
  for (let i = 0; i < powers.length; i++) {
    let sum = 0;
    for (let j = i; j < i + 5; j++) sum += powers[j] ?? 0;
    loudest = Math.max(loudest, sum / 5);
    peak = Math.max(peak, powers[i]);
  }
  const last = powers.findLastIndex((power) => power > peak / 1000);
  return {
    loudness: db(loudest * CENTRE * s.volume ** 2),
    heardFor: (last + 1) * STEP,
  };
}

/** Whether much of a sound could be where ears are most sensitive. */
export function mayBeSharp(s: Sound) {
  const inside = (hz: number) => hz > 1800 && hz < 5200;
  if (s.tone > 0 && s.material !== "none") {
    let all = 0;
    let sharp = 0;
    for (const { times, level, lasts } of ringing(s, s.pitch)) {
      const energy = level ** 2 * lasts;
      all += energy;
      if (inside(s.pitch * times)) sharp += energy;
    }
    if (sharp > all * 0.45) return true;
    return s.click > s.tone * 0.4 && inside(s.clickTone);
  }
  const metal = s.metal > 0.4 ? s.ratio * s.pitch : 0;
  return (
    (s.tone > 0 &&
      [s.pitch, s.pitch + metal, Math.abs(s.pitch - metal)].some(inside)) ||
    (s.click > s.tone * 0.4 && inside(s.clickTone))
  );
}
