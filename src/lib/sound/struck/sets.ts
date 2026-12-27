import type { PresetName } from "../../studio/changes";
import { isReal, type Sound } from "../engine";
import { levelOf, limits, outline } from "../limits";
import type { Sounds } from "../match";
import { setFrom } from "../set";
import { originals, presets, soundIds, type SoundId } from "../sounds";
import type { MaterialId } from "./objects";

// The sets that sound like something real. Each sound of one has the settings
// of the preset it's closest to, its own volume and a name for what's really
// struck, so the sliders have something to move and it still plays without this
// folder. The preset can keep the jobs it does better.

interface RealSet {
  name: PresetName;
  material: MaterialId;
  /** The jobs something else of the same kind does better. */
  other: Partial<Record<MaterialId, SoundId[]>>;
  /** The preset it's closest to. */
  like: PresetName;
  /** The jobs that preset does better. */
  drawn: SoundId[];
}

const sets: RealSet[] = [
  {
    name: "Keys",
    material: "key",
    other: { keycap: ["type", "drop"] },
    like: "Switch",
    drawn: [],
  },
];

const madeOf = ({ material, other }: RealSet, id: SoundId) =>
  (Object.keys(other) as MaterialId[]).find((one) =>
    other[one]!.includes(id),
  ) ?? material;
const nameOf = (material: MaterialId, id: SoundId) => `${material} ${id}`;

/** The jobs where something moves, which is louder than a touch. */
const MOVING: SoundId[] = ["open", "expand", "swipe", "send", "refresh"];

/** How loud they are, measured, in the decibels of limits.ts. */
const heardAt = (id: SoundId) =>
  ({
    [limits.constant.loud]: -32,
    [limits.frequent.loud]: -27,
    [limits.rare.loud]: -24,
  })[levelOf(id).loud]! + (MOVING.includes(id) ? 3.5 : 0);

/**
 * A sound with what's really struck. Its volume is what would make its settings
 * as loud as it really is, as that's what the sliders go by.
 */
function named(sound: Sound, material: MaterialId, id: SoundId): Sound {
  const more = 10 ** ((heardAt(id) - outline(sound).loudness) / 20);
  const volume = Math.min(Math.round(sound.volume * more * 100) / 100, 1);
  return { ...sound, volume, real: nameOf(material, id) };
}

/** What it all starts from, for an app that has something else by now. */
export const ORIGINAL: PresetName = "Original";

const made = new Map<string, Sounds>();
/** All the sounds of a preset or a real set, or nothing if there's none. */
export function setNamed(name: string | undefined): Sounds | undefined {
  if (!name) return undefined;
  if (name === ORIGINAL) return originals;
  const before = made.get(name);
  if (before) return before;
  const real = sets.find((set) => set.name === name);
  const preset = presets.find((preset) => preset.name === (real?.like ?? name));
  if (!preset) return undefined;
  const sounds = setFrom(preset.sound);
  if (real)
    for (const id of soundIds)
      if (!real.drawn.includes(id))
        sounds[id] = named(sounds[id], madeOf(real, id), id);
  made.set(name, sounds);
  return sounds;
}

/** Every set there is to start from, in the panel's order. */
export const setNames = [...presets, ...sets].map(
  ({ name }) => name as PresetName,
);

/** What a sound of something real is, and the settings it comes with. */
export function comesAs(
  sound: Sound,
): { id: SoundId; material: MaterialId; from: Sound } | undefined {
  if (!isReal(sound)) return undefined;
  for (const set of sets)
    for (const id of soundIds) {
      const material = madeOf(set, id);
      if (sound.real === nameOf(material, id))
        return { id, material, from: setNamed(set.name)![id] };
    }
  return undefined;
}
