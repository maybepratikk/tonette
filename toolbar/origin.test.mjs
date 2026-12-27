import assert from "node:assert/strict";
import { test } from "node:test";
import { Element, find, load, open } from "./recorded/page.mjs";

// What each framework says of where an element was made, on pages recorded
// from real ones (`recorded/`, by docs/development.md). They all have the same
// few things on them: Tile, which is a button, Save, which is a library's
// button, that button by itself, and a list.

const { functionsIn, originOf, propsOf, steady } = await load("origin");

/** Only what it says of it, without how sure that is. */
function said(what) {
  const { component, owner, inside, site, file } = originOf(find(what));
  return Object.fromEntries(
    Object.entries({ component, owner, inside, site, file }).filter(
      ([, value]) => value !== undefined,
    ),
  );
}

test("React 18: by the lines it has from the build", () => {
  open("react-18");
  const app = (line) => ({ owner: "App", site: `/app/src/app.jsx:${line}` });
  assert.deepEqual(said("tile"), {
    component: "TileButton",
    inside: "/app/src/tile.jsx:5",
    ...app(15),
  });
  // It's a library's button that Save is, so Save is what's named.
  assert.deepEqual(said("Save"), {
    component: "Save",
    inside: "/app/src/save.jsx:4",
    ...app(17),
  });
  assert.deepEqual(said("Share"), app(18));
  // Next.js's own link, which isn't in a library's file here.
  assert.deepEqual(said("Next"), app(19));
  assert.deepEqual(said("Open a"), app(23));
  assert.deepEqual(said("Open b"), app(23));
  assert.deepEqual(originOf(find("more")).siteAt, {
    site: "/app/src/app.jsx:27",
    isLatest: true,
  });
});

test("React 19: by the stacks it keeps", () => {
  open("react-19");
  const app = (place) => ({
    owner: "App",
    site: `http://localhost:5173/src/app.jsx?t=1700000000000:${place}`,
  });
  assert.deepEqual(said("tile"), {
    component: "TileButton",
    inside: "http://localhost:5173/src/tile.jsx:26:60",
    ...app("45:84"),
  });
  assert.deepEqual(said("Save"), {
    component: "Save",
    inside: "http://localhost:5173/src/save.jsx:26:60",
    ...app("50:55"),
  });
  assert.deepEqual(said("Share"), app("55:55"));
  assert.deepEqual(said("Next"), app("60:55"));
  assert.deepEqual(said("Open a"), app("65:217"));
  assert.deepEqual(said("Open b"), app("65:217"));

  // The page has been drawn again since, and that gave this one.
  const { siteAt } = originOf(find("more"));
  assert.equal(siteAt.tag, "button");
  assert.equal(siteAt.isLatest, true);
  const { text, made } = siteAt.code();
  assert.match(text, /^function App\(\)/);
  // Only what it made this time: the tiles came out as they were.
  assert.deepEqual(
    made.map(({ tag }) => tag ?? "a component"),
    [
      ...["a component", "a component", "a component"],
      ...["ul", "li", "button", "li", "button", "button", "p"],
    ],
  );
});

test("React 19 on the server: by what comes with the page", () => {
  open("react-server");
  const page = (place) => ({
    owner: "Page",
    site: `about://React/Server/file:///app/.next/server/chunks/ssr/src_app_page.js?${place}`,
  });
  assert.deepEqual(said("Yearly"), {
    component: "Card",
    inside: page("3:27:60").site,
    ...page("1:40:55"),
  });
  // One for the browser, that the server only names.
  assert.deepEqual(said("tile"), {
    component: "TileButton",
    inside: "http://localhost:3000/_next/static/chunks/src_app_tile.js:26:60",
    ...page("4:45:55"),
  });
  assert.deepEqual(said("Share"), page("2:50:55"));
  assert.deepEqual(said("Buy"), page("6:55:55"));
});

test("Vue: by the places that the helper puts there", () => {
  open("vue");
  const app = (place) => ({
    owner: "App",
    site: `src/App.vue:${place}`,
    file: "/app/src/App.vue",
  });
  assert.deepEqual(said("Two"), {
    component: "TileButton",
    inside: "src/TileButton.vue:6:3",
    ...app("13:5"),
  });
  assert.deepEqual(said("Save"), {
    component: "SaveButton",
    inside: "src/SaveButton.vue:6:3",
    ...app("14:5"),
  });
  assert.deepEqual(said("Share"), app("15:5"));
  assert.deepEqual(said("Open b"), app("18:9"));
  const { siteAt, insideAt } = originOf(find("Save"));
  assert.deepEqual(siteAt, {
    site: "src/App.vue:14:5",
    version: "1ej630vomr0",
    isLatest: true,
  });
  assert.equal(insideAt.version, "1nhgdz9pr9r");
});

test("Vue: by the file alone without the helper", () => {
  open("vue-without-helper");
  const app = { owner: "App", file: "/app/src/App.vue" };
  assert.deepEqual(said("Two"), {
    component: "TileButton",
    inside: "/app/src/TileButton.vue",
    ...app,
  });
  assert.deepEqual(said("Save"), {
    component: "SaveButton",
    inside: "/app/src/SaveButton.vue",
    ...app,
  });
  assert.deepEqual(said("Share"), app);
  assert.deepEqual(said("Open a"), app);
});

test("Svelte: by the places it has itself", () => {
  open("svelte");
  const app = (place) => ({ owner: "App", site: `src/App.svelte:${place}` });
  assert.deepEqual(said("tile"), {
    component: "TileButton",
    inside: "src/TileButton.svelte:5:1",
    ...app("10:5"),
  });
  // Its component has something else in it as well.
  assert.deepEqual(said("Save"), {
    owner: "SaveButton",
    site: "src/SaveButton.svelte:1:1",
  });
  assert.deepEqual(said("Open a"), app("15:11"));
  assert.deepEqual(said("more"), app("18:3"));
});

// This one is made by hand, as Vue does it for a lot that never changes.
test("Vue: by the place alone for what's put there as text", () => {
  const spot = { site: "src/About.vue:7:5", version: "1abc", isLatest: true };
  assert.deepEqual(
    originOf(
      new Element("button", { "data-tonette-at": "src/About.vue:7:5 1abc" }),
    ),
    { site: spot.site, siteAt: spot, owner: "About" },
  );
});

test("says nothing where nothing is known", () => {
  assert.deepEqual(originOf(new Element("button", {})), {});
  assert.equal(propsOf(new Element("button", {})), undefined);
});

test("finds what an element is given, in React and in Vue", () => {
  for (const name of ["react-18", "react-19", "vue"]) {
    open(name);
    const [handler, ...others] = functionsIn(propsOf(find("more")).onClick);
    assert.equal(typeof handler, "function", name);
    assert.equal(others.length, 0);
    assert.deepEqual(functionsIn(propsOf(find("tile")).onClick), []);
  }
  open("react-19");
  assert.equal(functionsIn(propsOf(find("more")).onClick)[0].name, "more");
  // Vue can have several.
  const all = [() => {}, () => {}];
  assert.deepEqual(functionsIn(all), all);
});

test("a place stays the same when only its file was built again", () => {
  const at = (query) => steady(`http://localhost/src/app.jsx${query}:4:7`);
  assert.equal(at("?t=1700000000000"), at("?t=1700000009999"));
  assert.equal(at("?t=1700000000000"), at(""));
});
