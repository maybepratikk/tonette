import { length } from "./engine";
import { exampleGroups } from "./examples";
import { originals, soundNames, type SoundId } from "./sounds";
import { tableRows } from "./tables";

export interface LibrarySound {
  id: SoundId;
  name: string;
  about: string;
  /** In seconds, with its tail. */
  lasts: number;
}

/**
 * All the sounds in their groups, with what docs/sounds.md says each is for.
 * The build stops if one isn't in there.
 */
export function library() {
  const abouts = new Map(
    tableRows("sounds", "## Names and uses").map(([, code, , about]) => [
      code.replaceAll("`", ""),
      about,
    ]),
  );
  return exampleGroups.map(({ id, title, examples }) => ({
    id,
    title,
    sounds: examples
      .flatMap(({ sounds }): readonly SoundId[] => sounds)
      .map((id): LibrarySound => {
        const about = abouts.get(id);
        if (!about) throw new Error(`docs/sounds.md doesn't have ${id}`);
        return {
          id,
          name: soundNames[id],
          about,
          lasts: length(originals[id]),
        };
      }),
  }));
}
