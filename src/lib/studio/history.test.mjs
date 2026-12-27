import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// What counts as one change, and that a change to any field of the work is one.

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { makeHistory } from "@/lib/studio/history";
      export { pack, unpack, workOf } from "@/lib/studio/saved";
      export { originals } from "@/lib/sound/sounds";
      export { flat } from "@/lib/sound/set";
      export { asItCame } from "@/lib/sound/family";`,
    resolveDir: ".",
  },
  bundle: true,
  write: false,
  format: "esm",
  tsconfig: "tsconfig.json",
});
const { asItCame, flat, makeHistory, originals, pack, unpack, workOf } =
  await import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
  );

const start = {
  ...workOf({
    base: originals,
    mix: flat,
    links: asItCame,
    edits: {},
    detached: {},
  }),
  own: originals,
  set: originals,
  sounds: originals,
  past: [],
  future: [],
};

/** Another value for each field of the work. */
const other = {
  base: { ...originals, tap: { ...originals.tap, pitch: 500 } },
  mix: { ...flat, pitch: 2 },
  links: { ...asItCame, moves: { pitch: 2 } },
  edits: { tap: { pitch: 500 } },
  detached: { tap: { pitch: 500 } },
  match: { site: "linear.app", found: {} },
  parts: { go: { label: "Go", from: "tap" } },
  hover: true,
  pointing: { tap: false },
};

/** A history with what it's at, and changes by name or by what they set. */
function begin() {
  const history = makeHistory();
  let now = start;
  return {
    history,
    now: () => now,
    pitch(pitch, time, control = "all pitch") {
      const next = { ...now, mix: { ...flat, pitch } };
      const made = history.change(now, next, { label: "pitch", control }, time);
      now = { ...now, ...made };
      return made;
    },
    step(from, to) {
      const taken = history.step(now, from, to);
      if (taken) now = { ...now, ...taken.work, ...taken.steps };
      return taken?.about.label;
    },
  };
}

test("there's a value here for every field", () => {
  assert.deepEqual(Object.keys(other).sort(), Object.keys(workOf({})).sort());
});

for (const [field, value] of Object.entries(other))
  test(`a change to only ${field} is kept, saved and undone`, () => {
    const history = makeHistory();
    const next = { ...start, [field]: value };
    const made = history.change(start, next, { label: field }, 0);
    assert.deepEqual(made[field], value);
    assert.equal(made.past.length, 1);
    assert.deepEqual(
      unpack(JSON.parse(JSON.stringify(pack(made))))[field],
      value,
    );

    const back = history.step(made, "past", "future");
    assert.deepEqual(back.work, workOf(start));
    const undone = { ...made, ...back.work, ...back.steps };
    const again = history.step(undone, "future", "past");
    assert.deepEqual(again.work[field], value);
    assert.equal(again.about.label, field);
    assert.equal(
      history.change(made, { ...made }, { label: "" }, 0),
      undefined,
    );
  });

for (const [field, value] of Object.entries(other))
  if (field !== "edits")
    test(`a drag that also changes ${field} isn't back where it began`, () => {
      const { history, now, pitch } = begin();
      history.pressDown(1000);
      pitch(2, 1010);
      const next = { ...start, [field]: value };
      const what = { label: "pitch", control: "all pitch" };
      const made = history.change(now(), next, what, 1020);
      assert.equal(made.past.length, 1);
      assert.deepEqual(made[field], value);
    });

test("a drag counts once, however long it takes", () => {
  const { history, now, pitch, step } = begin();
  history.pressDown(1000);
  pitch(1, 1010);
  pitch(2, 1020);
  pitch(3, 9000);
  history.letGo();
  assert.equal(now().past.length, 1);
  assert.equal(step("past", "future"), "pitch");
  assert.equal(now().mix.pitch, 0);
  assert.equal(step("future", "past"), "pitch");
  assert.equal(now().mix.pitch, 3);
});

test("the next drag is another change, unless it's a double-click", () => {
  const { history, now, pitch } = begin();
  const drag = (to, time) => {
    history.pressDown(time);
    pitch(to, time + 10);
    history.letGo();
  };
  drag(1, 1000);
  drag(2, 1300);
  assert.equal(now().past.length, 1);
  drag(3, 1701);
  assert.equal(now().past.length, 2);
});

test("keys count once until there's a pause", () => {
  const { now, pitch } = begin();
  pitch(1, 1000);
  pitch(2, 1799);
  pitch(3, 2598);
  assert.equal(now().past.length, 1);
  pitch(4, 3398);
  assert.equal(now().past.length, 2);
});

test("another control is another change", () => {
  const { history, now, pitch } = begin();
  history.pressDown(1000);
  pitch(1, 1010);
  pitch(2, 1020, "tap pitch");
  pitch(3, 1030, "all pitch");
  assert.equal(now().past.length, 3);
});

test("a drag back to where it began is no change", () => {
  const { history, now, pitch, step } = begin();
  pitch(5, 0);
  step("past", "future");
  const { past, future } = now();
  history.pressDown(1000);
  pitch(1, 1010);
  assert.equal(now().future.length, 0);
  pitch(0, 1020);
  // Also what redo had is there again.
  assert.equal(now().past, past);
  assert.equal(now().future, future);
  assert.equal(now().mix.pitch, 0);
});

test("a drag goes on as a new change after undo", () => {
  const { history, now, pitch, step } = begin();
  history.pressDown(1000);
  pitch(1, 1010);
  step("past", "future");
  pitch(2, 1020);
  assert.equal(now().past.length, 1);
  assert.equal(now().past[0].mix.pitch, 0);
  history.end();
  pitch(3, 1030);
  assert.equal(now().past.length, 2);
});

test("it knows the last hundred", () => {
  const { now, pitch } = begin();
  for (let i = 1; i <= 120; i++) pitch(i, i * 1000);
  assert.equal(now().past.length, 100);
  assert.equal(now().past[0].mix.pitch, 20);
});

test("there's nothing to undo or redo at first", () => {
  const { step } = begin();
  assert.equal(step("past", "future"), undefined);
  assert.equal(step("future", "past"), undefined);
});
