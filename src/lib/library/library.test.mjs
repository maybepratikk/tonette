import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { build } from "esbuild";
import { codeNow } from "../../../library/code/build.mjs";
import {
  automatic,
  codeFor,
  packageRules,
  rules,
} from "../../../library/guide.mjs";
import { listFrom, soundsFrom } from "../../../library/list.mjs";
import * as made from "../../../library/moments.mjs";
import { plays } from "../../../library/presets.mjs";
import { sounds as madeThings } from "../../../library/things/sounds.mjs";
import { when } from "../../../library/when.mjs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const { apps, feels, moments, sets } = read("src/lib/library/library.json");
const things = read("src/lib/library/things.json").sounds;
const names = [...moments, ...things].map(({ id }) => id);

/** The site's own files, which Node can't read by themselves. */
const { outputFiles } = await build({
  stdin: {
    contents: `export * from "./library-ideas"; export * from "./library-suggest"; export { callTool } from "./library-mcp"; export * from "./library-search"; export * from "./library-words"; export { stem } from "./library-stem"; export * from "./preset-stories"; export * from "./sound-kinds"; export { originOf } from "../site/origin";`,
    resolveDir: "src/lib/library",
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const {
  calledFor,
  callTool,
  ideas,
  ideasFor,
  saidFor,
  saidOf,
  soundKinds,
  stem,
  stories,
  suggest,
  thingsSaidOf,
  understand,
  USUAL,
  originOf,
} = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);

/** The page's cards. What they show needs a browser, so it's left out. */
const { cards, thingCards } = await (async () => {
  const { outputFiles } = await build({
    stdin: {
      contents: `export { cards } from "./cards"; export { thingCards } from "./thing-cards";`,
      resolveDir: "src/components/library",
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "esm",
    tsconfig: "tsconfig.json",
    plugins: [
      {
        name: "no-demos",
        setup(build) {
          build.onResolve({ filter: /^\.\/demos\// }, ({ path }) => ({
            path,
            namespace: "demos",
          }));
          build.onLoad({ filter: /.*/, namespace: "demos" }, () => ({
            contents: "module.exports = {};",
          }));
        },
      },
    ],
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
  );
})();

test("the code that comes with the files is up to date", async () => {
  assert.deepEqual(
    read("src/lib/library/library-code.json"),
    await codeNow(),
    "run node library/code/build.mjs",
  );
});

test("the panel lists every preset that isn’t its own", () => {
  const list = listFrom(read("src/lib/library/library.json"));
  assert.deepEqual(read("src/lib/library/library-list.json"), list);
  const listed = list.kinds.flatMap(({ sets }) => sets);
  assert.equal(
    listed.length,
    sets.filter(({ kind }) => kind !== "panel").length,
  );
  // One list of names does for all of them.
  for (const { id, takes = {} } of listed) {
    const { sounds } = sets.find((set) => set.id === id);
    assert.deepEqual(Object.keys(sounds), list.sounds, id);
    for (const [name, { takes: ways = 1 }] of Object.entries(sounds))
      assert.equal(takes[name] ?? 1, ways, `${id} ${name}`);
  }
});

test("what’s made from what’s said about each sound is up to date", () => {
  const said = ({ id, name, use, words }) => ({ id, name, use, words });
  assert.deepEqual(
    moments.map((one) => ({ ...said(one), group: one.group })),
    made.moments.map((one) => ({ ...said(one), group: one.group })),
    "run node library/make.mjs",
  );
  assert.deepEqual(
    things.map(said),
    madeThings.map((one) => ({ ...said(one), words: one.words.split(" ") })),
    "run node library/things/make.mjs",
  );
  assert.deepEqual(
    read("src/lib/library/library-sounds.json"),
    soundsFrom(),
    "run node library/list.mjs",
  );
  // The panel's presets have a recipe for each.
  assert.deepEqual(
    Object.keys(plays).sort(),
    moments.map(({ id }) => id).sort(),
  );
});

test("every sound says when it plays, and has a name of its own", () => {
  assert.deepEqual(Object.keys(when).sort(), [...names].sort());
  for (const id of names) assert.ok(when[id], id);
  assert.equal(new Set(names).size, names.length);
});

test("every sound is in exactly one card", () => {
  const inCards = (cards) => cards.flatMap(({ sounds }) => sounds).sort();
  assert.deepEqual(inCards(cards), moments.map(({ id }) => id).sort());
  assert.deepEqual(inCards(thingCards), things.map(({ id }) => id).sort());
  const titles = [...cards, ...thingCards].map(({ title }) => title);
  assert.equal(new Set(titles).size, titles.length);
});

test("presets are described in words that suggestions know", () => {
  const seen = new Set();
  for (const set of sets) {
    for (const word of set.feels) assert.ok(feels[word], `${set.id}: ${word}`);
    for (const word of set.fits) assert.ok(apps[word], `${set.id}: ${word}`);
    seen.add([...set.feels, "for", ...set.fits].join());
  }
  assert.equal(seen.size, sets.length, "two presets are described the same");
  assert.deepEqual(Object.keys(saidFor).sort(), Object.keys(feels).sort());
  assert.deepEqual(Object.keys(calledFor).sort(), Object.keys(apps).sort());
});

test("ideas for an app only name sounds that exist", () => {
  assert.deepEqual(Object.keys(ideasFor).sort(), Object.keys(apps).sort());
  for (const id of USUAL) assert.ok(when[id], id);
  for (const [kind, { moments, things, ideas }] of Object.entries(ideasFor)) {
    for (const id of [...moments, ...things])
      assert.ok(when[id], `${kind}: ${id}`);
    for (const [, id] of ideas.join(" ").matchAll(/`([a-z-]+)`/g))
      assert.ok(when[id], `${kind}: ${id}`);
  }
});

test("suggestions go by what's asked for", () => {
  const ids = (wish) => suggest(wish).options.map(({ set }) => set.id);
  const four = ids({ app: "a calm journal that sounds like a piano" });
  assert.equal(four.length, 4);
  assert.equal(four[0], "upright");
  assert.ok(
    ids({ app: "a shop for coffee, warm and handmade" }).includes("cafe"),
  );
  assert.ok(
    !ids({ app: "a calm journal", not: four }).some((id) => four.includes(id)),
  );
  for (const kind of Object.keys(apps))
    assert.equal(new Set(ids({ app: "an app", kind })).size, 4, kind);
  for (const { set, isOther } of suggest({ app: "a bank", avoid: ["playful"] })
    .options)
    assert.ok(isOther || !set.feels.includes("playful"), set.id);
  // A list for shopping has things to tick, and a shop has a checkout.
  const { kind } = suggest({ app: "my shopping list app" });
  assert.equal(kind, "reminders");
  assert.ok(ideas(kind).moments.includes("check"));
  assert.equal(suggest({ app: "a shopping app" }).kind, "shop");
  assert.ok(
    ideas(suggest({ app: "habit tracker" }).kind).moments.includes("goal"),
  );
});

test("every sound has words that people call it by", () => {
  assert.deepEqual(
    Object.keys(saidOf).sort(),
    moments.map(({ id }) => id).sort(),
  );
  assert.deepEqual(
    Object.keys(thingsSaidOf).sort(),
    things.map(({ id }) => id).sort(),
  );
  // By its own name, before anything else.
  for (const { id, name } of moments)
    assert.ok(
      understand(name)
        .sounds.slice(0, 3)
        .some((sound) => sound.id === id),
      `${name} finds ${understand(name).sounds.map(({ id }) => id)}`,
    );
});

test("words are the same with any ending", () => {
  for (const words of [
    "delete deleted deleting deletes deletion",
    "save saved saves saving",
    "tap taps tapped tapping",
    "success successful successfully succeeded",
    "copy copied copies copying",
    "send sent sends sending",
    "notify notified notification notifications",
  ])
    assert.equal(new Set(words.split(" ").map(stem)).size, 1, words);
  assert.notEqual(stem("tape"), stem("tap"));
});

test("a search finds what's meant, however it's said", () => {
  const finds = {
    delete: [
      "an app getting deleted",
      "delete",
      "file was removed",
      "sound for when I delete my account",
      "deleet",
    ],
    success: [
      "a successful button",
      "changes saved",
      "it worked!",
      "succesful",
    ],
    error: [
      "it didn't save",
      "couldnt send the message",
      "something went wrong",
      "upload failed",
    ],
    paid: ["payment went through", "when a customer pays"],
    declined: ["payment didn't go through", "card was declined"],
    "not-verified": ["wrong password", "login failed"],
    unlock: ["user logs in", "log in"],
    lock: ["user logs out"],
    receive: ["my friend sends me a message", "incoming message"],
    send: ["message sent"],
    add: ["addtocart", "put it in the basket"],
    open: ["dropdown", "drop down opens"],
    info: ["heads up toast that isn't a problem"],
    archive: ["swipe an email away without deleting it"],
    "door-knock": ["knock on a door"],
    "page-turn": ["turning a page in a book"],
  };
  for (const [id, asked] of Object.entries(finds))
    for (const words of asked) {
      const { first, sounds } = understand(words);
      assert.equal(first, "sound", words);
      assert.equal(sounds[0].id, id, words);
    }
  // Half a word is enough while someone's still writing it.
  assert.equal(understand("dele", true).sounds[0].id, "delete");
  assert.equal(understand("payme", true).sounds[0].id, "paid");
  assert.equal(understand("qwrtzx").first, "none");
  // Whatever comes first, there's something of it.
  for (const words of Object.values({ ...saidOf, ...thingsSaidOf }).flat())
    for (const word of (words ?? "").split(", ")) {
      const { first, sounds, fits } = understand(word);
      if (first === "sound") assert.ok(sounds.length, word);
      if (first === "app") assert.ok(fits.options.length, word);
    }
});

test("a search knows an app from what happens in one", () => {
  const apps = {
    "A sleep app": "wellbeing",
    "a kanban board for teams": "work",
    "designer portfolio, elegant": "portfolio",
    "a bank": "finance",
    "my shopping list app": "reminders",
  };
  for (const [words, kind] of Object.entries(apps)) {
    const { first, fits } = understand(words);
    assert.equal(first, "app", words);
    assert.equal(fits.kind, kind, words);
  }
  const piano = understand("Like a piano");
  assert.equal(piano.first, "app");
  assert.equal(piano.fits.options[0].set.id, "upright");
  for (const words of ["close the app", "app crashed", "card on the board"])
    assert.equal(understand(words).first, "sound", words);
});

test("an agent finds what went wrong as well as what worked", () => {
  const first = (words) =>
    callTool("https://example.com", "find_sounds", { words }).text.match(
      /^- ([a-z-]+):/m,
    )[1];
  assert.equal(first("a save worked"), "success");
  assert.equal(first("the card was refused"), "declined");
  assert.equal(first("add to the bag"), "add");
  assert.notEqual(first("the discount code doesn't work"), "coupon");
  assert.equal(first("list copied"), "copy");
  assert.equal(first("tick an item off"), "check");
  assert.equal(first("all habits done for today"), "goal");
  assert.equal(first("the light is turned off"), "toggle-off");
});

test("what's said about using them only names sounds that are there", () => {
  const some = ["click", "paid", "declined"];
  const said = rules(some).join("\n");
  const withPackage = packageRules(some).join("\n");
  assert.match(said, /playSound\("paid"\)/);
  assert.match(withPackage, /[^d]play\("paid"\)/);
  assert.doesNotMatch(withPackage, /playSound|startSounds/);
  assert.match(packageRules(some, { react: false }).join(), /tonette\/vanilla/);
  for (const [, id] of `${said}${withPackage}`.matchAll(
    /data-sound="([a-z-]+)"/g,
  ))
    assert.ok(id === "none" || some.includes(id), id);
  for (const id of automatic) assert.ok(when[id], id);
  const { js, types } = codeFor(read("src/lib/library/library-code.json"), {
    name: "Paper",
    takes: { click: 1, "toggle-on": 3 },
    from: "https://example.com/library",
  });
  assert.match(js, /const takes = \{\n {2}click: 1,\n {2}"toggle-on": 3,\n\};/);
  assert.match(types, /\| "click"\n {2}\| "toggle-on";/);
});

test("every preset has a page with something of its own to say", () => {
  assert.deepEqual(
    Object.keys(stories).sort(),
    sets.map(({ id }) => id).sort(),
  );
  const texts = Object.values(stories).map(({ text }) => text);
  assert.equal(new Set(texts).size, texts.length);
});

test("a kind of sound has sounds that are there, and its own questions", () => {
  const asked = soundKinds.flatMap(({ questions }) => questions);
  assert.equal(new Set(asked.map(({ ask }) => ask)).size, asked.length);
  for (const { answer } of asked)
    assert.doesNotMatch(answer, /NaN|undefined|\$\{/);
  for (const { slug, sounds, things: real = [] } of soundKinds) {
    for (const id of sounds) assert.ok(moments.some((one) => one.id === id));
    for (const id of real) assert.ok(things.some((one) => one.id === id));
    // Its address is next to the presets'.
    assert.ok(!sets.some(({ id }) => id === slug), slug);
  }
});

test("links have the address that was asked, not the server's own", () => {
  const at = (headers) =>
    originOf(new Request("https://10.0.0.1:3000/mcp", { headers }));
  assert.equal(at({ host: "tonette.example" }), "https://tonette.example");
  assert.equal(
    at({ host: "tonette.example", "x-forwarded-host": "elsewhere.example" }),
    "https://tonette.example",
  );
  assert.equal(at({}), "https://10.0.0.1:3000");
});
