// `pnpm test`: that things which touch behave the way they do in the world.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { outputFiles } = await build({
  absWorkingDir: resolve(dirname(fileURLToPath(import.meta.url))),
  stdin: {
    contents: `export * from "./model"; export * from "./objects";`,
    resolveDir: dirname(fileURLToPath(import.meta.url)),
  },
  bundle: true,
  write: false,
  format: "esm",
});
const { dampingOf, strike, things } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);

const rate = 48000;
/** The same numbers every time. */
const counted = (seed = 1) => {
  let at = seed;
  return () => (at = (at * 48271) % 2147483647) / 2147483647;
};
const energy = (samples, from = 0, to = samples.length) => {
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i] ** 2;
  return sum;
};
/** How high it is, by how fast it moves next to how far. */
const brightness = (samples) => {
  let sum = 0;
  for (let i = 1; i < samples.length; i++)
    sum += (samples[i] - samples[i - 1]) ** 2;
  return Math.sqrt(sum / energy(samples));
};
const body = {
  pitch: 600,
  modes: [
    [1, 1],
    [2.6, 0.6],
    [4.6, 0.4],
    [7, 0.3],
  ],
  loss: 0.01,
  held: 5,
};
const hit = (settings = {}, playing = {}) =>
  strike(
    {
      hits: [{ at: 0, body, force: 1, contact: 0.3, ...settings }],
      level: 1,
    },
    { rate, ...playing },
  )[0];

for (const [name, thing] of Object.entries(things))
  test(`${name} starts and ends in silence, and is never off centre`, () => {
    for (let seed = 1; seed <= 20; seed++)
      for (const samples of strike(thing, { rate, random: counted(seed) })) {
        const peak = samples.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
        assert.ok(peak > 0.1 && peak < 4, `peak ${peak}`);
        assert.ok(Math.abs(samples[0]) < peak * 0.02, "starts with a jump");
        const last = samples.slice(-32);
        assert.ok(
          last.every((sample) => Math.abs(sample) < peak * 0.001),
          "is cut off",
        );
        const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
        assert.ok(Math.abs(mean) < peak * 0.001, "is off centre");
      }
  });

test("no two plays are the same, unless the random numbers are", () => {
  const [a] = strike(things.key, { rate, random: counted(1) });
  const [b] = strike(things.key, { rate, random: counted(2) });
  const [again] = strike(things.key, { rate, random: counted(1) });
  assert.deepEqual(a, again);
  assert.notDeepEqual(a, b);
});

test("every play is about as loud", () => {
  for (const [name, thing] of Object.entries(things)) {
    const all = Array.from({ length: 40 }, (_, i) =>
      energy(strike(thing, { rate, random: counted(i + 1) })[0]),
    );
    const apart = 10 * Math.log10(Math.max(...all) / Math.min(...all));
    assert.ok(apart > 0.5 && apart < 4, `${name}: ${apart.toFixed(1)} dB`);
  }
});

test("something hard touches for less time, and is brighter", () => {
  const found = [2, 1, 0.5, 0.2, 0.1].map((contact) =>
    brightness(hit({ contact })),
  );
  for (let i = 1; i < found.length; i++) assert.ok(found[i] > found[i - 1]);
});

test("a harder hit is louder, and brighter too", () => {
  const soft = hit({}, { strength: 0.4 });
  const hard = hit({}, { strength: 1.6 });
  assert.ok(energy(hard) > energy(soft) * 4);
  assert.ok(brightness(hard) > brightness(soft));
});

test("what's high fades first", () => {
  const samples = hit({ contact: 0.1 });
  const early = samples.slice(0, rate * 0.02);
  const late = samples.slice(rate * 0.1, rate * 0.16);
  assert.ok(brightness(late) < brightness(early) * 0.8);
});

test("rubber, wood, glass and steel fade in that order", () => {
  // Where half the listeners named each, in docs/realistic-sounds.md.
  const lasts = [0.5, 2.1, 2.65].map((log) => {
    const loss = 1 / (Math.PI * 10 ** log);
    return 1 / dampingOf({ ...body, loss, held: 0 }, 600);
  });
  assert.deepEqual(
    lasts,
    lasts.toSorted((a, b) => a - b),
  );
});

test("it's the same at every sample rate", () => {
  const at = (rate) => energy(strike(things.key, { rate })[0]) / rate;
  assert.ok(Math.abs(at(44100) / at(96000) - 1) < 0.1);
});

// Published measurements of tan(phi) and of pitches, with where they're from in
// docs/realistic-sounds.md. What isn't here yet, or is outside, was set by ear.
const MEASURED = {
  keycap: { body: 0, loss: [0.01, 0.022] },
};
test("materials lose as much as they were measured to", () => {
  for (const [name, { body: at, loss, pitches }] of Object.entries(MEASURED)) {
    const { body } = things[name].hits[at];
    assert.ok(
      body.loss >= loss[0] && body.loss <= loss[1],
      `${name} loses ${body.loss}`,
    );
    if (pitches)
      assert.deepEqual(
        body.modes.map(([times]) => times),
        pitches,
        name,
      );
  }
});
