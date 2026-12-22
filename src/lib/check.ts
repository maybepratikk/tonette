import type { Sound } from "./engine";
import { length } from "./engine";
import { controls, toPosition, toValue, type SliderControl } from "./controls";
import { levelOf, limits, QUIET, SHARP_UNDER } from "./limits";
import { render } from "./render";
import { soundIds, soundNames, type SoundId } from "./sounds";
import { nearestPitch } from "./tune";

// Listens to the finished audio instead of reading the settings, so it hears
// what people will: two sounds with different settings can still sound alike.

// Mixing these up means misreading what happened, so they have to be further
// apart than the rest.
const OPPOSITES: [SoundId, SoundId][] = [
  ["success", "failure"],
  ["success", "error"],
  ["success", "warning"],
  ["accept", "error"],
  ["error", "warning"],
  ["failure", "warning"],
  ["complete", "failure"],
  ["record", "stop"],
  ["connect", "disconnect"],
  ["answer", "hangup"],
  ["info", "warning"],
];

// Average difference in decibels, over what can be heard of either sound. The
// same sound a semitone higher is about 3.5 away, and two semitones about 7.
const ALIKE = 3.5;
const OPPOSITE_ALIKE = 6;
// The share of the energy where ears are most sensitive, 2 to 5 kHz.
const SHARP = 0.6;

const SIZE = 1024;
const RATE = 44100;
// Moments to listen at, in seconds, closer together at the start.
const MOMENTS = [
  0, 0.02, 0.045, 0.08, 0.12, 0.17, 0.24, 0.34, 0.48, 0.68, 0.95,
];
const BANDS = Array.from({ length: 25 }, (_, i) => 80 * 2 ** (i * 0.3));
const FLOOR = -50;

export interface Heard {
  /** The loudest 50 ms, in decibels below full scale. */
  loudness: number;
  /** Seconds until it has faded 30 dB below its loudest. */
  heardFor: number;
  /** Share of the energy in the band ears find sharpest. */
  sharpness: number;
  /** Level in each band at each moment, next to its own loudest. */
  shape: Float32Array;
}

const window = Float32Array.from(
  { length: SIZE },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE),
);

/** The power at each frequency, by a plain radix-2 FFT. */
function spectrum(samples: Float32Array, start: number) {
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);
  for (let i = 0, j = 0; i < SIZE; i++) {
    re[j] = (samples[start + i] ?? 0) * window[i];
    let bit = SIZE >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
  }
  for (let size = 2; size <= SIZE; size *= 2) {
    const half = size / 2;
    for (let k = 0; k < half; k++) {
      const angle = (-2 * Math.PI * k) / size;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (let a = k; a < SIZE; a += size) {
        const b = a + half;
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
  return re.subarray(0, SIZE / 2).map((r, i) => r * r + im[i] * im[i]);
}

export function analyse(samples: Float32Array): Heard {
  const db = (power: number) => 10 * Math.log10(power + 1e-12);
  const block = Math.round(RATE * 0.01);
  const powers: number[] = [];
  for (let at = 0; at < samples.length; at += block) {
    let sum = 0;
    for (let i = at; i < at + block; i++) sum += (samples[i] ?? 0) ** 2;
    powers.push(sum / block);
  }
  let loudest = 0;
  for (let i = 0; i < powers.length; i++) {
    let sum = 0;
    for (let j = i; j < i + 5; j++) sum += powers[j] ?? 0;
    loudest = Math.max(loudest, sum / 5);
  }
  const peak = Math.max(...powers);
  const last = powers.findLastIndex((power) => db(power) > db(peak) - 30);

  const bins = BANDS.map((from) => [
    Math.max(Math.round((from * SIZE) / RATE), 1),
    Math.round((from * 2 ** 0.3 * SIZE) / RATE),
  ]);
  let all = 0;
  let sharp = 0;
  const cells: number[] = [];
  for (const moment of MOMENTS) {
    const power = spectrum(samples, Math.round(moment * RATE));
    for (let i = 1; i < power.length; i++) {
      const hz = (i * RATE) / SIZE;
      all += power[i];
      if (hz >= 2000 && hz <= 5000) sharp += power[i];
    }
    for (const [from, to] of bins) {
      let sum = 0;
      for (let i = from; i < Math.max(to, from + 1); i++) sum += power[i] ?? 0;
      cells.push(db(sum));
    }
  }
  const top = Math.max(...cells);
  return {
    loudness: db(loudest),
    heardFor: (last + 1) * 0.01,
    sharpness: all ? sharp / all : 0,
    shape: Float32Array.from(cells, (cell) => Math.max(cell - top, FLOOR)),
  };
}

/** How differently two sounds are heard: 0 is the same. */
export function distance(a: Heard, b: Heard) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < a.shape.length; i++) {
    // Only where one of them is loud enough to notice.
    if (Math.max(a.shape[i], b.shape[i]) < -30) continue;
    sum += Math.min(Math.abs(a.shape[i] - b.shape[i]), 30);
    count++;
  }
  return count ? sum / count : 0;
}

