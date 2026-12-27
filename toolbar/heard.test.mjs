import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { Element, find, load, open } from "./recorded/page.mjs";

// Which press a sound that the app's code plays is for, on a recorded page. A
// wrong link is worse than none.

const kept = new Map();
let listeners;
beforeEach(() => {
  kept.clear();
  listeners = [];
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
    },
    window: { addEventListener: (type, run) => listeners.push([type, run]) },
    Node: Element,
    HTMLInputElement: class {},
  });
});

/** The panel on a page that was just loaded. */
async function start(name) {
  const heard = await load("heard");
  open(name);
  listeners = [];
  heard.watch();
  return heard;
}

function press(element) {
  const event = {
    type: "pointerdown",
    isTrusted: true,
    target: element,
    composedPath: () => [element],
  };
  for (const [type, run] of listeners) if (type === event.type) run(event);
}

test("links a sound to the press before it, and remembers that", async () => {
  for (const name of ["react-18", "react-19", "vue", "svelte"]) {
    kept.clear();
    let { heardFrom, leadsTo, wasNew } = await start(name);
    const more = find("more");
    assert.deepEqual(heardFrom(more, []).names, []);
    press(more);
    assert.equal(leadsTo("success"), more, name);
    assert.equal(wasNew(), true);
    assert.deepEqual(heardFrom(more, []).names, ["success"]);

    // By its place in the code, or its component and owner.
    ({ heardFrom } = await start(name));
    assert.notEqual(find("more"), more);
    assert.deepEqual(heardFrom(find("more"), []).names, ["success"], name);
    assert.deepEqual(heardFrom(find("Save"), []).names, []);
  }
});

test("the rows of a list do the same", async () => {
  const { heardFrom, leadsTo } = await start("react-19");
  press(find("Open a"));
  leadsTo("copy");
  assert.deepEqual(heardFrom(find("Open b"), []).names, ["copy"]);
});

test("links nothing when it can be for either of two", async () => {
  const { heardFrom, leadsTo } = await start("react-19");
  press(find("more"));
  press(find("Save"));
  assert.equal(leadsTo("success"), null);
  assert.deepEqual(heardFrom(find("more"), []).names, []);
});

test("goes by what the code says it plays", async () => {
  const { declared, heardFrom } = await start("react-19");
  const more = find("more");
  assert.equal(declared(more), null);
  more.given.set("data-plays", "success nothing-like-it failure");
  assert.deepEqual(declared(more), ["success", "failure"]);
  assert.deepEqual(heardFrom(more, []).names, ["success", "failure"]);
});
