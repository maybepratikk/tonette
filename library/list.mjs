// Short lists, from what's said about the sounds: `node library/list.mjs`
// writes the one that only needs that, which make.mjs does as well.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { moments } from "./moments.mjs";
import { sounds as things } from "./things/sounds.mjs";

/**
 * What goes in src/lib/library/library-sounds.json, which an app with a preset
 * loads: the names that go with each of the package's sounds. It leaves out the
 * many that go with Tap, which is what files.ts takes the rest for.
 */
export function soundsFrom() {
  const names = {};
  for (const { id, sound } of [...moments, ...things])
    if (id !== sound && sound !== "tap") (names[sound] ??= []).push(id);
  return Object.fromEntries(
    Object.entries(names).map(([sound, ids]) => [sound, ids.join(" ")]),
  );
}

export const writeSounds = () =>
  writeFileSync(
    fileURLToPath(
      new URL("../src/lib/library/library-sounds.json", import.meta.url),
    ),
    `${JSON.stringify(soundsFrom())}\n`,
  );
if (process.argv[1] === fileURLToPath(import.meta.url)) writeSounds();

// What the panel lists: the presets that are only files, by what they're made
// of, and which sounds are in every one. The rest of library.json is far more
// than a list needs, and the package brings this along for development.

/** The panel's own presets, which are in there without any files. */
const OWN = "panel";

/** What goes in src/lib/library/library-list.json. */
export const listFrom = ({ kinds, moments, sets }) => ({
  sounds: moments.map(({ id }) => id),
  kinds: kinds
    .filter(({ id }) => id !== OWN)
    .map(({ id, name }) => ({
      name,
      sets: sets
        .filter(({ kind }) => kind === id)
        .map(({ id, name, sounds }) => {
          // How many ways each can sound, where that's more than one.
          const takes = Object.fromEntries(
            Object.entries(sounds).flatMap(([sound, { takes = 1 }]) =>
              takes > 1 ? [[sound, takes]] : [],
            ),
          );
          return { id, name, ...(Object.keys(takes).length && { takes }) };
        }),
    })),
});
