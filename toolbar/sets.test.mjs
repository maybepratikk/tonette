// `pnpm test`: the sets that sound like something real, from the words in an
// app's code to what's played.
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { outputFiles } = await build({
  absWorkingDir: root,
  stdin: {
    contents: `export { whole } from "@/lib/studio/whole";
export { complete, withChanges } from "@/lib/studio/changes";
export { defaults, length, schedule } from "@/lib/sound/engine";
export { pack, same, unpack } from "@/lib/studio/saved";
export { groups } from "@/lib/sound/controls";
export { applyLinks } from "@/lib/sound/family";
export { applyMix } from "@/lib/sound/set";
export { applyOwn } from "@/lib/sound/family";
export { partSound } from "@/lib/studio/parts";
export { originals, soundIds } from "@/lib/sound/sounds";
export { loudnessOf } from "@/lib/sound/struck/model";
export { prepare } from "@/lib/sound/struck/real";
export { comesAs, setNamed } from "@/lib/sound/struck/sets";
export { inPanel, newsFor, withNews } from "./toolbar/changes";`,
    resolveDir: root,
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const lib = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);
const { originals, same, setNamed, soundIds, whole } = lib;
const SETS = { Keys: 44 };
const LIKE = { Keys: "Switch" };

/** As much of the Web Audio API as playing takes. `struck` is what's played. */
function fakeContext(more = {}) {
  const struck = [];
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setValueCurveAtTime() {},
  });
  const node = () =>
    new Proxy(
      { connect: (to) => to, start() {}, stop() {}, setPeriodicWave() {} },
      { get: (own, key) => (own[key] ??= param()), set: () => true },
    );
  const context = {
    sampleRate: 48000,
    destination: {},
    createBuffer(count, length, rate) {
      const sides = Array.from(
        { length: count },
        () => new Float32Array(length),
      );
      const buffer = {
        length,
        duration: length / rate,
        getChannelData: (i) => sides[i],
      };
      if (count === 2) struck.push(sides);
      return buffer;
    },
    ...more,
  };
  return {
    struck,
    context: new Proxy(context, {
      get: (own, key) =>
        own[key] ?? (String(key).startsWith("create") ? node : undefined),
    }),
  };
}

/** What the engine makes of a sound, or nothing if it uses its settings. */
function heard(sound, options) {
  const { context, struck } = fakeContext({ startRendering() {} });
  // They're a little different each time, which a test can't have.
  const random = Math.random;
  Math.random = () => 0.5;
  lib.schedule(context, sound, 0, options);
  Math.random = random;
  return struck[0]?.[0];
}
const crossings = (samples) =>
  samples.reduce((n, x, i) => n + (i && x > 0 !== samples[i - 1] > 0), 0) /
  samples.length;

/** How much of it is high. */
const edge = (samples) => {
  const power = (from) => from.reduce((sum, x) => sum + x * x, 0);
  return (
    power(samples.map((x, i) => x - (samples[i - 1] ?? 0))) / power(samples)
  );
};

test("until it's loaded, they play from their settings", () => {
  assert.equal(heard(setNamed("Keys").tap), undefined);
  lib.prepare();
  assert.ok(heard(setNamed("Keys").tap).length > 1000);
});

for (const [name, count] of Object.entries(SETS))
  test(`${name}: the preset it's closest to, with ${count} real ones`, () => {
    const set = whole(originals, { preset: name });
    assert.equal(soundIds.filter((id) => set[id].real).length, count);
    for (const id of soundIds) {
      const { real, volume, ...rest } = set[id];
      const like = setNamed(LIKE[name])[id];
      if (!real) assert.ok(same(set[id], like), id);
      assert.ok(same({ ...rest, volume: like.volume }, like), id);
      assert.ok(volume > 0.02 && volume <= 1, `${id}'s volume is ${volume}`);
      assert.equal(!!heard(set[id]), !!real, id);
      if (!real) continue;
      assert.equal(lib.comesAs(set[id]).id, id);
      // About as long as it says, and all of it there.
      const seconds = heard(set[id]).length / 48000;
      assert.ok(Math.abs(seconds - lib.length(set[id])) < 0.002, id);
    }
  });

// An app keeps its sounds, so once a set is out it can't change. `PIN=1 pnpm
// test` writes down a new one: never do that to make this pass.
const PINNED = new URL("../src/lib/sound/struck/pinned.json", import.meta.url);
test("they sound as they always have", () => {
  const now = {};
  for (const name of Object.keys(SETS))
    for (const id of soundIds) {
      const sound = setNamed(name)[id];
      if (!sound.real) continue;
      const samples = heard(sound);
      now[`${name} ${id}`] = [
        sound.volume,
        samples.length,
        lib.loudnessOf(samples, 48000),
        edge(samples) * 1000,
      ].map((x) => Number(x.toPrecision(4)));
    }
  if (process.env.PIN) writeFileSync(PINNED, `${JSON.stringify(now)}\n`);
  const was = JSON.parse(readFileSync(PINNED, "utf8"));
  assert.deepEqual(Object.keys(now), Object.keys(was));
  for (const [name, values] of Object.entries(was))
    values.forEach((value, i) =>
      assert.ok(
        Math.abs(now[name][i] - value) <= Math.abs(value) * 0.005,
        `${name}: ${value} is now ${now[name][i]}`,
      ),
    );
});

