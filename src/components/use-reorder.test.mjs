// `pnpm test`: how a list is put in another order, by dragging and by keyboard.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// Without a page there's nothing to draw, so all it needs of React is that
// what's set is there the next time.
const { outputFiles } = await build({
  entryPoints: ["src/components/use-reorder.ts"],
  bundle: true,
  write: false,
  format: "esm",
  plugins: [
    {
      name: "react",
      setup(build) {
        build.onResolve({ filter: /^react$/ }, ({ path }) => ({
          path,
          namespace: "react",
        }));
        build.onLoad({ filter: /.*/, namespace: "react" }, () => ({
          contents: "export const useState = (first) => useState.now(first);",
        }));
      },
    },
  ],
  footer: { js: "export { useState };" },
});
const { useReorder: reorder, useState } = await import(
  `data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`
);

/** A list of three, and what it did since it was last asked. */
function list(options) {
  const kept = [];
  const did = [];
  const say = (what) => () => did.push(what);
  const draw = () => {
    let i = 0;
    useState.now = (first) => {
      const mine = i++;
      if (!(mine in kept)) kept[mine] = first;
      return [kept[mine], (next) => (kept[mine] = next)];
    };
    return reorder(["a", "b", "c"], {
      size: 10,
      onLift: say("lift"),
      onSwap: say("swap"),
      onDrop: say("drop"),
      onRefuse: say("refuse"),
      ...options,
    });
  };
  return {
    /** `a` at 0 pixels, and so on. */
    where: () =>
      Object.fromEntries(
        ["a", "b", "c"].map((one) => [one, draw()(one).offset]),
      ),
    send(one, type, how) {
      const event = {
        type,
        pointerId: 1,
        button: 0,
        currentTarget: { setPointerCapture() {} },
        preventDefault: say("kept"),
        ...how,
      };
      draw()(one).handle[type](event);
      return did.splice(0);
    },
  };
}

test("one that's dragged takes the place it's over", () => {
  const { send, where } = list();
  assert.deepEqual(send("a", "onPointerDown", { clientY: 100 }), ["lift"]);
  assert.deepEqual(send("a", "onPointerMove", { clientY: 104 }), []);
  assert.deepEqual(where(), { a: 4, b: 10, c: 20 });
  assert.deepEqual(send("a", "onPointerMove", { clientY: 106 }), ["swap"]);
  assert.deepEqual(where(), { a: 6, b: 0, c: 20 });
  assert.deepEqual(send("a", "onPointerUp"), ["drop"]);
  assert.deepEqual(where(), { a: 10, b: 0, c: 20 });
});

test("it stays within the list", () => {
  const { send, where } = list();
  send("b", "onPointerDown", { clientY: 0 });
  send("b", "onPointerMove", { clientY: 500 });
  assert.deepEqual(where(), { a: 0, b: 20, c: 10 });
  send("b", "onPointerMove", { clientY: -500 });
  assert.deepEqual(where(), { a: 10, b: 0, c: 20 });
});

test("a closed place can be held over, and not left in", () => {
  const { send, where } = list({ across: true, closed: 1 });
  send("c", "onPointerDown", { clientX: 0 });
  assert.deepEqual(send("c", "onPointerMove", { clientX: 500 }), []);
  assert.deepEqual(where(), { a: 0, b: 10, c: 30 });
  assert.deepEqual(send("c", "onPointerUp"), ["refuse"]);
  assert.deepEqual(where(), { a: 0, b: 10, c: 20 });
});

test("one is held at a time, by one finger", () => {
  const { send, where } = list();
  assert.deepEqual(send("a", "onPointerDown", { button: 2 }), []);
  send("a", "onPointerDown", { clientY: 0 });
  const other = { pointerId: 2, clientY: 20 };
  assert.deepEqual(send("b", "onPointerDown", other), []);
  assert.deepEqual(send("a", "onPointerMove", other), []);
  assert.deepEqual(send("a", "onPointerUp", other), []);
  assert.deepEqual(where(), { a: 0, b: 10, c: 20 });
});

test("the arrow keys move one place, and refuse at the ends", () => {
  const { send, where } = list();
  const press = (one, key) => send(one, "onKeyDown", { key });
  assert.deepEqual(press("a", "ArrowDown"), ["kept", "drop"]);
  assert.deepEqual(where(), { a: 10, b: 0, c: 20 });
  assert.deepEqual(press("b", "ArrowUp"), ["kept", "refuse"]);
  assert.deepEqual(press("c", "ArrowDown"), ["kept", "refuse"]);
  // These are the page's.
  assert.deepEqual(press("a", "ArrowRight"), []);
  assert.deepEqual(press("a", "Tab"), []);
});
