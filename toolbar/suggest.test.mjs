import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./recorded/page.mjs";

// What the panel suggests for something that's picked.

const { mayDo, suiting } = await load("suggest");

test("starts from the kind of thing it is, then from what it plays", () => {
  assert.equal(suiting("switch", "tap")[0], "toggle");
  assert.equal(suiting("tab", "tap")[0], "select");
  assert.equal(suiting("button", "open")[0], "open");
  assert.equal(suiting("button", "tap")[0], "tap");
  assert.equal(suiting(undefined, "copy")[0], "tap");
});

test("goes by the outcome where its code plays that", () => {
  assert.equal(
    suiting("button", "success", undefined, "success")[0],
    "success",
  );
  assert.equal(suiting("button", "error", undefined, "error")[0], "failure");
  const like = suiting("button", "like", undefined, "like");
  assert.equal(like[0], "like");
  assert.equal(new Set(like).size, like.length);
});

test("asks first about what the words on it mean", () => {
  assert.deepEqual(mayDo("Open"), [
    ...["tap", "copy", "success", "delete", "like", "open"],
  ]);
  assert.deepEqual(mayDo("Send and copy"), [
    ...["tap", "copy", "send", "success", "delete", "like", "open"],
  ]);
  assert.equal(mayDo("Add, save, share and remove").length, 7);
});
