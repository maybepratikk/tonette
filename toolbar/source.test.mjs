import assert from "node:assert/strict";
import { test } from "node:test";
import { find, load, open } from "./recorded/page.mjs";

// From a place in what the browser runs to one in the file that was written.

const { originOf, sourceOf } = await load("origin", "source");

test("finds the line with the source map", async () => {
  open("react-19");
  const { siteAt } = originOf(find("more"));
  const line = Number(siteAt.site.split(":").at(-2));
  // Made by hand, with the name alone as Vite has it: all of that line is the fourth of what was written.
  const map = {
    sources: ["app.jsx"],
    mappings: `${";".repeat(line - 1)}AAGA`,
  };
  const asked = [];
  globalThis.fetch = async (address) => {
    asked.push(String(address));
    return asked.length > 1
      ? Response.json(map)
      : new Response("//# sourceMappingURL=app.jsx.map");
  };
  assert.equal(await sourceOf(siteAt), "src/app.jsx:4");
  assert.deepEqual(asked, [
    "http://localhost:5173/src/app.jsx?t=1700000000000",
    "http://localhost:5173/src/app.jsx.map",
  ]);
});

test("asks nobody where the framework says it already", async () => {
  globalThis.fetch = () => assert.fail();
  const all = {
    "react-18": "src/app.jsx:27",
    vue: "src/App.vue:21",
    svelte: "src/App.svelte:18",
  };
  for (const [name, place] of Object.entries(all)) {
    open(name);
    const { site, siteAt } = originOf(find("more"));
    assert.equal(await sourceOf(siteAt ?? site), place);
  }
  open("vue-without-helper");
  assert.equal(await sourceOf(originOf(find("more")).file), "src/App.vue");
});

test("never fetches from anywhere but the app itself", async () => {
  globalThis.fetch = () => assert.fail();
  assert.equal(await sourceOf("https://example.com/app.js:1:1"), undefined);
});
