import type { Sound } from "./engine";
import { fitTo as fit, ranges } from "./ranges";

// What makes the sounds one piece of music rather than 44 separate ones: their
// notes come from one scale and their timing from one beat, so any of them can
// follow any other.

// The major pentatonic, counted in semitones from Tap. No two of its notes
// clash, in whatever order they're played.
const SCALE = [0, 2, 4, 7, 9];

/** The shortest wait between two notes, in ms. The rest are multiples of it. */
export const BEAT = 40;

// How long a sound rings, in half beats: each is one and a half times the last
// or less, which is as near as ears tell lengths apart.
const LENGTHS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96];

// Add would land on the note Toggle has, and then Rate on the one Add has, and
// Undo where Redo has no higher note, so they start from this many semitones
// higher. Measured with `check` over the originals and every preset with a tone.
const ASIDE: Record<string, number> = { add: 2, rate: 5, undo: 2 };

const inScale = (semitone: number) =>
  SCALE.includes(((semitone % 12) + 12) % 12);

/** Whether every note is in the scale, played from this many semitones up. */
const fits = (from: number, notes: number, interval: number) =>
  Array.from({ length: notes }, (_, i) => from + i * interval).every(inScale);

/** The scale's notes, in semitones from Tap, which is 0. */
const noteAt = (i: number) =>
  12 * Math.floor(i / SCALE.length) +
  SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length];

/** Semitones to transpose a sound by, to play it this many notes higher. */
export function notesUp(sound: Sound, tap: number, notes: number) {
  const from = Math.round(above(sound.pitch, tap));
  let i = -20;
  while (noteAt(i) < from) i++;
  return noteAt(i + notes) - from;
}

/** Semitones to play a sound lower by, about a fourth, still on the scale. */
export function lower({ pitch, notes, interval }: Sound, tap: number) {
  const from = Math.round(above(pitch, tap));
  return [-5, -7, -4, -3].find((by) => fits(from + by, notes, interval)) ?? -12;
}

/** How far a pitch is above Tap's, in semitones. */
export const above = (pitch: number, tap: number) =>
  12 * Math.log2(pitch / tap);

type Tune = Pick<Sound, "pitch" | "notes" | "interval">;

const pitchAt = (tap: number, semitones: number) =>
  fit("pitch", tap * 2 ** (semitones / 12));

/** The pitch nearest a sound's own from which all its notes are in the scale. */
export function nearestPitch({ pitch, notes, interval }: Tune, tap: number) {
  const at = above(pitch, tap);
  const { min, max } = ranges.pitch;
  let best: number | undefined;
  for (let i = Math.floor(at) - 6; i <= at + 7; i++) {
    const hz = tap * 2 ** (i / 12);
    if (hz < min || hz > max || !fits(i, notes, interval)) continue;
    if (best === undefined || Math.abs(i - at) < Math.abs(best - at)) best = i;
  }
  return best === undefined ? pitch : pitchAt(tap, best);
}

/**
 * The interval nearest a sound's own that keeps its notes in the scale. One
 * that rises still rises, and one that falls still falls.
 */
export function nearestInterval({ pitch, notes, interval }: Tune, tap: number) {
  if (notes < 2 || interval === 0) return interval;
  const from = Math.round(above(pitch, tap));
  const way = Math.sign(interval);
  let best = 12 * way;
  for (let size = 1; size < 12; size++)
    if (
      fits(from, notes, size * way) &&
      Math.abs(size * way - interval) < Math.abs(best - interval)
    )
      best = size * way;
  return best;
}

/** The nearest pitch and interval of a sound that has several notes. */
function nearestTune(sound: Sound, tap: number) {
  if (sound.notes < 2 || sound.interval === 0)
    return { pitch: nearestPitch(sound, tap) };
  const at = above(sound.pitch, tap);
  let best = { pitch: sound.pitch, interval: sound.interval };
  let least = Infinity;
  const way = Math.sign(sound.interval);
  for (let size = 1; size <= 12; size++) {
    const interval = size * way;
    const pitch = nearestPitch({ ...sound, interval }, tap);
    if (!fits(Math.round(above(pitch, tap)), sound.notes, interval)) continue;
    const off =
      Math.abs(above(pitch, tap) - at) + Math.abs(interval - sound.interval);
    if (off < least) {
      least = off;
      best = { pitch, interval };
    }
  }
  return best;
}

/** The nearest wait on a beat this long. */
export const onBeat = (gap: number, beat = BEAT) =>
  fit("gap", Math.max(Math.round(gap / beat), 1) * beat);

/** The nearest length on a beat this long. */
export function inBeats(
  key: "decay" | "clickLength" | "hold",
  length: number,
  beat = BEAT,
) {
  if (length <= 0) return length;
  const off = (at: number) => Math.abs(Math.log((at * beat) / 2 / length));
  const nearest = LENGTHS.reduce((a, b) => (off(b) < off(a) ? b : a));
  return fit(key, (nearest * beat) / 2);
}

/** A set with its notes on one scale, in Tap's key, and its timing on one beat. */
export function tune<Id extends string>(
  sounds: Record<Id | "tap", Sound>,
): Record<Id | "tap", Sound> {
  const tap = sounds.tap.pitch;
  const tuned = { ...sounds };
  for (const id of Object.keys(sounds) as (Id | "tap")[]) {
    const sound = sounds[id];
    const pitch = sound.pitch * 2 ** ((ASIDE[id] ?? 0) / 12);
    tuned[id] = {
      ...sound,
      ...nearestTune({ ...sound, pitch }, tap),
      gap: onBeat(sound.gap),
      decay: inBeats("decay", sound.decay),
      hold: inBeats("hold", sound.hold),
      // Without a tone the noise is the whole sound, not the start of one.
      ...(sound.tone === 0 && {
        clickLength: inBeats("clickLength", sound.clickLength),
      }),
      ...(sound.echo > 0 && {
        echoTime: fit("echoTime", Math.round(sound.echoTime / BEAT) * BEAT),
      }),
    };
  }
  return tuned;
}
