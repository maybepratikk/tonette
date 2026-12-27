import { learn, type Sound } from "../engine";
import { thingFor } from "./jobs";
import { lasting, loudnessOf, strike, type Thing } from "./model";
import { comesAs } from "./sets";

// Plays the sounds that are named after something real. Working one out takes a
// few milliseconds, so the next time it's played is always made ahead.

const evened = new Map<string, number>();
/** A softer contact makes it rounder, not quieter: that's what volume is for. */
function touched(name: string, thing: Thing, softer: number): Thing {
  if (softer === 1) return thing;
  const key = `${name} ${softer}`;
  const hits = thing.hits.map((hit) => ({
    ...hit,
    contact: hit.contact * softer,
    // What's soft doesn't rattle.
    rattle: (hit.rattle ?? 0) / Math.max(softer, 1) ** 2,
  }));
  const heard = (thing: Thing) =>
    loudnessOf(strike(thing, { rate: 24000 })[0], 24000);
  let more = evened.get(key);
  if (more === undefined) {
    more = 10 ** ((heard(thing) - heard({ ...thing, hits })) / 20);
    evened.set(key, more);
  }
  return { ...thing, hits, level: thing.level * more };
}

/** What a sound's settings do to the real thing, from how it comes. */
function asSet(sound: Sound, transpose: number) {
  const found = comesAs(sound);
  if (!found) return undefined;
  const { id, material, from } = found;
  const up = transpose + 12 * Math.log2(sound.pitch / from.pitch);
  const longer = sound.decay / from.decay;
  const apart = sound.gap / from.gap;
  // Twice the contact is an octave less that rings.
  const softer = 2 ** ((from.strike - sound.strike) * 3.5);
  const thing = touched(sound.real!, thingFor(id, material), softer);
  const made: Thing = {
    ...thing,
    // The engine turns it up to the volume it comes with.
    level: thing.level / from.volume,
    hits: thing.hits.map((hit) => ({
      ...hit,
      at: hit.at * apart,
      up: (hit.up ?? 0) + up,
      damped: (hit.damped ?? 1) / longer,
      ...(hit.slide && {
        slide: { ...hit.slide, lasts: hit.slide.lasts * longer },
      }),
    })),
  };
  return { made, key: [sound.real, up, longer, apart, softer].join() };
}

interface Take {
  rate: number;
  sides: [Float32Array, Float32Array];
}
const ahead = new Map<string, Take>();
/** More than two whole sets. Moving a slider makes many that nobody plays. */
const MOST = 100;
// Most devices play at this rate, and the browser takes care of the rest.
let rate = 48000;

const take = (thing: Thing, at = rate): Take => ({
  rate: at,
  sides: strike(thing, { rate: at, random: Math.random }),
});

const waiting = new Map<string, Thing>();
let busy = false;
const soon = (then: () => void) =>
  typeof requestIdleCallback === "function"
    ? requestIdleCallback(then, { timeout: 2000 })
    : setTimeout(then, 30);

/** One at a time, whenever the page has nothing else to do. */
function work() {
  const [next] = waiting;
  busy = !!next;
  if (!next) return;
  const [key, thing] = next;
  waiting.delete(key);
  ahead.set(key, take(thing));
  for (const old of ahead.keys()) {
    if (ahead.size <= MOST) break;
    ahead.delete(old);
  }
  soon(work);
}

function makeAhead(key: string, thing: Thing) {
  if (ahead.has(key)) return;
  waiting.set(key, thing);
  if (!busy) {
    busy = true;
    soon(work);
  }
}

/** Has the engine play these as what they're named after, as soon as it can. */
export function prepare(sounds: Iterable<Partial<Sound> | undefined> = []) {
  learn({
    lasts(sound) {
      const found = asSet(sound, 0);
      return found && lasting(found.made);
    },
    play(ctx, sound, transpose) {
      const found = asSet(sound, transpose);
      if (!found) return undefined;
      const { key, made } = found;
      // A file or a drawing has to come out the same every time.
      const live = !("startRendering" in ctx);
      if (live) rate = ctx.sampleRate;
      const { sides, rate: at } =
        (live && ahead.get(key)) || take(made, ctx.sampleRate);
      if (live) {
        ahead.delete(key);
        makeAhead(key, made);
      }
      const buffer = ctx.createBuffer(2, sides[0].length, at);
      sides.forEach((side, i) => buffer.getChannelData(i).set(side));
      return buffer;
    },
  });
  // Others are left from before when a slider moves.
  waiting.clear();
  for (const sound of sounds) {
    const found = sound && asSet(sound as Sound, 0);
    if (found) makeAhead(found.key, found.made);
  }
}