test("the sliders move real ones the way they say", () => {
  // Info, as it has a note: a press is mostly the case, which hardly moves.
  const tap = setNamed("Keys").info;
  const usual = heard(tap);
  const at = (values, options) => heard({ ...tap, ...values }, options);
  assert.ok(crossings(at({ pitch: tap.pitch * 2 })) > crossings(usual) * 1.5);
  assert.ok(crossings(at({}, { transpose: -12 })) < crossings(usual) * 0.75);
  assert.ok(at({ decay: tap.decay / 2 }).length < usual.length * 0.7);
  // A softer strike is rounder, and as loud.
  const [soft, hard] = [at({ strike: 0 }), at({ strike: 1 })];
  assert.ok(edge(soft) < edge(hard) * 0.8);
  const loudness = (samples) => lib.loudnessOf(samples, 48000);
  assert.ok(Math.abs(loudness(soft) - loudness(hard)) < 2);
  // A lower one rings for longer, and has to be let.
  const low = at({ pitch: tap.pitch / 4 });
  const last = low.slice(-240).reduce((a, x) => Math.max(a, Math.abs(x)), 0);
  assert.ok(last < 0.002, `ends at ${last}`);
});

test("every set of sliders gives numbers", () => {
  for (const name of Object.keys(SETS))
    for (const mix of [
      { pitch: 12, length: 100, loudness: 100, brightness: 100, room: 100 },
      {
        pitch: -12,
        length: -100,
        loudness: -100,
        brightness: -100,
        room: -100,
      },
    ]) {
      const set = whole(originals, { preset: name, ...mix });
      for (const id of soundIds)
        for (const x of heard(set[id]) ?? [])
          if (!Number.isFinite(x)) assert.fail(`${name} ${id}`);
    }
});

/** What the panel plays for its work. */
function played(work) {
  const own = lib.applyMix(work.base, work.mix);
  const sounds = lib.applyOwn(lib.applyLinks(own, work.links), work);
  return { ...work, sounds };
}
const inApp = (given) => {
  const own = lib.complete(originals, given.sounds);
  const { all } = given.changes ?? {};
  return lib.withChanges(
    { ...own, ...(all && whole(own, all)) },
    given.changes,
  );
};

const APPS = {
  "nothing yet": {},
  "a real set": { changes: { all: { preset: "Keys" } } },
  "a real set, moved": {
    changes: {
      all: { preset: "Keys", pitch: 3, length: 20 },
      tap: { decay: 120 },
      mine: { from: "tap", pitch: 300 },
    },
  },
  "a sound of its own": {
    sounds: { mine: { pitch: 300, material: "wood" } },
    changes: { all: { preset: "Keys" }, open: { from: "tap" } },
  },
  "one real sound": { changes: { tap: { real: "key tap" } } },
  "a real set with one that isn't": {
    changes: { all: { preset: "Keys" }, tap: { real: "none" } },
  },
};

for (const [what, given] of Object.entries(APPS)) {
  const was = played(lib.inPanel(given));
  test(`the panel has ${what} as the code does`, () => {
    const app = inApp(given);
    for (const id of soundIds) assert.ok(same(was.sounds[id], app[id]), id);
    for (const [key, part] of Object.entries(was.parts ?? {}))
      assert.ok(same(lib.partSound(was.sounds, part), app[key]), key);
    assert.deepEqual(lib.newsFor(given, was, was), { sounds: {} });
  });
  test(`the browser keeps ${what}`, () => {
    const saved = JSON.parse(JSON.stringify(lib.pack(was)));
    assert.ok(same(played(lib.unpack(saved)).sounds, was.sounds));
  });
  for (const preset of [...Object.keys(SETS), "Glass"])
    test(`from ${what} to ${preset}, the code says exactly that`, () => {
      const now = played({ ...was, base: setNamed(preset) });
      const news = lib.newsFor(given, was, now);
      assert.equal(news.all?.now?.preset ?? preset, preset);
      const changes = JSON.parse(JSON.stringify(lib.withNews(given, news)));
      const app = inApp({ ...given, changes });
      for (const id of soundIds)
        assert.ok(same(app[id], now.sounds[id]), `${id} differs`);
      for (const [key, part] of Object.entries(now.parts ?? {}))
        assert.ok(same(app[key], lib.partSound(now.sounds, part)), key);
    });
}

test("the panel only shows what changes a real one", () => {
  const shown = (sound) =>
    lib.groups.flatMap(({ controls }) =>
      controls.filter(({ when }) => when(sound)).map(({ key }) => key),
    );
  assert.deepEqual(shown(setNamed("Keys").tap), [
    "strike",
    "pitch",
    "vary",
    "volume",
    "decay",
    "filter",
    "drive",
    "room",
    "echo",
    "pan",
  ]);
  assert.ok(shown(setNamed("Switch").tap).includes("material"));
});
