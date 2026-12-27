import { startingDesign, designSound, type Design } from "../matching/design";
import { defaults, type Sound } from "../sound/engine";
import { asItCame, type Detached, type Family } from "../sound/family";
import {
  applyMoves,
  inCharacter,
  type Moves,
  type Sounds,
} from "../sound/match";
import type { Parts } from "./parts";
import {
  applyEdits,
  applyMix,
  draftFrom,
  flat,
  withValues,
  type Mix,
  type SoundEdits,
} from "../sound/set";
import { drafts, originals, soundIds, type SoundId } from "../sound/sounds";
import { tune } from "../sound/tune";

// What the browser keeps, and how to read it back.

/** Everything someone has made, and what undo and redo put back. */
export interface Work extends Family {
  /** The set as its preset or design made it. */
  base: Sounds;
  /** Where the sliders for all sounds are. */
  mix: Mix;
  /** What the set was made for, until it starts again from a preset. */
  match?: Match;
  /** Parts of an app with a sound of their own. Only the toolbar has them. */
  parts?: Parts;
  /** Whether pointing at something sounds there. Left out when it doesn't. */
  hover?: boolean;
  /** The kinds of things that differ in that, by the sound they play. */
  pointing?: { [name: string]: boolean };
}

/** Copies the fields named here. TypeScript asks for every one of `T`. */
export const only =
  <T extends object>(fields: Record<keyof T, true>) =>
  (from: T) =>
    Object.fromEntries(
      Object.keys(fields).map((key) => [key, from[key as keyof T]]),
    ) as T;

/**
 * All of the work and nothing else. This is the one list of what's in it: what
 * saves, reads, compares and undoes it goes by it.
 */
export const workOf = only<Work>({
  base: true,
  mix: true,
  match: true,
  parts: true,
  hover: true,
  pointing: true,
  links: true,
  edits: true,
  detached: true,
});

export interface Match {
  /** As people say it: linear.app. None for CSS on its own. */
  site?: string;
  /** What was found there. */
  found: Partial<Design>;
}

type Differences = { [K in SoundId]?: Partial<Sound> };

export interface Saved extends Omit<Work, "base"> {
  /** Only what differs from the originals. */
  base: Differences;
}

/** How it was saved when an edit to one sound never changed another. */
interface Apart {
  base: Differences;
  mix?: Partial<Mix>;
  edits?: SoundEdits;
  match?: Match;
}

/** How it was saved when they were linked before that. */
interface Before {
  own?: Differences;
  sounds?: Differences;
  moves?: Moves;
  /** When all corners were one. */
  design?: Partial<Design> & { radius?: number };
}

/** Whether two values hold the same, in whatever order. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const [one, other] = [a, b] as Record<string, unknown>[];
  return Object.keys({ ...one, ...other }).every((key) =>
    same(one[key], other[key]),
  );
}

export const pack = (work: Work): Saved => ({
  ...workOf(work),
  base: Object.fromEntries(
    soundIds.flatMap((id) => {
      const changes = Object.entries(work.base[id]).filter(
        ([key, value]) => value !== originals[id][key as keyof Sound],
      );
      return changes.length ? [[id, Object.fromEntries(changes)]] : [];
    }),
  ),
});

function complete(changes: Differences | undefined, from: Sounds): Sounds {
  const sounds = { ...from };
  for (const id of soundIds)
    if (changes?.[id]) sounds[id] = { ...from[id], ...changes[id] };
  return sounds;
}

interface Old {
  base: Sounds;
  mix: Mix;
  edits: SoundEdits;
  /** Whether the base is one we made, not one that came with someone's app. */
  ours: boolean;
}

/**
 * Finds the set in sounds saved the old way: the preset most of them still
 * have, with the rest as edits. Every sound comes back as it was.
 */
function convert(saved: Before): Old {
  const own = complete(saved.own ?? saved.sounds, drafts);
  const moves = saved.moves ?? {};
  const sounds = applyMoves(own, moves);

  const { radius = 16, ...rest } = saved.design ?? {};
  const design = { ...startingDesign, buttons: radius, ...rest };
  const sets = [drafts, ...firstPresets.map(inCharacter)];
  for (const set of [...sets, inCharacter(designSound(design))]) {
    const edited = soundIds.filter((id) => !same(own[id], set[id]));
    if (edited.length > soundIds.length / 2) continue;
    const base = Object.keys(moves).length ? applyMoves(set, moves) : set;
    const edits: SoundEdits = {};
    for (const id of soundIds) {
      const edit = withValues(base[id], undefined, sounds[id]);
      if (edit) edits[id] = edit;
    }
    if (Object.keys(edits).length <= soundIds.length / 2)
      return { base, mix: flat, edits, ours: true };
  }
  // None of them: they're a set of their own.
  return { base: sounds, mix: flat, edits: {}, ours: false };
}

