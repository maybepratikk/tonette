import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { find, load, open } from "./recorded/page.mjs";

// From a picked element to everything like it, to its place in the code, and to
// what's said and saved about it. The pages are recorded from real ones.

const kept = new Map();
globalThis.localStorage = {
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => kept.set(key, value),
};
beforeEach(() => kept.clear());

const {
  inPanel,
  isPart,
  ownOf,
  partOf,
  pickedFrom,
  placeOf,
  promptFor,
  saveAll,
  toMark,
} = await load("find", "picked", "place", "prompt", "changes", "save");

/** What a picked one can be taken as, by `all` and `only`. */
function taken(what) {
  const { scopes } = pickedFrom(find(what), {}, {});
  return Object.fromEntries(scopes.map((scope) => [scope.id, scope]));
}

test("a component is all of its elements, or only this one", () => {
  for (const [name, component, words] of [
    ["react-18", "TileButton", ["One", "Two"]],
    ["react-19", "TileButton", ["One", "Two"]],
    ["react-server", "Card", ["Monthly", "Yearly"]],
    ["vue", "TileButton", ["One", "Two"]],
    ["svelte", "TileButton", ["One", "Two"]],
  ]) {
    open(name);
    const [first, second] = words.map(find);
    const { all, only } = taken(words[1]);
    assert.equal(all.name, component, name);
    assert.equal(all.part.where.by, "component");
    // In Svelte the only thing in a button is taken for all of it as well.
    const buttons = all.elements().filter((one) => one.localName === "button");
    assert.ok(name === "svelte" || buttons.length === all.elements().length);
    assert.deepEqual(buttons, [first, second], name);
    assert.deepEqual(only.elements(), [second], name);
    assert.equal(isPart(first, all.part.where), true);
    assert.equal(isPart(first, only.part.where), false);
    // The one that's only this one goes first.
    const parts = { all: all.part, only: only.part };
    assert.equal(partOf(first, parts), "all");
    assert.equal(partOf(second, parts), "only");
  }
});

test("rows are the ones made in the same place", () => {
  for (const name of ["react-18", "react-19", "vue", "svelte"]) {
    open(name);
    const { all, only } = taken("Open b");
    assert.equal(all.part.where.by, "source", name);
    assert.equal(all.part.where.owner, "App");
    assert.deepEqual(all.elements(), [find("Open a"), find("Open b")]);
    assert.deepEqual(only.elements(), [find("Open b")]);
    assert.equal(only.part.where.nth, 2);
  }
});

test("without a line, rows are the ones that look alike", () => {
  open("vue-without-helper");
  const { all } = taken("Open b");
  assert.equal(all.part.where.by, "shape");
  assert.deepEqual(all.elements(), [find("Open a"), find("Open b")]);
});

test("Save only gets a place that's certain", async () => {
  open("vue");
  const at = async (what, id) => {
    const { [id]: scope } = taken(what);
    return placeOf(scope.part.where, scope.elements());
  };
  // Every tile: the button in the component itself.
  assert.deepEqual(await at("tile", "all"), {
    place: "src/TileButton.vue:6",
    column: 3,
    code: "254gfi659m",
    tag: "button",
    within: "TileButton",
  });
  // Only the one that Save is: where that's used, and what it hands it on to.
  assert.deepEqual(await at("Save", "only"), {
    place: "src/App.vue:14",
    column: 5,
    code: "1ej630vomr0",
    within: "App",
    tag: "SaveButton",
    through: {
      place: "src/SaveButton.vue:6",
      column: 3,
      code: "1nhgdz9pr9r",
      tag: "button",
    },
  });
  // The other tile, or row, would change along with it.
  assert.equal(await at("tile", "only"), undefined);
  assert.equal(await at("Open a", "only"), undefined);
  open("vue-without-helper");
  assert.equal(await at("tile", "all"), undefined);
});

/** The panel with this part changed, from an app that gives nothing. */
function changed(key, part) {
  const given = {};
  const sounds = ownOf(given);
  const was = { ...inPanel(given), sounds };
  return { given, was, now: { ...was, parts: { [key]: part } } };
}

test("what's changed on a part is asked for until its elements have it", () => {
  open("react-18");
  const { all } = taken("Open a");
  const part = { ...all.part, from: "open" };
  part.where.source = "src/app.jsx:23";
  const saving = changed("row", part);
  assert.match(
    promptFor(saving),
    /^- The 2 buttons like "Open a" \(src\/app\.jsx:23\): play Open$/m,
  );
  for (const row of all.elements()) row.given.set("data-sound", "open");
  assert.deepEqual(toMark(saving.now), []);
});

test("Save sends the place of a part, or says that it's left", async () => {
  open("vue");
  const asked = [];
  process.env.TONETTE_HELPER = "http://helper/";
  globalThis.fetch = async (address, { body }) => {
    const { save } = JSON.parse(body);
    asked.push([address, save]);
    const marks = save.marks.map(({ key }) => key);
    return Response.json({ changes: save.next, marks, wrote: true });
  };
  const { all } = taken("tile");
  const part = { ...all.part, from: "open" };
  const { was, now } = changed("tile", part);
  const left = await saveAll({ given: {}, was, now });
  assert.deepEqual([left.marked, left.left], [[], 1]);

  part.where.at = await placeOf(part.where, all.elements());
  const saved = await saveAll({ given: {}, was, now });
  assert.deepEqual([saved.marked, saved.left], [["tile"], 0]);
  const [address, { marks }] = asked.at(-1);
  assert.equal(address, "http://helper/");
  assert.deepEqual(marks, [
    {
      ...part.where.at,
      key: "tile",
      name: "open",
      only: false,
      text: "One",
      attributes: {
        class: "tile",
        "data-tonette-at": "src/TileButton.vue:6:3 254gfi659m",
      },
    },
  ]);
});