const heard = new Map<string, Promise<Heard>>();
function listen(sound: Sound) {
  const key = JSON.stringify({ ...sound, vary: 0, pan: 0 });
  let result = heard.get(key);
  if (!result) {
    result = render({ ...sound, pan: 0 }).then((buffer) =>
      analyse(buffer.getChannelData(0)),
    );
    // Dragging a slider makes many that are never heard again.
    if (heard.size > 1000) heard.clear();
    heard.set(key, result);
  }
  return result;
}

export interface Problem {
  kind: "loud" | "quiet" | "long" | "sharp" | "alike";
  /** The one a fix changes, and what it's mixed up with. */
  id: SoundId;
  other?: SoundId;
  title: string;
  about: string;
  fix: (sounds: Record<SoundId, Sound>) => Promise<Partial<Sound>>;
}

const slider = (key: keyof Sound) => controls.get(key) as SliderControl;
const fit = (key: keyof Sound, value: number) =>
  toValue(slider(key), toPosition(slider(key), value));

/** The volume that keeps a sound under this many decibels. */
async function quieter(sound: Sound, limit: number) {
  let { volume } = sound;
  // The limiter bends loud sounds, so one step isn't always enough.
  for (let i = 0; i < 6; i++) {
    const over = (await listen({ ...sound, volume })).loudness - limit;
    if (over <= 0) break;
    volume = Math.floor(volume * 10 ** (-(over + 0.5) / 20) * 100) / 100;
  }
  return { volume };
}

