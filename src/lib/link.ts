import { controls } from "./controls";
import type { Sound } from "./engine";
import { originals, soundIds, type SoundId } from "./sounds";

// Someone's edits as part of an address, so a package can be built from the
// address alone and nothing has to be stored:
//
//   all:wave=square~tap:pitch=520,decay=90~error:volume=0.2
//
// Only what differs from the originals is written. What most sounds share
// goes in "all", first, so a preset stays short. Every character is safe in a
// URL and in a shell without quotes. "original" stands for no edits.
const NONE = "original";
const ALL = "all";

type Sounds = Record<SoundId, Sound>;
type Value = Sound[keyof Sound];

const each = (change: (id: SoundId) => Sound) =>
  Object.fromEntries(soundIds.map((id) => [id, change(id)])) as Sounds;

/** The values worth writing once for every sound. */
function shared(sounds: Sounds): Partial<Sound> {
  const all: Partial<Sound> = {};
  for (const key of controls.keys()) {
    const counts = new Map<Value, number>();
    for (const id of soundIds) {
      const value = sounds[id][key];
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const [value, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
    const edited = soundIds.filter(
      (id) => sounds[id][key] !== originals[id][key],
    ).length;
    // Sounds with another value then have to say so, even their original one.
    if (edited > soundIds.length - count + 1)
      Object.assign(all, { [key]: value });
  }
  return all;
}

export function encode(sounds: Sounds) {
  const write = (id: string, from: Partial<Sound>, to: Partial<Sound>) => {
    const changes = (Object.keys(to) as (keyof Sound)[])
      .filter((key) => to[key] !== from[key])
      .map((key) => `${key}=${to[key]}`);
    return changes.length ? [`${id}:${changes.join(",")}`] : [];
  };
  const all = shared(sounds);
  const edits = [
    ...write(ALL, {}, all),
    ...soundIds.flatMap((id) =>
      write(id, { ...originals[id], ...all }, sounds[id]),
    ),
  ];
  return edits.join("~") || NONE;
}

/** Changes written as key=value, or null if any isn't one of ours. */
function read(text: string): Partial<Sound> | null {
  const changes: Partial<Sound> = {};
  for (const change of text.split(",")) {
    const [key, value, more] = change.split("=");
    const control = controls.get(key as keyof Sound);
    if (!control || !value || more !== undefined) return null;
    // These values end up in code that people install: nothing but numbers in
    // range and the known options gets through.
    if (control.kind === "choice") {
      if (!control.options.some((option) => option.value === value))
        return null;
      Object.assign(changes, { [control.key]: value });
    } else {
      const number = Number(value);
      if (!(number >= control.min && number <= control.max)) return null;
      changes[control.key] = number;
    }
  }
  return changes;
}

/** The sounds an address stands for, or null if it isn't one of ours. */
export function decode(text: string): Sounds | null {
  let sounds = each((id) => originals[id]);
  if (text === NONE) return sounds;
  for (const [i, part] of text.split("~").entries()) {
    const [id, written, extra] = part.split(":");
    const changes = written && extra === undefined ? read(written) : null;
    if (!changes) return null;
    if (id === ALL && i === 0) {
      sounds = each((id) => ({ ...originals[id], ...changes }));
    } else if (Object.hasOwn(originals, id)) {
      const known = id as SoundId;
      sounds[known] = { ...sounds[known], ...changes };
    } else return null;
  }
  return sounds;
}
