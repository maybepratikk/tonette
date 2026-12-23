// What an app says in `changes.all` is worked out by its copy of the package, so
// an update must never work it out differently. This makes one short code of
// what comes out for many such changes, and `pinned.txt` has the right one.
//
// Never write a new code there to make a build pass. If presets or the maths
// have to change, add the new way under a new name and keep the old.
import { createHash } from "node:crypto";
import { join } from "node:path";
import { build } from "esbuild";

export async function pinned(root) {
  const { outputFiles } = await build({
    absWorkingDir: root,
    stdin: {
      contents: `export { whole } from "@/lib/whole";
export { originals, presets } from "@/lib/sounds";`,
      resolveDir: join(root, "src"),
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  const code = Buffer.from(outputFiles[0].text).toString("base64");
  const { whole, originals, presets } = await import(
    `data:text/javascript;base64,${code}`
  );
  const mixes = [
    {},
    { pitch: 12, length: 100, loudness: 100, brightness: 100, room: 100 },
    { pitch: -12, length: -100, loudness: -100, brightness: -100, room: -100 },
    { pitch: 3, length: 24, loudness: -18, brightness: 37, room: 8 },
    { with: { tap: { pitch: 520, decay: 90, volume: 0.4 } } },
    { pitch: -2, with: { open: { sweep: 2 }, tap: { material: "wood" } } },
  ];
  const all = [undefined, ...presets.map(({ name }) => name)].flatMap(
    (preset) =>
      mixes.map((mix) =>
        whole(originals, { ...(preset && { preset }), ...mix }),
      ),
  );
  return createHash("sha256").update(JSON.stringify(all)).digest("hex");
}
