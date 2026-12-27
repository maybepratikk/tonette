import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// What the panel has once a change is in the app's code, and back and forth
// from there.

const { outputFiles } = await build({
  stdin: {
    contents: `export * from "@/lib/studio/store"; export { nameInCode } from "@/lib/studio/parts";`,
    resolveDir: ".",
  },
  bundle: true,
  write: false,
  format: "esm",
  tsconfig: "tsconfig.json",
});
const store = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);

test("undo and redo go on after each save", () => {
  const { adopt, pick, playInstead, playWith, read, redo, undo } = store;
  playWith({ play: () => () => {}, claim() {} });
  const where = { was: "tap", by: "source", classes: [], tag: "button" };
  const before = { from: "tap" };
  pick("archive", { label: "Archive", from: "tap", before, where });
  /** What it would save, and what the panel shows. */
  const now = () => {
    const { parts, picked } = read();
    const part = parts?.archive;
    return [part && part.from !== part.where.was, (part ?? picked.part).from];
  };
  playInstead("open");
  assert.deepEqual(now(), [true, "open"]);
  adopt("archive");
  assert.deepEqual(now(), [undefined, "open"]);
  undo();
  assert.deepEqual(now(), [true, "tap"]);
  adopt("archive");
  assert.deepEqual(now(), [undefined, "tap"]);
  redo();
  assert.deepEqual(now(), [true, "open"]);
  adopt("archive");
  undo();
  assert.deepEqual(now(), [true, "tap"]);
});

test("goes back to nothing where the code said nothing", () => {
  const { adopt, nameInCode, pick, playInstead, read, undo } = store;
  const where = { was: "tap", by: "source", classes: [], tag: "button" };
  const part = { label: "Go", from: "tap", before: { from: "tap" } };
  for (const [key, unsaid, back] of [
    ["said", undefined, "tap"],
    ["unsaid", "tap", null],
  ]) {
    pick(key, { ...part, where: { ...where, unsaid } });
    playInstead("like");
    assert.equal(nameInCode(key, read().parts[key]), "like");
    adopt(key);
    undo();
    assert.equal(nameInCode(key, read().parts[key]), back);
    adopt(key);
  }
});

test("a new part doesn't take the name of one that undo knows", () => {
  const { adopt, partsBefore, pick, playInstead, read, undo } = store;
  const where = { was: "tap", by: "source", classes: [], tag: "button" };
  const part = { label: "Go", from: "tap", before: { from: "tap" }, where };
  pick("go", part);
  playInstead("open");
  adopt("go");
  assert.equal(read().parts?.go, undefined);
  assert.ok("go" in partsBefore());
  assert.ok(!("go" in partsBefore("go")));
  undo();
  assert.equal(read().parts.go.from, "tap");
});

test("what's undone is only in the code once it's handed over", () => {
  const { adopt, learn, pick, playInstead, read, undo } = store;
  const where = { was: "tap", by: "source", classes: [], tag: "button" };
  const part = { label: "Go", from: "tap", before: { from: "tap" }, where };
  const handed = () => read().parts.later.where.handed;
  pick("later", part);
  playInstead("like");
  assert.equal(handed(), undefined);
  adopt("later");
  undo();
  assert.equal(handed(), false);
  learn("later", { handed: true });
  assert.equal(handed(), true);
});
