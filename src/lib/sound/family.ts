import { controls } from "./controls";
import { unnamed, type Sound } from "./engine";
import { applyMoves, moveTo, type Moves, type Sounds } from "./match";
import {
  applyEdits,
  editBetween,
  familyValue,
  withValues,
  type Mix,
  type SoundEdits,
} from "./set";
import { soundIds, type SoundId } from "./sounds";
import { traits } from "./traits";
import { BEAT, nearestInterval, nearestPitch, onBeat } from "./tune";

// Every setting of every sound is linked: changing it on one changes it on
// all of them, each from where it is, so they stay one family. A setting can be
// detached on a single sound, and then only its own slider moves it.

type Key = keyof Sound;
type Value = Sound[Key];

/** What the linked changes did to the set. */
export interface Links {
  /** Amounts move by the same distance or share. */
  moves: Moves;
  /**
   * Choices and the tune have no in-between, so the sounds that came with the
   * same one change together. From what they came with to what they have now.
   */
  swaps: { [K in Key]?: Record<string, Value> };
}

export const asItCame: Links = { moves: {}, swaps: {} };

/** The settings a sound has to itself, and what they are. */
export type Detached = { [K in SoundId]?: Partial<Sound> };

/** Everything about the set but how it came. */
export interface Family {
  links: Links;
  edits: SoundEdits;
  detached: Detached;
}

function isSwapped(key: Key) {
  const control = controls.get(key)!;
  return control.kind === "choice" || control.follow === "alone";
}

/** Sounds with the same group change together. */
export const groupOf = (own: Sounds, id: SoundId, key: Key) =>
  // Some play many times a second, so a second note elsewhere isn't for them.
  key === "notes" && traits[id].quick
    ? `quick ${own[id][key]}`
    : `${own[id][key]}`;

/** The set after the linked changes. */
export function applyLinks(own: Sounds, { moves, swaps }: Links): Sounds {
  const swapped = Object.entries(swaps) as [Key, Record<string, Value>][];
  if (!Object.keys(moves).length && !swapped.length) return own;
  const sounds = applyMoves(own, moves);
  for (const [key, to] of swapped)
    for (const id of soundIds) {
      const value = to[groupOf(own, id, key)];
      if (value !== undefined) Object.assign(sounds[id], { [key]: value });
    }
  if (swaps.notes || swaps.interval)
    for (const id of soundIds)
      // By the notes it came with: near an end the pitches close in.
      sounds[id].interval = nearestInterval(
        { ...sounds[id], pitch: own[id].pitch },
        own.tap.pitch,
      );
  return sounds;
}

function without<T extends object>(from: T, key: keyof T): T {
  const next = { ...from };
  delete next[key];
  return next;
}

/** What each sound has of its own, less one setting of one sound. */
function drop<T extends object>(
  all: { [K in SoundId]?: T },
  id: SoundId,
  key: Key,
) {
  const own = all[id];
  if (!own || !(key in own)) return all;
  const left = without(own, key as unknown as keyof T);
  return { ...all, [id]: Object.keys(left).length ? left : undefined };
}

function swap(
  own: Sounds,
  family: Family,
  id: SoundId,
  key: Key,
  value: Value,
): Family {
  const { links, edits } = family;
  const group = groupOf(own, id, key);
  const to = without({ ...links.swaps[key] }, group);
  if (value !== own[id][key]) to[group] = value;
  const swaps = Object.keys(to).length
    ? { ...links.swaps, [key]: to }
    : without(links.swaps, key);
  // A difference in these is a value of its own, which now gives way.
  const next = soundIds
    .filter((other) => groupOf(own, other, key) === group)
    .reduce((edits, other) => drop(edits, other, key), edits);
  return { ...family, links: { ...links, swaps }, edits: next };
}

