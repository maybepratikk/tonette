import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { moments } from "../library/moments.mjs";
import { sounds as things } from "../library/things/sounds.mjs";

// A preset of the library in an app: what each name plays, what the panel makes
// of it, and what it writes in the code.

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { allChanges, withPreset } from "@/lib/sound/files";
      export { asItComes } from "@/lib/sound/file-sound";
      export { shape, fadeFor } from "@/lib/sound/shape-file";
      export { complete, withChanges } from "@/lib/studio/changes";
      export { whole } from "@/lib/studio/whole";
      export { originals, soundIds, down, up } from "@/lib/sound/sounds";
      export { applyOwn } from "@/lib/sound/family";
      export { applyMix, flat } from "@/lib/sound/set";
      export { setNamed } from "@/lib/sound/struck/sets";
      export { arrived, inPanel, newsFor, ownOf, withNews, withPicked } from "./toolbar/changes";
      export { fromLibrary, kinds, pickedIn, follow } from "@/lib/studio/panel-presets";
      export { movedTo } from "@/lib/studio/saving";
      export { shownFor, controls } from "@/lib/sound/controls";
      export { applyLinks } from "@/lib/sound/family";
      export { partSound } from "@/lib/studio/parts";
      export { schedule, length } from "@/lib/sound/engine";
    `,
    resolveDir: ".",
  },
  bundle: true,
  write: false,
  format: "esm",
  tsconfig: "tsconfig.json",
});
const it = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);
const library = JSON.parse(
  await (
    await import("node:fs/promises")
  ).readFile("src/lib/library/library.json", "utf8"),
);
const { takes: upright } = {
  takes: Object.fromEntries(
    Object.entries(library.sets.find(({ id }) => id === "upright").sounds).map(
      ([name, { takes = 1 }]) => [name, takes],
    ),
  ),
};
const preset = { name: "Upright", folder: "/sounds/upright/", takes: upright };

/** What the app plays, as `give` works it out. */
function plays(given) {
  const all = it.withPreset(given);
  const changes = it.allChanges(all);
  const own = it.complete(it.originals, all.sounds);
  const set = changes.all ? it.whole(own, changes.all) : {};
  return it.withChanges({ ...own, ...set }, changes);
}
/** What the panel has, with what it plays. */
function panel(given, change = (work) => work) {
  const work = change(it.inPanel(it.withPreset(given)));
  const set = it.applyLinks(it.applyMix(work.base, work.mix), work.links);
  return { ...work, sounds: it.applyOwn(set, work) };
}
const file = (name) => `/sounds/upright/${name}`;

test("every sound of the library goes with one of the package's on purpose", () => {
  const all = [...moments, ...things];
  const takes = Object.fromEntries(all.map(({ id }) => [id, 1]));
  const { sounds, under } = it.withPreset({ preset: { ...preset, takes } });
  for (const { id, sound } of all) {
    assert.ok(it.soundIds.includes(sound), `${id} goes with ${sound}`);
    assert.equal(under[id]?.from ?? id, sound, id);
  }
  // Each of ours has a file of its own, and none has to stand in for another.
  const files = it.soundIds.map((id) => sounds[id].real.split("/").at(-1));
  assert.equal(new Set(files).size, it.soundIds.length);
  for (const file of files) assert.ok(file in takes, file);
  // And a file one of ours plays goes with that one, but for two that are
  // borrowed: a tab is a choice, though Rate has its file, and Count has the
  // one for a step down.
  const borrowed = files.flatMap((file, i) =>
    file in under && under[file].from !== it.soundIds[i]
      ? [[it.soundIds[i], file, under[file].from]]
      : [],
  );
  assert.deepEqual(borrowed, [
    ["rate", "tab", "select"],
    ["count", "step-down", "step"],
  ]);
});

test("every one of our sounds is a file of the preset", () => {
  const sounds = plays({ preset });
  const expected = { tap: "click", toggle: "toggle-on", tick: "slide" };
  for (const id of it.soundIds) {
    assert.ok(sounds[id].real.startsWith("/sounds/upright/"), id);
    assert.ok(sounds[id].real.slice(16) in upright, sounds[id].real);
    if (id in upright) assert.equal(sounds[id].real, file(id));
  }
  for (const [id, name] of Object.entries(expected))
    assert.equal(sounds[id].real, file(name));
});

test("every name in the library plays its own file", () => {
  const sounds = plays({ preset });
  for (const name of Object.keys(upright))
    assert.equal(sounds[name].real, file(name));
});

test("a preset with only some of them never plays anything else", () => {
  const some = { ...preset, takes: { click: 3, success: 1, paid: 1 } };
  const sounds = plays({ preset: some });
  assert.equal(sounds.toggle.real, file("click"));
  assert.equal(sounds.complete.real, file("success"));
  assert.equal(sounds.paid.real, file("paid"));
  for (const id of it.soundIds) assert.ok(sounds[id].real.includes("/"), id);
  assert.equal(sounds.error.real, "/");
});

test("an app without a preset is as it was", () => {
  const given = { sounds: { tap: { pitch: 300 } }, changes: { all: {} } };
  assert.equal(it.withPreset(given), given);
  assert.equal(it.allChanges(given), given.changes);
});

test("what’s changed about all of them reaches every name", () => {
  const changes = { all: { pitch: 3, length: -40, loudness: 50, room: 20 } };
  const { tap, paid, ...rest } = plays({ preset, changes });
  assert.ok(Math.abs(tap.pitch - 440 * 2 ** (3 / 12)) < 1);
  assert.ok(tap.decay < 1000 && tap.volume > 0.5 && tap.room > 0);
  assert.deepEqual({ ...paid, real: tap.real }, tap);
  for (const name of Object.keys(upright))
    if (name in rest)
      assert.deepEqual({ ...rest[name], real: tap.real }, tap, name);
});

test("the rest go with the sound they’re closest to", () => {
  const changes = { success: { volume: 0.2 } };
  const { paid, press, success } = plays({ preset, changes });
  assert.deepEqual(
    [paid.volume, success.volume, press.volume],
    [0.2, 0.2, 0.5],
  );
  assert.equal(paid.real, file("paid"));
  const own = plays({ preset, changes: { paid: { pitch: 330 } } });
  assert.deepEqual([own.paid.real, own.paid.pitch], [file("paid"), 330]);
  const other = plays({ preset, changes: { paid: { from: "like" } } });
  assert.equal(other.paid.real, file("like"));
});

test("Glass is Glass all over, whatever the app had", () => {
  const sounds = plays({ preset, changes: { all: { preset: "Glass" } } });
  const glass = it.setNamed("Glass");
  assert.deepEqual(sounds.tap, glass.tap);
  assert.deepEqual(sounds.paid, glass.success);
  for (const name of Object.keys(upright))
    assert.ok(!sounds[name].real, `${name} is still a file`);
});

test("the panel plays what the app does, and has nothing to save", () => {
  for (const changes of [
    undefined,
    { all: { pitch: 2, brightness: 30 } },
    { success: { volume: 0.3 }, paid: { pitch: 300 } },
    { all: { preset: "Keys" } },
    { paid: { from: "like", decay: 500 }, press: { from: "none" } },
  ]) {
    const given = { preset, changes };
    const now = panel(given);
    const app = plays(given);
    for (const id of it.soundIds) assert.deepEqual(now.sounds[id], app[id], id);
    for (const [name, part] of Object.entries(now.parts))
      if (part.from !== null)
        assert.deepEqual(it.partSound(now.sounds, part), app[name], name);
    const news = it.newsFor(it.withPreset(given), now, now);
    assert.deepEqual(news, { sounds: {} }, JSON.stringify(changes));
  }
});

test("saves only what someone changed, without where the files are", () => {
  const given = { preset };
  const all = it.withPreset(given);
  const was = panel(given);
  const say = (change) =>
    it.withNews(all, it.newsFor(all, was, panel(given, change)));
  assert.deepEqual(
    say((work) => ({ ...work, mix: { ...it.flat, pitch: 2 } })),
    { all: { pitch: 2 } },
  );
  assert.deepEqual(
    say((work) => ({ ...work, base: it.setNamed("Glass") })),
    { all: { preset: "Glass" } },
  );
  assert.deepEqual(
    say((work) => ({ ...work, detached: { success: { volume: 0.2 } } })),
    { success: { volume: 0.2 } },
  );
  const paid = (work) => ({
    ...work,
    parts: {
      ...work.parts,
      paid: {
        ...work.parts.paid,
        detached: { ...work.parts.paid.detached, volume: 0.2 },
      },
    },
  });
  assert.deepEqual(say(paid), { paid: { volume: 0.2 } });
  // And what it says plays the same.
  const next = { preset, changes: say(paid) };
  assert.equal(plays(next).paid.volume, 0.2);
  assert.equal(plays(next).paid.real, file("paid"));
});

test("a sound that plays another’s file says which, not where", () => {
  const given = { preset };
  const all = it.withPreset(given);
  const was = panel(given);
  const swap = (more) => (work) => ({
    ...work,
    detached: { tap: { real: file("success"), ...more } },
  });
  for (const [more, tap] of [
    [{}, { from: "success" }],
    [{ volume: 0.2 }, { from: "success", volume: 0.2 }],
  ]) {
    const next = it.withNews(
      all,
      it.newsFor(all, was, panel(given, swap(more))),
    );
    assert.deepEqual(next, { tap });
    const now = plays({ preset, changes: next });
    assert.equal(now.tap.real, file("success"));
    assert.equal(now.tap.volume, more.volume ?? now.success.volume);
  }
});

// ---- One of the library's, picked in the panel ----

const HOME = "https://library.test";
const pick = (id, sounds) => (work) => {
  const { preset, base } = it.fromLibrary(id, HOME, sounds);
  return { ...work, base, parts: it.follow(work.parts, preset) };
};

test("the list has what the library has, from where it is", () => {
  const { preset, base } = it.fromLibrary("upright", HOME);
  assert.equal(preset.name, "Upright");
  assert.deepEqual(preset.takes, upright);
  assert.equal(base.tap.real, `${HOME}/library/upright/click`);
  assert.equal(it.pickedIn(base).id, "upright");
  // It's known by where its files are, so not an app's own copy.
  assert.equal(
    it.pickedIn(
      it.withPreset({
        preset: {
          ...preset,
          folder: "/sounds/upright",
        },
      }).sounds,
    ),
    undefined,
  );
  assert.equal(it.pickedIn(it.originals), undefined);
});

test("a picked preset is all there is to save, in any app", () => {
  for (const given of [
    {},
    { changes: { all: { preset: "Glass" } } },
    { preset },
    { sounds: { tap: { pitch: 300 } } },
  ]) {
    const all = it.withPreset(given);
    const was = panel(given);
    const now = panel(given, pick("halo", given.sounds));
    const saving = it.withPicked({ given: all, was, now });
    assert.equal(saving.preset.id, "halo");
    assert.deepEqual(
      it.newsFor(saving.given, saving.was, now),
      { sounds: {} },
      JSON.stringify(given.changes),
    );
  }
});

test("with what was changed about it, and what the app had changed", () => {
  const given = { preset, changes: { paid: { volume: 0.2 } } };
  const all = it.withPreset(given);
  const was = panel(given);
  const now = panel(given, (work) => ({
    ...pick("halo")(work),
    mix: { ...it.flat, pitch: 2 },
    detached: { tap: { real: `${HOME}/library/halo/success` } },
  }));
  const saving = it.withPicked({ given: all, was, now });
  const next = it.withNews(
    saving.given,
    it.newsFor(saving.given, saving.was, now),
  );
  assert.deepEqual(next, {
    all: { pitch: 2 },
    paid: { volume: 0.2 },
    tap: { from: "success" },
  });
});

test("once the app has it, there’s nothing left, also after an undo", () => {
  const app = {
    preset: { name: "Halo", folder: "/sounds/halo", takes: upright },
  };
  const given = it.withPreset(app);
  for (const before of [{}, { preset }]) {
    const say = it.arrived(given);
    const now = panel(before, (work) => say(pick("halo")(work)));
    const was = panel(app);
    assert.equal(now.base.tap.real, "/sounds/halo/click");
    assert.equal(now.parts.paid.detached.real, "/sounds/halo/paid");
    assert.deepEqual(it.newsFor(given, was, now), { sounds: {} });
    // Also where one sound plays another's.
    const like = (folder) => ({ tap: { real: `${folder}/success` } });
    const swapped = panel(before, (work) =>
      say({ ...pick("halo")(work), detached: like(`${HOME}/library/halo`) }),
    );
    assert.deepEqual(swapped.detached, like("/sounds/halo"));
    assert.deepEqual(it.newsFor(given, was, swapped).sounds, {
      tap: { from: "success" },
    });
    // Another one that was only looked at is still that one.
    const other = panel(before, (work) => say(pick("marimba")(work)));
    assert.equal(it.pickedIn(other.base).id, "marimba");
  }
});

test("an app with a preset can go back to what the package has", () => {
  const given = { preset };
  const all = it.withPreset(given);
  const now = panel(given, (work) => ({ ...work, base: it.originals }));
  const next = it.withNews(all, it.newsFor(all, panel(given), now));
  assert.deepEqual(next, { all: { preset: "Original" } });
  assert.deepEqual(plays({ preset, changes: next }).tap, it.originals.tap);
  // Where that's what it has anyway, there's nothing to say.
  const plain = panel({});
  assert.deepEqual(it.newsFor(it.withPreset({}), plain, plain), { sounds: {} });
});

test("files that move are found again", () => {
  const from = `${HOME}/library/halo`;
  assert.deepEqual(
    it.movedTo(
      { all: { pitch: 2 }, paid: { real: `${from}/paid`, volume: 1 } },
      from,
      "/sounds/halo",
    ),
    { all: { pitch: 2 }, paid: { real: "/sounds/halo/paid", volume: 1 } },
  );
});

test("goes back to its files after a look at another preset", () => {
  const given = { preset, changes: { all: { preset: "Glass" } } };
  const all = it.withPreset(given);
  const was = panel(given);
  assert.ok(!it.partSound(was.sounds, was.parts.paid).real);
  const back = panel(given, (work) => ({ ...work, base: it.ownOf(all) }));
  assert.equal(back.sounds.tap.real, file("click"));
  assert.equal(it.partSound(back.sounds, back.parts.paid).real, file("paid"));
  assert.deepEqual(it.withNews(all, it.newsFor(all, was, back)), {});
});

test("its sliders say how far it is from how it comes", () => {
  const says = (key, value) => {
    const control = it.shownFor(
      it.controls.get(key),
      it.withPreset({ preset }).sounds.tap,
    );
    return [control.label, control.unit.format(value)];
  };
  assert.deepEqual(says("pitch", 440), ["Pitch", "0 st"]);
  assert.deepEqual(says("pitch", 880), ["Pitch", "+12 st"]);
  assert.deepEqual(says("decay", 500), ["Length", "-50%"]);
  assert.deepEqual(says("strike", 0.5), ["Brightness", "0%"]);
  const { when } = it.controls.get("gap");
  assert.ok(!when({ ...it.asItComes, notes: 2, real: file("click") }));
});

// ---- The shape of a file ----

const RATE = 48000;
/** Notes that ring and fade, each a second after the last. */
const ring = (count, per = 0.6) => {
  const side = new Float32Array(Math.round(RATE * per * count));
  for (let note = 0; note < count; note++)
    for (let i = 0; i < side.length - note * per * RATE; i++)
      side[Math.round(note * per * RATE) + i] +=
        0.4 *
        Math.exp((-i / RATE) * 12) *
        Math.sin((i * 2 * Math.PI * 700) / RATE);
  return side;
};
const loud = (side, from, to) => {
  let sum = 0;
  for (let i = Math.round(from * RATE); i < to * RATE; i++) sum += side[i] ** 2;
  return 10 * Math.log10(sum / ((to - from) * RATE) + 1e-12);
};

test("a file as it comes is left alone", () => {
  const side = ring(1);
  const [same] = it.shape([side], RATE, { longer: 1, harder: 0 });
  assert.deepEqual(same, side);
});

test("shorter fades sooner and starts as it did", () => {
  const side = ring(1);
  const [half] = it.shape([side], RATE, { longer: 0.5, harder: 0 });
  assert.ok(Math.abs(loud(half, 0, 0.02) - loud(side, 0, 0.02)) < 1.5);
  // It falls twice as fast.
  const falls = (one) => loud(one, 0.02, 0.06) - loud(one, 0.17, 0.21);
  assert.ok(Math.abs(falls(half) / falls(side) - 2) < 0.35, falls(half));
});

test("longer is heard for longer, and still ends", () => {
  const side = ring(1);
  const [long] = it.shape([side], RATE, { longer: 1.8, harder: 0 });
  assert.ok(loud(long, 0.2, 0.3) > loud(side, 0.2, 0.3) + 5);
  assert.ok(Math.abs(long.at(-1)) < 1e-4);
});

test("a second note is as loud as it was, however short they are", () => {
  const side = ring(3, 0.25);
  const [short] = it.shape([side], RATE, { longer: 0.35, harder: 0 });
  for (const at of [0, 0.25, 0.5])
    assert.ok(
      Math.abs(loud(short, at, at + 0.015) - loud(side, at, at + 0.015)) < 2.5,
      `${at}: ${loud(short, at, at + 0.015)} beside ${loud(side, at, at + 0.015)}`,
    );
  assert.ok(loud(short, 0.2, 0.24) < loud(side, 0.2, 0.24) - 10);
});

test("harder is brighter, and as loud", () => {
  const noise = Float32Array.from(
    { length: RATE / 4 },
    (_, i) => Math.sin(i * i * 0.37) * 0.2,
  );
  const above = (side) => {
    let sum = 0;
    for (let i = 1; i < side.length; i++) sum += (side[i] - side[i - 1]) ** 2;
    return sum;
  };
  const power = (side) => side.reduce((all, x) => all + x * x, 0);
  const [hard] = it.shape([noise], RATE, { longer: 1, harder: 1 });
  const [soft] = it.shape([noise], RATE, { longer: 1, harder: -1 });
  assert.ok(above(hard) > above(noise) && above(noise) > above(soft));
  for (const side of [hard, soft])
    assert.ok(Math.abs(power(side) / power(noise) - 1) < 1e-3);
});
