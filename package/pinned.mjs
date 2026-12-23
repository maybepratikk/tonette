// What an app says in `changes.all` is worked out by its copy of the package, so
// an update must never work it out differently. This works out many such changes
// and compares them with what they've always been: `pinned.json.gz` has every
// value, and `pinned.txt` the code of that file's content.
//
// Never write new ones there to make a build pass. If presets or the maths have
// to change, add the new way under a new name and keep the old.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";

const MIXES = [
  {},
  { pitch: 12, length: 100, loudness: 100, brightness: 100, room: 100 },
  { pitch: -12, length: -100, loudness: -100, brightness: -100, room: -100 },
  { pitch: 3, length: 24, loudness: -18, brightness: 37, room: 8 },
  { with: { tap: { pitch: 520, decay: 90, volume: 0.4 } } },
  { pitch: -2, with: { open: { sweep: 2 }, tap: { material: "wood" } } },
];

// Versions of Node and browsers differ in the last digit of some maths. Halfway
// between two steps of a slider, that rounds to the other one: 135 Hz or 136.
// It's 2 of the 76,032 numbers in Node 25, and 5 in Chrome 159 and Safari 27,
// each a setting that's off in one set only. A real change shows in several.
const ROUNDED = 10;

const codeOf = (text) => createHash("sha256").update(text).digest("hex");

/** What isn't as it was, in words, or nothing if it all is. */
export async function changed(root) {
  const { outputFiles } = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export { whole } from "@/lib/whole";
export { controls } from "@/lib/controls";
export { originals, presets } from "@/lib/sounds";`,
      resolveDir: join(root, "src"),
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  const code = Buffer.from(outputFiles[0].text).toString("base64");
  const { whole, controls, originals, presets } = await import(
    `data:text/javascript;base64,${code}`
  );
  const cases = [undefined, ...presets.map(({ name }) => name)].flatMap(
    (preset) => MIXES.map((mix) => ({ ...(preset && { preset }), ...mix })),
  );
  const now = JSON.stringify(cases.map((all) => whole(originals, all)));

  const pinned = readFileSync(join(root, "package/pinned.txt"), "utf8").trim();
  if (codeOf(now) === pinned) return [];
  const before = gunzipSync(
    readFileSync(join(root, "package/pinned.json.gz")),
  ).toString();
  if (codeOf(before) !== pinned)
    return ["pinned.json.gz isn't what pinned.txt has the code of"];

  const was = JSON.parse(before);
  const is = JSON.parse(now);
  if (was.length !== is.length)
    return [`${was.length} sets are now ${is.length}`];
  const rounded = new Map();
  const other = [];
  was.forEach((sounds, at) => {
    for (const id of new Set([...Object.keys(sounds), ...Object.keys(is[at])]))
      for (const key of new Set([
        ...Object.keys(sounds[id] ?? {}),
        ...Object.keys(is[at][id] ?? {}),
      ])) {
        const from = sounds[id]?.[key];
        const to = is[at][id]?.[key];
        if (from === to) continue;
        const step = controls.get(key)?.step ?? 0;
        // A little over a step, as 0.3 - 0.2 isn't quite 0.1.
        const near = Math.abs(to - from) <= step * 1.001;
        const what = `${id}'s ${key}`;
        const line = `${what} was ${from} and is ${to}, with ${JSON.stringify(cases[at])}`;
        if (near && !rounded.has(what)) rounded.set(what, line);
        else other.push(line);
      }
  });
  return rounded.size > ROUNDED ? [...rounded.values(), ...other] : other;
}