// The presets as they first were, to recognise in older work.
const firstPresets: Sound[] = (
  [
    {
      pitch: 330,
      bend: 5,
      bendTime: 10,
      metal: 1.4,
      ratio: 1.5,
      decay: 85,
      click: 0.5,
      clickTone: 1500,
      clickLength: 10,
    },
    {
      pitch: 1500,
      metal: 1.6,
      ratio: 2.7,
      decay: 420,
      click: 0.12,
      clickTone: 7000,
      clickLength: 5,
      room: 0.2,
      volume: 0.35,
    },
    { pitch: 760, bend: -16, bendTime: 60, attack: 4, decay: 90 },
    {
      wave: "triangle",
      pitch: 300,
      attack: 14,
      decay: 190,
      depth: 0.5,
      filter: "lowpass",
      cutoff: 900,
    },
    {
      pitch: 620,
      metal: 2.6,
      ratio: 3.5,
      decay: 1100,
      room: 0.3,
      roomSize: 1.6,
      volume: 0.4,
    },
    {
      wave: "square",
      pitch: 520,
      notes: 2,
      interval: 12,
      gap: 60,
      hold: 30,
      decay: 70,
      volume: 0.3,
    },
    {
      tone: 0.25,
      pitch: 160,
      decay: 30,
      click: 1,
      clickTone: 3400,
      clickLength: 14,
    },
    {
      tone: 0,
      click: 1,
      clickTone: 1400,
      clickLength: 260,
      filter: "bandpass",
      cutoff: 2600,
      sweep: -2.5,
      resonance: 3,
      volume: 0.8,
    },
  ] satisfies Partial<Sound>[]
).map((sound) => ({ ...defaults, ...sound }));

// Worked out once, as a history has a hundred steps to read.
let draftSets: Sounds[] | undefined;

function read({ base: changes, mix, edits = {}, match }: Apart): Old {
  const base = complete(changes, drafts);
  draftSets ??= [drafts, ...firstPresets.map(draftFrom)];
  const ours = !!match || draftSets.some((set) => same(set, base));
  return { base, mix: { ...flat, ...mix }, edits, ours };
}

let lastMixed: { base: Sounds; mix: Mix; sounds: Sounds } | undefined;
/** `applyMix`, at once for steps that only differ in an edit. */
function mixed(base: Sounds, mix: Mix) {
  if (!lastMixed || !same([lastMixed.base, lastMixed.mix], [base, mix]))
    lastMixed = { base, mix, sounds: applyMix(base, mix) };
  return lastMixed.sounds;
}

/**
 * Work from before the sounds were linked. The set gets its scale and beat,
 * and what someone changed on a single sound stays just as they made it: it's
 * detached, so they can link it when they like.
 */
function link({ base, mix, edits, ours }: Old): Omit<Work, "match"> {
  const detached: Detached = {};
  const edited = soundIds.filter((id) => edits[id]);
  const sounds = edited.length ? applyEdits(mixed(base, mix), edits) : base;
  for (const id of edited)
    detached[id] = Object.fromEntries(
      (Object.keys(edits[id]!) as (keyof Sound)[]).map((key) => [
        key,
        sounds[id][key],
      ]),
    );
  const next = ours ? tune(base) : { ...base };
  for (const id of soundIds)
    if (same(base[id], drafts[id])) next[id] = originals[id];
  return { base: next, mix, links: asItCame, edits: {}, detached };
}

export function unpack(saved: Saved | Apart | Before): Work {
  // A match saved before it had what was found is only its sounds now.
  if (!("base" in saved)) return link(convert(saved));
  if (!("links" in saved)) return { ...link(read(saved)), match: saved.match };
  return workOf({
    ...saved,
    base: complete(saved.base, originals),
    mix: { ...flat, ...saved.mix },
  });
}
