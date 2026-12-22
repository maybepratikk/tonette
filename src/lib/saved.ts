import { startingDesign, designSound, type Design } from "./design";
import type { Sound } from "./engine";
import { applyMoves, inCharacter, type Moves, type Sounds } from "./match";
import { flat, withValues, type Mix, type SoundEdits } from "./set";
import { originals, presets, soundIds, type SoundId } from "./sounds";

// What the browser keeps, and how to read it back.

/** Everything someone has made, and what undo and redo put back. */
export interface Work {
  /** The set as its preset or design made it. */
  base: Sounds;
  /** Where the sliders for all sounds are. */
  mix: Mix;
  /** How single sounds differ from the set. */
  edits: SoundEdits;
  /** What the set was made for, until it starts again from a preset. */
  match?: Match;
}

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

/** How it was saved when changing one sound moved the others with it. */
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

export const pack = ({ base, mix, edits, match }: Work): Saved => ({
  base: Object.fromEntries(
    soundIds.flatMap((id) => {
      const changes = Object.entries(base[id]).filter(
        ([key, value]) => value !== originals[id][key as keyof Sound],
      );
      return changes.length ? [[id, Object.fromEntries(changes)]] : [];
    }),
  ),
  mix,
  edits,
  match,
});

function complete(changes: Differences | undefined): Sounds {
  const sounds = { ...originals };
  for (const id of soundIds)
    if (changes?.[id]) sounds[id] = { ...originals[id], ...changes[id] };
  return sounds;
}

/**
 * Finds the set in sounds saved the old way: the preset most of them still
 * have, with the rest as edits. Every sound comes back as it was.
 */
function convert(saved: Before): Pick<Work, "base" | "edits"> {
  const own = complete(saved.own ?? saved.sounds);
  const moves = saved.moves ?? {};
  const sounds = applyMoves(own, moves);

  const { radius = 16, ...rest } = saved.design ?? {};
  const design = { ...startingDesign, buttons: radius, ...rest };
  const sets = [originals, ...presets.map(({ sound }) => inCharacter(sound))];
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
      return { base, edits };
  }
  // None of them: they're a set of their own.
  return { base: sounds, edits: {} };
}

export function unpack(saved: Saved | Before): Work {
  // A match saved before it had what was found is only its sounds now.
  if (!("base" in saved)) return { ...convert(saved), mix: flat };
  return {
    base: complete(saved.base),
    mix: { ...flat, ...saved.mix },
    edits: saved.edits ?? {},
    match: saved.match,
  };
}
