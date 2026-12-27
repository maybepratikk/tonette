// `pnpm test`: what the build takes for a change to people's sounds, and what
// for something new.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, linesOf, withLines } from "./pinned.mjs";

const rules = {
  defaults: { pitch: 440, volume: 0.6, shimmer: 0 },
  stepOf: (key) => ({ pitch: 1, volume: 0.01, shimmer: 0.1 })[key] ?? 0,
};
const ORIGINAL = "{}";
const WOOD = '{"preset":"Wood"}';
const GLASS = '{"preset":"Glass"}';
const sets = () => ({
  [ORIGINAL]: {
    tap: { pitch: 430, volume: 0.6, wave: "sine" },
    open: { pitch: 300, volume: 0.5, wave: "sine" },
  },
  [WOOD]: {
    tap: { pitch: 520, volume: 0.6, wave: "sine" },
    open: { pitch: 400, volume: 0.5, wave: "sine" },
  },
});
/** What's said once these sets are changed by `change`. */
function after(change, was = sets()) {
  const is = structuredClone(was);
  return compare(was, change(is) ?? is, rules);
}
const each = (all, change) =>
  Object.values(all).flatMap(Object.values).forEach(change);

test("nothing changed", () => {
  assert.deepEqual(
    after(() => {}),
    { differences: [], additions: {}, added: [] },
  );
});

test("a value that changed is a difference", () => {
  const { differences, added } = after((is) => {
    is[WOOD].tap.pitch = 540;
    is[ORIGINAL].open.wave = "square";
  });
  assert.deepEqual(differences, [
    "open's wave was sine and is square, with {}",
    `tap's pitch was 520 and is 540, with ${WOOD}`,
  ]);
  assert.deepEqual(added, []);
});

test("a setting, sound or preset that's gone is a difference", () => {
  for (const [change, count] of [
    [(is) => delete is[WOOD].tap.volume && is, 1],
    [(is) => delete is[WOOD].tap && is, 1],
    [(is) => delete is[WOOD] && is, 2],
  ])
    assert.equal(after(change).differences.length, count);
});

test("a new setting at its default is new", () => {
  const { differences, added, additions } = after((is) =>
    each(is, (sound) => (sound.shimmer = 0)),
  );
  assert.deepEqual(differences, []);
  assert.deepEqual(added, ["the setting shimmer"]);
  assert.deepEqual(additions[WOOD], {
    tap: { shimmer: 0 },
    open: { shimmer: 0 },
  });
});

test("a new setting that isn't at its default is a difference", () => {
  // One step off isn't rounding here, and neither is one without a default.
  const { differences, added } = after((is) => {
    is[WOOD].tap.shimmer = 0.1;
    is[WOOD].open.unknown = 1;
  });
  assert.equal(differences.length, 2);
  assert.deepEqual(added, []);
});

test("a new sound is new, whatever its settings", () => {
  const { differences, added, additions } = after((is) => {
    for (const all of Object.values(is)) all.coin = { pitch: 900, shimmer: 1 };
  });
  assert.deepEqual(differences, []);
  assert.deepEqual(added, ["the sound coin"]);
  assert.deepEqual(additions[ORIGINAL], { coin: { pitch: 900, shimmer: 1 } });
});

test("a new preset is new wherever it's put", () => {
  const { differences, added } = after((is) => ({
    [ORIGINAL]: is[ORIGINAL],
    [GLASS]: { tap: { pitch: 1400 }, open: { pitch: 1200 } },
    [WOOD]: is[WOOD],
  }));
  assert.deepEqual(differences, []);
  assert.deepEqual(added, ["the preset Glass"]);
});

test("what's new doesn't hide a change", () => {
  const { differences } = after((is) => {
    each(is, (sound) => (sound.shimmer = 0));
    is[GLASS] = { tap: { pitch: 1400 } };
    is[WOOD].coin = { pitch: 900 };
    is[WOOD].tap.pitch = 540;
  });
  assert.equal(differences.length, 1);
});

test("what's new can't change once it's pinned", () => {
  const is = sets();
  each(is, (sound) => (sound.shimmer = 0));
  is[GLASS] = { tap: { pitch: 1400 }, open: { pitch: 1200 } };
  for (const all of Object.values(is)) all.coin = { pitch: 900 };
  const { additions } = compare(sets(), is, rules);
  const was = withLines(sets(), linesOf(additions));

  assert.deepEqual(
    after(() => {}, was),
    { differences: [], additions: {}, added: [] },
  );
  for (const change of [
    (is) => void (is[GLASS].tap.pitch = 1500),
    (is) => void (is[WOOD].coin.pitch = 950),
    (is) => void (is[WOOD].tap.shimmer = 1),
    (is) => void delete is[WOOD].coin,
    (is) => void delete is[GLASS],
  ])
    assert.notDeepEqual(after(change, was).differences, []);
});

test("a line can't change what was pinned before it", () => {
  const lines = linesOf({ [WOOD]: { tap: { pitch: 1, shimmer: 0 } } });
  const { tap } = withLines(sets(), lines)[WOOD];
  assert.deepEqual(tap, { ...sets()[WOOD].tap, shimmer: 0 });
});

test("up to ten values may be a step off, each in one set", () => {
  const many = {
    [ORIGINAL]: Object.fromEntries(
      Array.from({ length: 12 }, (_, at) => [`s${at}`, { pitch: 100 + at }]),
    ),
  };
  const off = (count) => (is) => {
    for (let at = 0; at < count; at++) is[ORIGINAL][`s${at}`].pitch++;
    // What's new isn't counted, and leaves no room for more.
    for (let at = 0; at < 20; at++) is[ORIGINAL][`new${at}`] = { pitch: 1 };
  };
  assert.equal(after(off(10), many).differences.length, 0);
  assert.equal(after(off(11), many).differences.length, 11);

  const twice = after((is) => {
    is[ORIGINAL].tap.pitch++;
    is[WOOD].tap.pitch++;
  });
  assert.equal(twice.differences.length, 1);
});