function move(
  own: Sounds,
  family: Family,
  id: SoundId,
  key: Key,
  value: number,
): Family {
  const { links, edits } = family;
  const edit = edits[id]?.[key];
  const wanted = edit === undefined ? value : familyValue(key, value, edit);
  const by = moveTo(own, links.moves, id, key, wanted);
  const moves = without(links.moves, key);
  const next = {
    ...family,
    links: {
      ...links,
      moves: by === undefined ? moves : { ...moves, [key]: by },
    },
  };
  if (edit === undefined) return next;
  // The rest can be at the end already. Then this one closes in on them.
  const from = applyLinks(own, next.links)[id][key];
  const left = editBetween(key, from, value);
  return {
    ...next,
    edits:
      left === undefined
        ? drop(edits, id, key)
        : { ...edits, [id]: { ...edits[id], [key]: left } },
  };
}

/**
 * Changes a setting on one sound, and with it on all the sounds it's linked
 * to. `own` is the set as it came, with the sliders for all sounds.
 */
export function change(
  own: Sounds,
  family: Family,
  id: SoundId,
  key: Key,
  value: Value,
): Family {
  const { detached } = family;
  if (detached[id] && key in detached[id])
    return detach(family, id, key, value);
  return isSwapped(key)
    ? swap(own, family, id, key, value)
    : move(own, family, id, key, value as number);
}

/**
 * Puts one setting back. A sound that differs from the set goes back to it,
 * and one that doesn't takes the set back to how it came.
 */
export function putBack(
  own: Sounds,
  family: Family,
  id: SoundId,
  key: Key,
): Family {
  const { links, edits, detached } = family;
  if (detached[id] && key in detached[id])
    return detach(family, id, key, applyLinks(own, links)[id][key]);
  if (edits[id] && key in edits[id])
    return { ...family, edits: drop(edits, id, key) };
  return change(own, family, id, key, own[id][key]);
}

/** Gives a sound this setting to itself, at this value. */
export function detach(
  family: Family,
  id: SoundId,
  key: Key,
  value: Value,
): Family {
  const { edits, detached } = family;
  return {
    ...family,
    edits: drop(edits, id, key),
    detached: { ...detached, [id]: { ...detached[id], [key]: value } },
  };
}

/** One setting of a sound, on the nearest note or beat of the set. */
export function settle(
  set: Sounds,
  sound: Sound,
  { moves: { gap } }: Links,
  mix: Mix,
  key: Key,
): Partial<Sound> {
  const tap = set.tap.pitch;
  const beat =
    BEAT * 3 ** (mix.length / 2) * (typeof gap === "object" ? gap.times : 1);
  return {
    [key]: sound[key],
    ...(key === "pitch" && { pitch: nearestPitch(sound, tap) }),
    ...(key === "interval" && { interval: nearestInterval(sound, tap) }),
    ...(key === "gap" && { gap: onBeat(sound.gap, beat) }),
  };
}

/**
 * Links a setting again. The sound keeps how it differs from the set, moved to
 * the nearest note or beat if it was between two.
 */
export function attach(
  set: Sounds,
  sound: Sound,
  family: Family,
  mix: Mix,
  id: SoundId,
  key: Key,
): Family {
  const settled = settle(set, sound, family.links, mix, key);
  return {
    ...family,
    edits: {
      ...family.edits,
      [id]: withValues(set[id], family.edits[id], settled),
    },
    detached: drop(family.detached, id, key),
  };
}

/** Changes sounds without the rest: what's linked stays so, further away. */
export function changeAlone(
  set: Sounds,
  sounds: Sounds,
  family: Family,
  changed: Partial<Record<SoundId, Partial<Sound>>>,
): Family {
  let next = family;
  for (const id of Object.keys(changed) as SoundId[])
    for (const [key, value] of Object.entries(changed[id]!) as [Key, Value][]) {
      const { edits, detached } = next;
      if (value === sounds[id][key]) continue;
      next =
        detached[id] && key in detached[id]
          ? detach(next, id, key, value)
          : {
              ...next,
              edits: {
                ...edits,
                [id]: withValues(set[id], edits[id], { [key]: value }),
              },
            };
    }
  return next;
}

/** What plays: the set, with how single sounds differ and what's detached. */
export function applyOwn(
  set: Sounds,
  { edits, detached }: Pick<Family, "edits" | "detached">,
): Sounds {
  const sounds = applyEdits(set, edits);
  for (const id of soundIds)
    if (detached[id]) sounds[id] = unnamed({ ...sounds[id], ...detached[id] });
  return sounds;
}