/** Everything worth changing in a set, the most important first. */
export async function check(sounds: Record<SoundId, Sound>) {
  const results = Object.fromEntries(
    await Promise.all(
      soundIds.map(async (id) => [id, await listen(sounds[id])] as const),
    ),
  ) as Record<SoundId, Heard>;
  const problems: Problem[] = [];

  const alike = (a: SoundId, b: SoundId, limit: number) => {
    // One you can't hear isn't mixed up with anything. It's listed as quiet.
    if (Math.min(results[a].loudness, results[b].loudness) < QUIET) return;
    if (distance(results[a], results[b]) >= limit) return;
    problems.push({
      kind: "alike",
      id: b,
      other: a,
      title: `${soundNames[a]} and ${soundNames[b]}`,
      about:
        limit === OPPOSITE_ALIKE
          ? "Too alike for two things that mean the opposite."
          : "Hard to tell apart.",
      fix: async (now) => {
        // Moves it until it's clear of every sound, or as far as it can get.
        const others = await Promise.all(
          soundIds.filter((id) => id !== b).map((id) => listen(now[id])),
        );
        let best: Partial<Sound> = {};
        let bestScore = -1;
        for (const semitones of [4, -4, 7, -7, 10, -10, 14, -14]) {
          // To a note of the set's scale, so it still goes with the rest.
          const pitch = nearestPitch(
            { ...now[b], pitch: now[b].pitch * 2 ** (semitones / 12) },
            now.tap.pitch,
          );
          const times = pitch / now[b].pitch;
          const change = {
            pitch,
            clickTone: fit("clickTone", now[b].clickTone * times),
            cutoff: fit("cutoff", now[b].cutoff * times),
          };
          const moved = await listen({ ...now[b], ...change });
          const nearest = Math.min(...others.map((o) => distance(o, moved)));
          const apart = distance(await listen(now[a]), moved) - limit;
          const score = Math.min(nearest - ALIKE, apart);
          if (score > bestScore || !Object.keys(best).length) {
            best = change;
            bestScore = score;
          }
          if (score > 0.5) break;
        }
        return best;
      },
    });
  };
  for (const [a, b] of OPPOSITES) alike(a, b, OPPOSITE_ALIKE);

  for (const id of soundIds) {
    const { loudness, heardFor, sharpness } = results[id];
    const { loud, long } = levelOf(id);
    const often = levelOf(id) !== limits.rare;
    if (loudness > loud)
      problems.push({
        kind: "loud",
        id,
        title: soundNames[id],
        about: `${Math.ceil(loudness - loud)} dB too loud${often ? " for something heard this often" : ""}.`,
        fix: (now) => quieter(now[id], loud),
      });
    if (loudness < QUIET)
      problems.push({
        kind: "quiet",
        id,
        title: soundNames[id],
        about: "Too quiet to notice.",
        fix: async (now) => {
          // From a volume that can be heard, as nothing can be raised from 0.
          const from = Math.max(now[id].volume, 0.05);
          const under =
            QUIET + 6 - (await listen({ ...now[id], volume: from })).loudness;
          const volume = fit("volume", from * 10 ** (under / 20));
          if (volume < 1) return { volume };
          // Volume alone isn't enough: a filter or a faint tone holds it back.
          const tone = Math.max(now[id].tone, 0.6);
          return {
            ...(await quieter(
              { ...now[id], volume, tone, filter: "none" },
              QUIET + 6,
            )),
            tone,
            filter: "none",
          };
        },
      });
    if (heardFor > long)
      problems.push({
        kind: "long",
        id,
        title: soundNames[id],
        about: often
          ? `Rings for ${Math.round(heardFor * 1000)} ms, tiring by the fiftieth time.`
          : `Rings for ${heardFor.toFixed(1)} seconds.`,
        fix: async (now) => {
          let sound = now[id];
          for (let i = 0; i < 10; i++) {
            if ((await listen(sound)).heardFor <= long) break;
            sound = {
              ...sound,
              decay: fit("decay", sound.decay * 0.75),
              hold: fit("hold", sound.hold * 0.75),
              clickLength: fit("clickLength", sound.clickLength * 0.75),
              attack: fit("attack", sound.attack * 0.75),
              room: fit("room", sound.room * 0.6),
              echo: fit("echo", sound.echo * 0.6),
              // Half as long is still on the beat.
              gap: i < 5 ? sound.gap : fit("gap", now[id].gap / 2),
            };
          }
          const { decay, hold, clickLength, attack, room, echo, gap } = sound;
          return { decay, hold, clickLength, attack, room, echo, gap };
        },
      });
    // Sharp only tires you if you keep hearing it, and it isn't faint.
    if (often && sharpness > SHARP && loudness > loud - SHARP_UNDER)
      problems.push({
        kind: "sharp",
        id,
        title: soundNames[id],
        about: "Sharp, so it wears on you after a while.",
        fix: (now) => quieter(now[id], loud - SHARP_UNDER),
      });
  }

  soundIds.forEach((a, i) => {
    for (const b of soundIds.slice(i + 1))
      if (!OPPOSITES.some((pair) => pair.includes(a) && pair.includes(b)))
        alike(a, b, ALIKE);
  });
  return problems;
}

/** How long to wait before the second of two sounds, in milliseconds. */
export const pause = (sound: Sound) =>
  Math.min(length(sound) * 1000, 900) + 250;

/**
 * Works through every problem, looking again after each round of fixes.
 * Returns only the sounds it changed.
 */
export async function fixAll(sounds: Record<SoundId, Sound>) {
  let fixed = sounds;
  for (let round = 0; round < 4; round++) {
    const problems = await check(fixed);
    if (!problems.length) break;
    for (const { id, fix } of problems)
      fixed = { ...fixed, [id]: { ...fixed[id], ...(await fix(fixed)) } };
  }
  const changed: Partial<Record<SoundId, Sound>> = {};
  for (const id of soundIds)
    if (fixed[id] !== sounds[id]) changed[id] = fixed[id];
  return changed;
}
