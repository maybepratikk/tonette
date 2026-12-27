import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { build } from "esbuild";
import { ember } from "../../../library/sets/ember.mjs";

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { GET } from "@/app/llms.txt/route";
      export { soundGroups } from "@/lib/sound/about";
      export { controls } from "@/lib/sound/controls";
      export { exampleGroups } from "@/lib/site/examples";
      export { soundTotal } from "@/lib/site/facts";
      export { moments, sets, things } from "@/lib/library/library";
      export { examples } from "@/lib/site/playground";
    `,
    resolveDir: "src/lib",
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const {
  GET,
  controls,
  exampleGroups,
  examples,
  moments,
  sets,
  soundGroups,
  soundTotal,
  things,
} = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);

const words =
  "one two three four five six seven eight nine ten eleven twelve".split(" ");
const numberIn = (text) =>
  words.indexOf(text.toLowerCase()) + 1 || Number(text);

const own = sets.filter(({ kind }) => kind === "panel").length;
const recorded = sets.filter(({ kind }) => kind === "recorded").length;

/**
 * What Markdown says there are, with # for a number in digits and N for one
 * that can be a word too. They're the words as they're written there, so that a
 * number about something else, or about an older version, is left alone.
 */
const facts = {
  "sounds in the package": [
    soundTotal,
    /\b(?:all|the|its|package's|rendering|set) # sounds\b/,
    /# sounds(?:, no audio files| that were changed)/,
    /\bthere are #, in the\b/,
    /\bthe # (?:names|share|jobs)\b/,
    /\ball #(?:, with| and finds| on every move| jobs)\b/,
    /\ball #(?=[.:]| \[names\])/,
  ],
  "groups of sounds": [exampleGroups.length, /\bin the N groups you'll find/],
  "settings of a sound": [
    controls.size,
    /# settings for each sound\b/,
    /\ball # settings\b/,
  ],
  "presets in the library": [
    sets.length,
    /(?:has |same |\*\*|<b>)# presets\b/,
    /\ball # of the \[library/,
  ],
  "presets that come with the package": [
    own,
    /\bpanel's N presets\b/,
    /\bthe N presets under Basics\b/,
    /\bthe N (?:as Basics|that come with the package)\b/,
    /\bchoose the N\./,
    /\bN are the panel's presets\b/,
    /\bN of them are made as they play\b/,
  ],
  "presets of the library that aren't the package's": [
    sets.length - own,
    /\bthe # others of the \[library/,
  ],
  "presets made from recordings": [
    recorded,
    /\bN (?:presets|are) made from recordings\b/,
    /\bN of the library's presets\b/,
    /\bN presets and the real things\b/,
  ],
  "sounds in a library preset": [
    moments.length,
    /\bthe same # (?:sounds|moments)\b/,
    /\b(?:all|the) # moments\b(?! that are heard)/,
    /\ball # are in `library\/moments/,
    /\bthere are #, such as\b/,
  ],
  "recipes in a set of the library": [
    // Every one made by code has the same.
    Object.keys(ember.sounds).length,
    /\brecipe for each of # moments\b/,
  ],
  "real things": [
    things.length,
    /# real things\b/,
    /\breal things, with # sounds\b/,
    /# sounds of drawers\b/,
  ],
  "examples in the playground": [
    examples.length,
    /\bN examples, each\b/,
    /\bthe N examples and\b/,
    /\bN things to play with\b/,
  ],
};

// Not the changelog or docs/research, which say how things were.
const documents = globSync([
  "{AGENTS,CONTRIBUTING,README}.md",
  "docs/*.md",
  "{helper,library,package,runtime,src,toolbar}/**/{AGENTS,README}.md",
]);

test("the numbers in Markdown are the ones there are", () => {
  const wrong = [];
  const found = new Set();
  for (const file of documents)
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, at) => {
        for (const [what, [count, ...patterns]] of Object.entries(facts))
          for (const { source } of patterns) {
            const said = new RegExp(
              source
                .replace("#", "(\\d+)")
                .replace("N", `(\\d+|${words.join("|")})`),
              "gi",
            );
            for (const [text, number] of line.matchAll(said)) {
              found.add(what);
              if (numberIn(number) !== count)
                wrong.push(
                  `${file}:${at + 1} says “${text}”, but there are ${count} ${what}`,
                );
            }
          }
      });
  assert.deepEqual(wrong, []);
  assert.deepEqual(
    Object.keys(facts).filter((what) => !found.has(what)),
    [],
    "no document says how many of these there are in the words this looks for",
  );
});

/** Every page with an address of its own, but the one for search engines to skip. */
const pages = globSync("src/app/**/page.tsx")
  .filter((file) => !file.includes("["))
  .filter((file) => !readFileSync(file, "utf8").includes("index: false"))
  .map((file) => file.slice("src/app".length, -"/page.tsx".length) || "/");

test("every sound has an example, in its own group", () => {
  assert.deepEqual(
    exampleGroups.map(({ title, examples }) => ({
      title,
      sounds: examples.flatMap(({ sounds }) => sounds),
    })),
    soundGroups,
  );
});

test("llms.txt has every page", async () => {
  const text = await GET().text();
  const listed = [...text.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm)].map(
    ([, href]) => new URL(href).pathname,
  );
  assert.deepEqual(
    pages.filter((path) => !listed.includes(path)),
    [],
  );
});

test("the table of routes has every page, or the one it’s under", () => {
  const table = readFileSync("docs/architecture.md", "utf8");
  assert.deepEqual(
    pages.filter((path) => {
      const [, first] = path.split("/");
      return !table.includes(`| \`/${first}\` `);
    }),
    [],
  );
});
