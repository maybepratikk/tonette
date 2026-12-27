// `pnpm test`: what's taken hold of, moved and let go of in the 3D scenes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { grab } from "./grab";
      export { BoxGeometry, Mesh, Raycaster, Vector3 } from "three";
    `,
    resolveDir: "src/components/playground",
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  tsconfig: "tsconfig.json",
});
const { BoxGeometry, Mesh, Raycaster, Vector3, grab } = await import(
  `data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`
);

/** Two boxes, 100 apart and 20 wide, seen from straight in front. */
function scene(more) {
  const canvas = Object.assign(new EventTarget(), {
    style: { cursor: "" },
    setPointerCapture() {},
  });
  const meshes = [-50, 50].map((x) => {
    const mesh = new Mesh(new BoxGeometry(20, 20, 20));
    mesh.position.x = x;
    mesh.updateMatrixWorld();
    return mesh;
  });
  const ray = new Raycaster();
  const aim = ({ clientX, clientY }) => {
    ray.set(new Vector3(clientX, clientY, 100), new Vector3(0, 0, -1));
    return ray;
  };
  const did = [];
  const hand = grab({
    canvas,
    stage: { aim },
    meshes,
    take: (i, at) => did.push(["take", i, ...at]),
    pull: (to) => did.push(["pull", ...to]),
    drop: (pressed) => did.push(["drop", pressed]),
    ...more,
  });
  const send = (type, clientX, clientY, how) => {
    const one = { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1 };
    const event = new Event(type, { cancelable: true });
    canvas.dispatchEvent(Object.assign(event, one, { clientX, clientY }, how));
    return did.splice(0);
  };
  return { canvas, hand, send };
}

test("one that's pressed and let go of was only pressed", () => {
  const { canvas, hand, send } = scene();
  assert.deepEqual(send("pointerdown", 52, 3), [["take", 1, 52, 3, 10]]);
  assert.equal(hand.holds(), true);
  assert.equal(canvas.style.cursor, "grabbing");
  // A finger is never quite still.
  assert.deepEqual(send("pointermove", 54, 4), []);
  assert.deepEqual(send("pointerup", 54, 4), [["drop", true]]);
  assert.equal(hand.holds(), false);
  assert.equal(canvas.style.cursor, "");
});

test("one that's moved goes along where it was taken", () => {
  const { send } = scene();
  send("pointerdown", -50, 0);
  assert.deepEqual(send("pointermove", 0, 30), [["pull", 0, 30, 10]]);
  // Once it's on its way, a small move counts too.
  assert.deepEqual(send("pointermove", -50, 0), [["pull", -50, 0, 10]]);
  assert.deepEqual(send("pointerup", -50, 0), [["drop", false]]);
});

test("a second finger, another button and an empty spot take nothing", () => {
  const { send } = scene();
  assert.deepEqual(send("pointerdown", 0, 0), []);
  assert.deepEqual(send("pointerdown", 50, 0, { button: 2 }), []);
  send("pointerdown", 50, 0);
  assert.deepEqual(send("pointerdown", -50, 0, { pointerId: 2 }), []);
  assert.deepEqual(send("pointermove", -50, 0, { pointerId: 2 }), []);
  assert.deepEqual(send("pointerup", -50, 0, { pointerId: 2 }), []);
});

test("one that's let go of out of sight isn't pressed", () => {
  const { hand, send } = scene();
  send("pointerdown", 50, 0);
  assert.deepEqual(send("pointermove", 50, 0, { buttons: 0 }), [
    ["drop", false],
  ]);
  send("pointerdown", 50, 0);
  assert.deepEqual(send("pointercancel", 50, 0), [["drop", false]]);
  assert.equal(hand.holds(), false);
});

test("only a mouse shows what can be taken", () => {
  const { canvas, send } = scene();
  send("pointermove", 50, 0, { pointerType: "touch" });
  assert.equal(canvas.style.cursor, "");
  send("pointermove", 50, 0);
  assert.equal(canvas.style.cursor, "grab");
  send("pointermove", 0, 0);
  assert.equal(canvas.style.cursor, "");
});

test("a finger scrolls the page from anywhere but a thing", () => {
  const box = new EventTarget();
  scene({ scrolls: box });
  const stays = (clientX) => {
    const event = new Event("touchstart", { cancelable: true });
    event.touches = [{ clientX, clientY: 0 }];
    return !box.dispatchEvent(event);
  };
  assert.equal(stays(50), true);
  assert.equal(stays(0), false);
});
