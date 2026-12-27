import { complete, type FilePreset, type Given } from "./changes";
import { isFile } from "../sound/engine";
import { askAbout, withPreset } from "../sound/files";
import listed from "../library/library-list.json";
import type { Sounds } from "../sound/match";
import type { Part, Parts } from "./parts";
import { originals, soundIds } from "../sound/sounds";

// The library's presets in the panel. All it has of them is this list: their
// files stay where the library is, and one is only asked for once someone
// points at a preset, or picks it.

interface Listed {
  id: string;
  name: string;
  /** How many ways each sound can sound, where that's more than one. */
  takes?: Record<string, number>;
}

/** All of them but the panel's own, by what they're made of. */
export const kinds: { name: string; sets: Listed[] }[] = listed.kinds;
const sets = kinds.flatMap(({ sets }) => sets);

export type Picked = FilePreset & { id: string };

/** One of them, played from where a library has it. */
const at = (library: string, { id, name, takes }: Listed): Picked => ({
  id,
  name,
  folder: `${library}/library/${id}`,
  takes: Object.fromEntries(
    listed.sounds.map((sound) => [sound, takes?.[sound] ?? 1]),
  ),
});

const PLACE = /^(.*)\/library\/([a-z][a-z0-9-]*)\/[^/]+$/;

/** The preset that a file is from, if it's one of the library's. */
function presetOf(file: string | undefined) {
  const [, library, id] = PLACE.exec(file ?? "") ?? [];
  const found = sets.find((set) => set.id === id);
  return found && at(library, found);
}

// After a reload, or an undo, nobody has said yet what there is of it.
askAbout((path) => {
  const preset = presetOf(path);
  if (preset) withPreset({ preset });
});

/** The library's preset that a set was started from, if it was one. */
export function pickedIn(base: Sounds): Picked | undefined {
  for (const id of soundIds) {
    const found = presetOf(base[id].real);
    if (found) return found;
  }
  return undefined;
}

/**
 * A preset from a library's address, as the panel starts from it. What an app
 * gives as `sounds` goes on top, as it will once the preset is in its code.
 */
export function fromLibrary(
  id: string,
  library: string,
  sounds?: Given["sounds"],
): { preset: Picked; base: Sounds } {
  const preset = at(
    library,
    sets.find((set) => set.id === id)!,
  );
  const given = withPreset({ preset, sounds });
  return { preset, base: complete(originals, given.sounds) as Sounds };
}

/**
 * What only the library has a name for, like Paid, in this preset. An app that
 * has another preset plays those too.
 */
export function follow(
  parts: Parts | undefined,
  { folder, takes }: FilePreset,
): Parts | undefined {
  if (!parts) return parts;
  const from = folder.replace(/\/+$/, "");
  const moved = <T extends Pick<Part, "detached">>(name: string, part: T) =>
    part.detached && isFile(part.detached)
      ? { ...part, detached: { ...part.detached, real: `${from}/${name}` } }
      : part;
  return Object.fromEntries(
    Object.entries(parts).map(([name, part]) => {
      const { real } = part.detached ?? part.before?.detached ?? {};
      if (!Object.hasOwn(takes, name) || !real?.endsWith(`/${name}`))
        return [name, part];
      const next = moved(name, part);
      return [
        name,
        next.before ? { ...next, before: moved(name, next.before) } : next,
      ];
    }),
  );
}
