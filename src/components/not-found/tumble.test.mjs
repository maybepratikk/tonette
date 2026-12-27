// `pnpm test`: that the 404 page's blocks land reading 404.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { dropped, ROOM } from "./blocks-world";
      export { HALF, tumble } from "./tumble";
      export { Vector3 } from "three";
    `,
    resolveDir: "src/components/not-found",
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  tsconfig: "tsconfig.json",
});
const { HALF, ROOM, Vector3, dropped, tumble } = await import(
  `data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`
);

// How far the sides are (`resize` in blocks-world.ts): on anything as narrow as
// a phone, on a tablet, a laptop, and two sizes of wide screens.
const SIDES = [3.65, 4.65, 6.2, 8.2, 12.5];

/** Seconds from one frame to the next, as in-3d.tsx hands them on. */
const RATES = {
  "20 frames a second": () => 1 / 20,
  "30 frames a second": () => 1 / 30,
  "60 frames a second": () => 1 / 60,
  "120 frames a second": () => 1 / 120,
  "240 frames a second": () => 1 / 240,
  "60 frames a second, with some left out": (i) => (i % 7 ? 1 : 3) / 60,
  "59.94 frames a second": () => 1 / 59.94,
  "90 frames a second": () => 1 / 90,
  "144 frames a second": () => 1 / 144,
  "a rate that changes": (i) => 1 / (22 + ((i * 37) % 97)),
};

/** Lets go of them, and says where they are once nothing moves any more. */
function land(side, seconds, still = false) {
  const cubes = dropped(still);
  const hits = [];
  const world = tumble(cubes, { ...ROOM, side }, (hit) =>
    hits.push({ ...hit, i: cubes.indexOf(hit.cube) }),
  );
  let time = 0;
  // The first frame has none before it.
  for (let i = 0; world.step(i ? seconds(i) : 1 / 60); i++) {
    time += seconds(i);
    assert.ok(time < 10, "they never come to rest");
  }
  return { cubes, hits };
}

/** Each on the floor, the right way up, facing you, and in its own place. */
function reads404(cubes) {
  cubes.forEach(({ at, turned }, i) => {
    const name = ["the first 4", "the 0", "the last 4"][i];
    const [up, front] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
    assert.ok(up.applyQuaternion(turned).y > 0.999, `${name} lies over`);
    assert.ok(front.applyQuaternion(turned).z > 0.95, `${name} turned away`);
    assert.ok(Math.abs(at.y - HALF) < 0.02, `${name} isn't on the floor`);
    const next = cubes[i + 1];
    if (next) assert.ok(next.at.x - at.x > 2 * HALF, `${name} is in the way`);
  });
}

const lands = (seconds) => () => {
  for (const side of SIDES) {
    const { cubes, hits } = land(side, seconds);
    reads404(cubes);
    // Each is heard as it lands.
    for (const i of cubes.keys())
      assert.ok(hits.some((hit) => hit.i === i && hit.on === "floor"));
  }
};
for (const [rate, seconds] of Object.entries(RATES))
  test(`they land reading 404 at any width, at ${rate}`, lands(seconds));

test("with less motion they're there already", () => {
  const { cubes, hits } = land(6.2, () => 1 / 60, true);
  reads404(cubes);
  assert.deepEqual(hits, []);
});
