// What an app says in `changes.all` is worked out by its copy of the package, so
// an update must never work it out differently. This works out many such changes
// and compares them with what they've always been: `pinned.json.gz` has every
// value, and `pinned.txt` the code of that file's content.
//
// Never write new ones there to make a build pass. If presets or the maths have
// to change, add the new way under a new name and keep the old.
//
// What's added, like a sound, a preset or a setting, isn't a change. `pin.mjs`
// puts it in `pinned-since.jsonl` once it's released, and from then on it can't
// change either. That file has a line for each set that something was added to,
// and only ever grows.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";

// `pinned.json.gz` has its sets in the order of these two, so never change
// them. A new preset doesn't go here.
const PRESETS = [
  undefined,
  "Wood",
  "Glass",
  "Bubble",
  "Soft",
  "Bell",
  "Arcade",
  "Switch",
  "Air",
];
const MIXES = [
  {},
  { pitch: 12, length: 100, loudness: 100, brightness: 100, room: 100 },
  { pitch: -12, length: -100, loudness: -100, brightness: -100, room: -100 },
  { pitch: 3, length: 24, loudness: -18, brightness: 37, room: 8 },
  { with: { tap: { pitch: 520, decay: 90, volume: 0.4 } } },
  { pitch: -2, with: { open: { sweep: 2 }, tap: { material: "wood" } } },
];
const casesOf = (presets) =>
  presets.flatMap((preset) =>
    MIXES.map((mix) => ({ ...(preset && { preset }), ...mix })),
  );

// Versions of Node and browsers differ in the last digit of some maths. Halfway
// between two steps of a slider, that rounds to the other one: 135 Hz or 136.
// It's 2 of the 76,032 numbers in Node 25, and 5 in Chrome 159 and Safari 27,
// each a setting that's off in one set only. A real change shows in several.
const ROUNDED = 10;

export const since = (root) => join(root, "package/pins/pinned-since.jsonl");

const codeOf = (text) => createHash("sha256").update(text).digest("hex");

/**
 * Compares sets, each under the words that make it: `{ words: { id: sound } }`.
 * `differences` says in words what was pinned and isn't as it was. `additions`
 * are the values that weren't pinned, in the same shape, and `added` names them.
 */
export function compare(was, is, { defaults, stepOf }) {
  const rounded = new Map();
  const differences = [];
  const additions = {};
  const added = new Set();
  const add = (words, id, key, value) => {
    additions[words] ??= {};
    additions[words][id] ??= {};
    additions[words][id][key] = value;
  };

  for (const [words, before] of Object.entries(was))
    for (const id of Object.keys(before))
      if (!is[words]?.[id]) differences.push(`${id} is gone, with ${words}`);

  for (const [words, sounds] of Object.entries(is))
    for (const [id, sound] of Object.entries(sounds)) {
      const before = was[words]?.[id];
      if (!before) {
        added.add(
          was[words]
            ? `the sound ${id}`
            : `the preset ${JSON.parse(words).preset}`,
        );
        for (const [key, value] of Object.entries(sound))
          add(words, id, key, value);
        continue;
      }
      for (const key of new Set([
        ...Object.keys(before),
        ...Object.keys(sound),
      ])) {
        const from = before[key];
        const to = sound[key];
        if (from === to) continue;
        const what = `${id}'s ${key}`;
        if (!(key in before)) {
          // At its default a setting does nothing, so the sound is as it was.
          if (to === defaults[key]) {
            added.add(`the setting ${key}`);
            add(words, id, key, to);
          } else
            differences.push(
              `${what} is new and is ${to}, not its default, with ${words}`,
            );
          continue;
        }
        // A little over a step, as 0.3 - 0.2 isn't quite 0.1.
        const near = Math.abs(to - from) <= stepOf(key) * 1.001;
        const line = `${what} was ${from} and is ${to}, with ${words}`;
        if (near && !rounded.has(what)) rounded.set(what, line);
        else differences.push(line);
      }
    }

  // Last, as only the first few are said.
  if (rounded.size > ROUNDED) differences.push(...rounded.values());
  return { differences, additions, added: [...added] };
}

/** The lines for `pinned-since.jsonl` that pin these. */
export const linesOf = (additions) =>
  Object.entries(additions)
    .map((line) => `${JSON.stringify(line)}\n`)
    .join("");

/** What's pinned with such lines added. What was there first always stays. */
export function withLines(was, lines) {
  const all = structuredClone(was);
  for (const line of lines.split("\n").filter(Boolean)) {
    const [words, sounds] = JSON.parse(line);
    all[words] ??= {};
    for (const [id, sound] of Object.entries(sounds))
      all[words][id] = { ...sound, ...all[words][id] };
  }
  return all;
}

/** Everything that's pinned. */
function pinned(root) {
  const text = gunzipSync(
    readFileSync(join(root, "package/pins/pinned.json.gz")),
  ).toString();
  const code = readFileSync(
    join(root, "package/pins/pinned.txt"),
    "utf8",
  ).trim();
  if (codeOf(text) !== code)
    throw new Error("pinned.json.gz isn't what pinned.txt has the code of.");
  const sets = JSON.parse(text);
  const first = Object.fromEntries(
    casesOf(PRESETS).map((all, at) => [JSON.stringify(all), sets[at]]),
  );
  return existsSync(since(root))
    ? withLines(first, readFileSync(since(root), "utf8"))
    : first;
}

/**
 * Works everything out as it is now, and compares it with what's pinned.
 * `ids` are all the sounds there are.
 */
export async function check(root) {
  const { outputFiles } = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export { whole } from "@/lib/studio/whole";
export { controls } from "@/lib/sound/controls";
export { defaults } from "@/lib/sound/engine";
export { originals, presets } from "@/lib/sound/sounds";`,
      resolveDir: join(root, "src"),
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  const code = Buffer.from(outputFiles[0].text).toString("base64");
  const { whole, controls, defaults, originals, presets } = await import(
    `data:text/javascript;base64,${code}`
  );
  const cases = casesOf([undefined, ...presets.map(({ name }) => name)]);
  const now = Object.fromEntries(
    cases.map((all) => [JSON.stringify(all), whole(originals, all)]),
  );
  return {
    ids: Object.keys(originals),
    ...compare(pinned(root), JSON.parse(JSON.stringify(now)), {
      defaults,
      stepOf: (key) => controls.get(key)?.step ?? 0,
    }),
  };
}

/** What to say about differences, with the first few of them. */
export const saying = (differences) =>
  `The sounds that come from an app's \`changes\` aren't what they were. See package/pins/pinned.mjs.\n${differences.slice(0, 5).join("\n")}${differences.length > 5 ? `\nand ${differences.length - 5} more` : ""}`;
