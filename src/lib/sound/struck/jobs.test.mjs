// `pnpm test`: that every job, in every material, is fit to be heard all day.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const src = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const { outputFiles } = await build({
  absWorkingDir: src,
  stdin: {
    contents: `export { perform, touchesFor } from "@/lib/sound/struck/jobs";
export { materials } from "@/lib/sound/struck/objects";
export { analyse, distance } from "@/lib/sound/check";
export { levelOf, QUIET, SHARP_UNDER } from "@/lib/sound/limits";
export { soundIds } from "@/lib/sound/sounds";`,
    resolveDir: src,
  },
  bundle: true,
  write: false,
  format: "esm",
});
const lib = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);
const { analyse, distance, levelOf, materials, perform, soundIds } = lib;
const rate = 44100;

test("every note is on the scale", () => {
  for (const material of Object.keys(materials))
    for (const id of soundIds)
      for (const { how, note = 0 } of lib.touchesFor(id, material))
        // A slide has no note, only a height.
        if (how !== "slide")
          assert.ok(
            [0, 2, 4, 7, 9].includes(((note % 12) + 12) % 12),
            `${material} ${id}: ${note}`,
          );
});

for (const material of Object.keys(materials))
  test(`${material}: nothing is too loud, long, sharp or alike`, () => {
    const heard = soundIds.map((id) => {
      const [left] = perform(id, material, { rate });
      const found = analyse(left);
      const { loud, long } = levelOf(id);
      const { loudness, heardFor, sharpness } = found;
      assert.ok(loudness < loud, `${id} is ${loudness.toFixed(1)} dB`);
      assert.ok(loudness > lib.QUIET, `${id} is only ${loudness.toFixed(1)}`);
      assert.ok(heardFor <= long, `${id} is heard for ${heardFor} s`);
      if (sharpness > 0.6) assert.ok(loudness < loud - lib.SHARP_UNDER, id);
      return found;
    });
    heard.forEach((a, i) =>
      heard.slice(i + 1).forEach((b, j) => {
        const apart = distance(a, b);
        assert.ok(
          apart >= 3.5,
          `${soundIds[i]} and ${soundIds[i + 1 + j]}: ${apart.toFixed(1)}`,
        );
      }),
    );
  });
