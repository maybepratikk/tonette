// `pnpm test`: what Save does to people's code, and what it leaves alone.
import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = realpathSync(mkdtempSync(join(tmpdir(), "tonette-save-")));
after(() => rmSync(work, { recursive: true, force: true }));
await build({
  absWorkingDir: repo,
  entryPoints: ["helper/save.ts", "src/lib/saving.ts"],
  entryNames: "[name]",
  outdir: work,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  format: "esm",
  platform: "node",
  logLevel: "error",
});
const { save: saveIn, asked } = await import(join(work, "save.mjs"));
const { idOf } = await import(join(work, "saving.mjs"));

/** From a page that has the code that's there now, unless it says otherwise. */
const upToDate = (tag) =>
  tag && ("made" in tag || "code" in tag ? tag : { ...tag, made: Infinity });
const save = (root, request) =>
  saveIn(root, {
    ...request,
    marks: request.marks.map((mark) => ({
      ...upToDate(mark),
      ...(mark.through && { through: upToDate(mark.through) }),
    })),
  });

let count = 0;
/** A project with these files, and what saving gives. */
function project(files) {
  const root = join(work, `app-${++count}`);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const read = (name) => readFileSync(join(root, name), "utf8");
  return {
    root,
    read,
    save: (given, next, marks = []) => save(root, { given, next, marks }),
    /** Nothing in it is different, and nothing was left behind. */
    untouched() {
      for (const [name, text] of Object.entries(files))
        assert.equal(read(name), text);
      const all = readdirSync(root, { recursive: true, withFileTypes: true });
      assert.equal(
        all.filter((entry) => entry.isFile()).length,
        Object.keys(files).length,
      );
    },
  };
}

const LAYOUT = `import { Sounds } from "tonette";
import { changes } from "./sound-changes";

export default function Layout({ children }) {
  return (
    <body>
      {children}
      <Sounds changes={changes} />
    </body>
  );
}
`;
const withFile = (text, layout = LAYOUT) =>
  project({ "app/layout.tsx": layout, "app/sound-changes.ts": text });

// ---- The changes ----

test("starts a file beside the one with <Sounds />", () => {
  const app = project({
    "app/layout.tsx": `import type { Metadata } from "next";
import { Sounds } from "tonette";
import "./globals.css";

// Everything's inside this.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <body>{children}<Sounds /></body>;
}
`,
  });
  const answer = app.save(
    {},
    { all: { preset: "Glass" }, tap: { pitch: 300 } },
  );
  assert.deepEqual(answer, {
    changes: true,
    wrote: true,
    marks: [],
    files: ["app/sound-changes.ts", "app/layout.tsx"],
  });
  assert.equal(
    app.read("app/sound-changes.ts"),
    `import type { Changes } from "tonette";

// From Tonette's panel. Its README says what else can go here.
export const changes: Changes = {
  all: { preset: "Glass" },
  tap: { pitch: 300 },
};
`,
  );
  assert.equal(
    app.read("app/layout.tsx"),
    `import type { Metadata } from "next";
import { Sounds } from "tonette";
import "./globals.css";
import { changes } from "./sound-changes";

// Everything's inside this.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <body>{children}<Sounds changes={changes} /></body>;
}
`,
  );
});

test("writes as the file does: quotes, semicolons and names in use", () => {
  const app = project({
    "src/App.jsx": `import { Sounds as Noise } from 'tonette'
import Card from './Card.jsx'

export default function App() {
  const changes = 1
  return <><Card n={changes} /><Noise links /></>
}
`,
  });
  assert.equal(app.save({}, { tap: { pitch: 300 } }).changes, true);
  assert.equal(
    app.read("src/sound-changes.js"),
    `// From Tonette's panel. Its README says what else can go here.
/** @type {import('tonette').Changes} */
export const changes = {
  tap: { pitch: 300 },
}
`,
  );
  const code = app.read("src/App.jsx");
  assert.match(
    code,
    /^import \{ changes as soundChanges \} from '\.\/sound-changes\.js'$/m,
  );
  assert.match(code, /<Noise changes=\{soundChanges\} links \/>/);
});

test("changes only the values, and keeps comments and layout", () => {
  const app = withFile(`// How it sounds.
export const changes = {
  // Quieter than it came.
  all: { preset: "Glass", pitch: 2 }, // two up
  tap:    { pitch: 300,
            decay: 90 },
  "select": { from: 'tap' },
  copy: { pitch: 500 },
};
`);
  const given = {
    all: { preset: "Glass", pitch: 2 },
    tap: { pitch: 300, decay: 90 },
    select: { from: "tap" },
    copy: { pitch: 500 },
  };
  const next = {
    all: { preset: "Glass", pitch: 3 },
    tap: { pitch: 300, decay: 120 },
    select: { from: "tap" },
    toggle: { volume: 20 },
  };
  assert.equal(app.save(given, next).changes, true);
  assert.equal(
    app.read("app/sound-changes.ts"),
    `// How it sounds.
export const changes = {
  // Quieter than it came.
  all: { preset: "Glass", pitch: 3 }, // two up
  tap:    { pitch: 300,
            decay: 120 },
  "select": { from: 'tap' },
  toggle: { volume: 20 },
};
`,
  );
});

test("reads types, as const, negative numbers and other ways to export", () => {
  for (const text of [
    `import type { Changes } from "tonette/vanilla";\nexport const changes: Changes = { all: { pitch: -2 } };\n`,
    `export const changes = { all: { pitch: -2 } } as const;\n`,
    `const own = ({ all: { pitch: -2 } }) satisfies object;\nexport { own as changes };\n`,
    `const changes = { all: { pitch: -2 } };\nexport { changes };\n`,
  ]) {
    const app = withFile(text);
    const answer = app.save({ all: { pitch: -2 } }, { all: { pitch: -5 } });
    assert.equal(answer.changes, true, text);
    assert.equal(
      app.read("app/sound-changes.ts"),
      text.replace("pitch: -2", "pitch: -5"),
    );
  }
});

test("finds it in the same file, written in place, and through an alias", () => {
  const inFile = project({
    "a.tsx": `import { Sounds } from "tonette";\nconst mine = { tap: { pitch: 1 } };\nexport default () => <Sounds changes={mine} />;\n`,
  });
  assert.equal(
    inFile.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
    true,
  );
  assert.match(inFile.read("a.tsx"), /const mine = \{ tap: \{ pitch: 2 \} \};/);

  const inPlace = project({
    "a.tsx": `import { Sounds } from "tonette";\nexport default () => <Sounds changes={{ tap: { pitch: 1 } }} />;\n`,
  });
  assert.equal(
    inPlace.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
    true,
  );
  assert.match(inPlace.read("a.tsx"), /changes=\{\{ tap: \{ pitch: 2 \} \}\}/);

  const aliased = project({
    "tsconfig.json": `{\n  // Theirs\n  "compilerOptions": { "paths": { "~lib/*": ["./src/lib/*"], } },\n}`,
    "src/a.tsx": `import { Sounds } from "tonette";\nimport c from "~lib/sounds";\nexport default () => <Sounds changes={c} />;\n`,
    "src/lib/sounds.ts": `export default { tap: { pitch: 1 } };\n`,
  });
  assert.equal(
    aliased.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
    true,
  );
  assert.equal(
    aliased.read("src/lib/sounds.ts"),
    `export default { tap: { pitch: 2 } };\n`,
  );
});

test("empties it, and fills it again", () => {
  const app = withFile(`export const changes = {\n  tap: { pitch: 1 },\n};\n`);
  assert.equal(app.save({ tap: { pitch: 1 } }, {}).changes, true);
  assert.equal(
    app.read("app/sound-changes.ts"),
    `export const changes = {};\n`,
  );
  assert.equal(app.save({}, { tap: { pitch: 1 } }).changes, true);
  assert.match(
    app.read("app/sound-changes.ts"),
    /changes = \{ tap: \{ pitch: 1 \} \};/,
  );
});

test("Windows line ends stay", () => {
  const app = withFile(
    `export const changes = {\r\n  tap: { pitch: 1 },\r\n  copy: { pitch: 2 },\r\n};\r\n`,
  );
  const given = { tap: { pitch: 1 }, copy: { pitch: 2 } };
  assert.equal(
    app.save(given, { copy: { pitch: 2 }, toggle: { pitch: 4 } }).changes,
    true,
  );
  assert.equal(
    app.read("app/sound-changes.ts"),
    `export const changes = {\r\n  copy: { pitch: 2 },\r\n  toggle: { pitch: 4 },\r\n};\r\n`,
  );
});

test("leaves alone what isn't written out", () => {
  for (const text of [
    `const up = 1;\nexport const changes = { tap: { pitch: up } };\n`,
    `const more = {};\nexport const changes = { ...more, tap: { pitch: 1 } };\n`,
    `export const changes = { ["tap"]: { pitch: 1 } };\n`,
    `export const changes = make({ tap: { pitch: 1 } });\n`,
    `export let changes = { tap: { pitch: 1 } };\n`,
    `export const changes = { tap: { pitch: process.env.UP ? 1 : 2 } };\n`,
    `export const changes = { tap: { pitch: 1 }, tap: { pitch: 1 } };\n`,
    `export const changes = { get tap() { return { pitch: 1 } } };\n`,
    `export { changes } from "some-package";\n`,
  ]) {
    const app = withFile(text);
    const answer = app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } });
    assert.deepEqual(
      answer,
      { changes: false, wrote: false, marks: [], files: [], why: "unclear" },
      text,
    );
    app.untouched();
  }
});

test("says which file has an error", () => {
  const good = `export const changes = { tap: { pitch: 1 } };\n`;
  const broken = (file) => ({
    changes: false,
    wrote: false,
    marks: [],
    files: [],
    why: "broken",
    file,
  });
  for (const [app, file] of [
    [withFile("this isn't code\n"), "app/sound-changes.ts"],
    [withFile(good, LAYOUT.replace("return (", "return ((")), "app/layout.tsx"],
  ]) {
    const answer = app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } });
    assert.deepEqual(answer, broken(file));
    app.untouched();
  }
});

test("says so when nothing was written", () => {
  const good = `export const changes = { tap: { pitch: 1 } };\n`;
  const app = project({
    "app/layout.tsx": LAYOUT,
    "app/sound-changes.ts": good,
    "app/list.tsx": `export const List = () => all.map((name) => (\n  <a key={name}>{name}</a>\n));\n`,
  });
  const given = { tap: { pitch: 1 } };
  const mark = {
    key: "link",
    name: "link",
    place: "app/list.tsx:2",
    tag: "a",
    only: true,
    text: "Home",
    attributes: {},
  };
  const answer = app.save(given, { ...given, link: { from: "tap" } }, [mark]);
  assert.deepEqual(answer, {
    changes: true,
    wrote: false,
    marks: [],
    files: [],
    why: "unclear",
  });
  app.untouched();
});

test("leaves alone props, and names that could be two things", () => {
  for (const layout of [
    LAYOUT.replace("changes={changes}", "{...props}"),
    LAYOUT.replace("({ children })", "({ children, changes })"),
    LAYOUT.replace("return (", "const changes = {};\n  return ("),
    LAYOUT.replace("changes={changes}", "changes={useChanges()}"),
    LAYOUT.replace("changes={changes}", "changes={a ? changes : {}}"),
  ]) {
    const app = withFile(
      `export const changes = { tap: { pitch: 1 } };\n`,
      layout,
    );
    const answer = app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } });
    assert.equal(answer.changes, false, layout);
    app.untouched();
  }
});

test("doesn't save over a file that has something else by now", () => {
  const app = withFile(`export const changes = { tap: { pitch: 9 } };\n`);
  const answer = app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } });
  assert.equal(answer.why, "different");
  app.untouched();
});

test("two of them are only told apart when one is right", () => {
  const two = (a, b) =>
    project({
      "a.tsx": `import { Sounds } from "tonette";\nexport default () => <Sounds changes={{ tap: { pitch: ${a} } }} />;\n`,
      "b.tsx": `import { Sounds } from "tonette";\nexport default () => <Sounds changes={{ tap: { pitch: ${b} } }} />;\n`,
    });
  const right = two(1, 5);
  assert.equal(
    right.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
    true,
  );
  assert.match(right.read("a.tsx"), /pitch: 2/);
  assert.match(right.read("b.tsx"), /pitch: 5/);
  const either = two(1, 1);
  assert.equal(
    either.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).why,
    "unclear",
  );
  either.untouched();
});

test("a file it can't write to stays, and so does the rest", () => {
  const app = withFile(`export const changes = { tap: { pitch: 1 } };\n`);
  chmodSync(join(app.root, "app/sound-changes.ts"), 0o444);
  const answer = app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } });
  assert.deepEqual(answer, {
    changes: false,
    wrote: false,
    marks: [],
    files: [],
    why: "locked",
  });
  app.untouched();
});

test("a new file that can't be made leaves the layout as it was", () => {
  const app = project({
    "app/layout.tsx": `import { Sounds } from "tonette";\nexport default () => <Sounds />;\n`,
  });
  chmodSync(join(app.root, "app"), 0o555);
  const answer = app.save({}, { tap: { pitch: 2 } });
  chmodSync(join(app.root, "app"), 0o755);
  assert.equal(answer.why, "locked");
  app.untouched();
});

test("never outside the project, or in what it installed", () => {
  const app = project({
    "app/layout.tsx": LAYOUT.replace("./sound-changes", "../../outside"),
    "node_modules/x/a.tsx": `import { Sounds } from "tonette";\nexport default () => <Sounds />;\n`,
  });
  const outside = join(work, "outside.ts");
  writeFileSync(outside, `export const changes = { tap: { pitch: 1 } };\n`);
  assert.equal(
    app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
    false,
  );
  assert.match(readFileSync(outside, "utf8"), /pitch: 1 /);

  // A link that leads out of it.
  const linked = project({ "app/layout.tsx": LAYOUT });
  symlinkSync(outside, join(linked.root, "app/sound-changes.ts"));
  assert.equal(
    linked.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
    false,
  );
  assert.match(readFileSync(outside, "utf8"), /pitch: 1 /);

  const mark = {
    key: "a",
    name: "copy",
    tag: "button",
    only: false,
    text: "",
    attributes: {},
  };
  for (const place of [
    "../outside.ts:1",
    "node_modules/x/a.tsx:2",
    "/etc/hosts:1",
  ])
    assert.deepEqual(app.save({}, {}, [{ ...mark, place }]).marks, []);
  app.untouched();
});

// ---- Without React ----

test("start() in a script, in Vue and in Svelte", () => {
  const plain = project({
    "main.js": `import { start } from "tonette/vanilla";\n\nstart();\n`,
  });
  assert.equal(plain.save({}, { tap: { pitch: 1 } }).changes, true);
  assert.equal(
    plain.read("main.js"),
    `import { start } from "tonette/vanilla";\nimport { changes } from "./sound-changes";\n\nstart({ changes });\n`,
  );
  const more = project({
    "main.js": `import { start } from "tonette/vanilla";\n\nstart({ links: true });\n`,
  });
  assert.equal(more.save({}, { tap: { pitch: 1 } }).changes, true);
  assert.match(more.read("main.js"), /start\(\{ links: true, changes \}\);/);

  for (const [name, text] of [
    [
      "src/App.vue",
      `<!-- <script> isn't one --><script setup lang="ts">\nimport { start } from "tonette/vanilla";\n\nstart();\n</script>\n\n<template>\n  <button>{{ "<b>" }}</button>\n</template>\n`,
    ],
    [
      "src/routes/+layout.svelte",
      `<script lang="ts">\n  import { start } from "tonette/vanilla";\n\n  start();\n</script>\n\n{#if true}<button>Hi</button>{/if}\n`,
    ],
  ]) {
    const app = project({ [name]: text });
    assert.equal(app.save({}, { tap: { pitch: 1 } }).changes, true, name);
    const code = app.read(name);
    assert.match(code, /start\(\{ changes \}\);/);
    assert.match(
      code,
      /\n {0,2}import \{ changes \} from "\.\/sound-changes";\n/,
    );
    assert.ok(existsSync(join(app.root, dirname(name), "sound-changes.ts")));
    assert.equal(
      code.slice(code.indexOf("</script>")),
      text.slice(text.indexOf("</script>")),
    );
    // And again, now that it's there.
    assert.equal(
      app.save({ tap: { pitch: 1 } }, { tap: { pitch: 2 } }).changes,
      true,
    );
  }
});

// ---- The elements ----

const PAGE = `export function Page({ items }) {
  return (
    <main>
      <button className="a" onClick={save}>Save it</button>
      <button
        type="button"
        data-sound="tap"
      >
        <Icon /> Close
      </button>
      {items.map((item) => (
        <button key={item}>Copy</button>
      ))}
      <Fancy tone="x">Go</Fancy>
      <button data-sound={which}>Which</button>
      <b>a</b><button>One</button><button>Two</button>
      <button
        // Why it's here.
        id="b"
      >{label}</button>
    </main>
  );
}
`;
const FANCY = `export function Fancy({ tone, ...rest }) {
  return <button {...rest} />;
}
export function Plain({ children }) {
  return <button>{children}</button>;
}
`;
const just = (text) => ({
  only: true,
  text,
  attributes: { class: "a x", type: "button", id: "b" },
});
const page = () => project({ "src/page.tsx": PAGE, "src/fancy.tsx": FANCY });
const line = (words, text = PAGE) =>
  text.slice(0, text.indexOf(words)).split("\n").length;
const at = (words, more) => ({
  key: "k",
  name: "copy",
  tag: "button",
  only: false,
  text: "",
  attributes: {},
  place: `src/page.tsx:${line(words)}`,
  ...more,
});

test("gives an element its data-sound, and changes nothing else", () => {
  const app = page();
  const mark = at(`<button className="a"`, just("Save it"));
  assert.deepEqual(app.save({}, {}, [mark]).marks, ["k"]);
  assert.equal(
    app.read("src/page.tsx"),
    PAGE.replace(
      `<button className="a"`,
      `<button data-sound="copy" className="a"`,
    ),
  );
});

test("changes one that's there, and follows how they're laid out", () => {
  const app = page();
  const mark = at(`<button\n        type`, just("Close"));
  assert.deepEqual(app.save({}, {}, [mark]).marks, ["k"]);
  assert.equal(
    app.read("src/page.tsx"),
    PAGE.replace(`data-sound="tap"`, `data-sound="copy"`),
  );
  const tall = page();
  assert.deepEqual(
    tall.save({}, {}, [
      at(`<button\n        // Why`, { attributes: { id: "b" } }),
    ]).marks,
    ["k"],
  );
  assert.match(tall.read("src/page.tsx"), /<button\n? *(data-sound="copy")?/);
  assert.match(tall.read("src/page.tsx"), /\/\/ Why it's here\.\n {8}id="b"/);
});

test("all of a list can have it, but not one of them", () => {
  const all = page();
  assert.deepEqual(
    all.save({}, {}, [at("<button key", { text: "Copy" })]).marks,
    ["k"],
  );
  assert.match(
    all.read("src/page.tsx"),
    /<button data-sound="copy" key=\{item\}>/,
  );
  const one = page();
  const answer = one.save({}, {}, [at("<button key", just("Copy"))]);
  assert.deepEqual([answer.marks, answer.why], [[], "unclear"]);
  one.untouched();
});

test("leaves elements alone that it can't be sure of", () => {
  for (const mark of [
    // Worked out there.
    at("<button data-sound={which}"),
    // Two on the line.
    at("<b>a</b>"),
    // Its words come from somewhere else.
    at("<button\n        // Why", just("Hello")),
    // Other words than it had.
    at(`<button className="a"`, just("Save")),
    // Another one, by what's written on it.
    at(`<button className="a"`, { attributes: { class: "b" } }),
    at(`<button className="a"`, { text: "Red", attributes: { class: "a" } }),
    // Something else is there now.
    at("<main>"),
    // A component that nothing is known about.
    at("<Fancy", { tag: "Fancy" }),
    // One that keeps it to itself.
    at("<Fancy", {
      tag: "Fancy",
      through: { place: "src/fancy.tsx:5", tag: "button" },
    }),
    at("<main>", { place: "src/gone.tsx:3" }),
  ]) {
    const app = page();
    const answer = app.save({}, {}, [mark]);
    assert.deepEqual(
      [answer.marks, answer.why],
      [[], "unclear"],
      JSON.stringify(mark),
    );
    app.untouched();
  }
});

test("Next.js's link can have it, and no other that's called that", () => {
  const text = (from) =>
    `import Link from "${from}";\n\nexport const Nav = () => (\n  <Link href="/docs">Docs</Link>\n);\n`;
  const mark = {
    key: "k",
    name: "copy",
    tag: "a",
    only: true,
    text: "Docs",
    attributes: { href: "/docs" },
    place: "src/nav.tsx:4",
  };
  const app = project({ "src/nav.tsx": text("next/link") });
  assert.deepEqual(app.save({}, {}, [mark]).marks, ["k"]);
  assert.match(app.read("src/nav.tsx"), /<Link data-sound="copy" href/);
  const other = project({ "src/nav.tsx": text("./link") });
  assert.deepEqual(other.save({}, {}, [mark]).marks, []);
  other.untouched();
});

test("and so can an app's component around that link", () => {
  const files = (from) => ({
    "src/page.tsx": `import { NavLink } from "./nav";\n\nexport const Page = () => (\n  <NavLink href="/docs">Docs</NavLink>\n);\n`,
    "src/nav.tsx": `import Link from "next/link";\nimport Next from "${from}";\n\nexport function NavLink({ on, ...rest }) {\n  return <Next className="nav" {...rest} />;\n}\n`,
  });
  const mark = {
    key: "k",
    name: "copy",
    tag: "NavLink",
    within: "Page",
    only: true,
    text: "Docs",
    attributes: { href: "/docs" },
    place: "src/page.tsx:4",
    through: { place: "src/nav.tsx:5", tag: "a" },
  };
  // Under a second name as well.
  const app = project(files("next/link"));
  assert.deepEqual(app.save({}, {}, [mark]).marks, ["k"]);
  assert.match(app.read("src/page.tsx"), /<NavLink data-sound="copy" href/);
  const other = project(files("./mine"));
  assert.deepEqual(other.save({}, {}, [mark]).marks, []);
  other.untouched();
});

test("a component that hands it on can have it", () => {
  const app = page();
  const mark = at("<Fancy", {
    tag: "Fancy",
    text: "Go",
    through: { place: "src/fancy.tsx:2", tag: "button" },
  });
  assert.deepEqual(app.save({}, {}, [mark]).marks, ["k"]);
  assert.match(app.read("src/page.tsx"), /<Fancy data-sound="copy" tone="x">/);
});

test("saves the rest when one element is unclear", () => {
  const app = project({
    "src/page.tsx": PAGE,
    "src/a.tsx": `import { Sounds } from "tonette";\nexport default () => <Sounds />;\n`,
  });
  const answer = app.save(
    {},
    { good: { from: "copy", pitch: 4 }, bad: { pitch: 1 } },
    [
      { ...at(`<button className="a"`, just("Save it")), key: "good" },
      { ...at("<button data-sound={which}"), key: "bad" },
    ],
  );
  assert.deepEqual(answer.marks, ["good"]);
  assert.equal(answer.changes, true);
  assert.equal(answer.why, "unclear");
  // Nothing's there for the one that has no use for it yet.
  assert.match(app.read("src/sound-changes.ts"), /good: /);
  assert.doesNotMatch(app.read("src/sound-changes.ts"), /bad/);
});

// ---- What may be asked ----

test("only takes names, numbers and plain words", () => {
  const mark = {
    key: "a",
    name: "b",
    tag: "button",
    place: "a.tsx:1",
    only: false,
    text: "",
    attributes: {},
  };
  const good = { given: {}, next: { tap: { from: "copy" } }, marks: [mark] };
  assert.ok(asked(good));
  for (const bad of [
    null,
    1,
    {},
    { ...good, next: [] },
    { ...good, next: { tap: { from: `"};evil();//` } } },
    { ...good, next: { "a b": {} } },
    { ...good, next: { tap: { pitch: null } } },
    { ...good, next: JSON.parse(`{"__proto__":{"a":1}}`) },
    { ...good, next: { a: { b: { c: { d: { e: 1 } } } } } },
    { ...good, marks: [null] },
    { ...good, marks: [{ ...mark, name: `"><script>` }] },
    { ...good, marks: [{ ...mark, place: "../a.tsx:1" }] },
    { ...good, marks: [{ ...mark, tag: "a b" }] },
  ])
    assert.equal(asked(bad), undefined, JSON.stringify(bad));
});

test("only in the component that made the element", () => {
  const twins = `export function One() {
  return <button className="a">Buy</button>;
}
export const Two = () => <button className="a">Buy</button>;
export default () => <button className="a">Buy</button>;
`;
  const at = (line, within) => {
    const app = project({ "src/twins.tsx": twins });
    const mark = {
      key: "k",
      name: "k",
      tag: "button",
      place: `src/twins.tsx:${line}`,
      within,
      only: true,
      text: "Buy",
      attributes: { class: "a" },
    };
    return app.save({}, {}, [mark]).marks.length;
  };
  assert.deepEqual(
    [at(2, "One"), at(4, "Two"), at(5, "default"), at(2)],
    [1, 1, 1, 1],
  );
  assert.deepEqual([at(2, "Two"), at(4, "One")], [0, 0]);
});

test("only while the page has the code that's in the file", () => {
  const save = (made) => {
    const app = project({ "a.tsx": `<button id="b">Go</button>;\n` });
    const written = statSync(join(app.root, "a.tsx")).mtimeMs;
    const mark = {
      key: "k",
      name: "k",
      tag: "button",
      place: "a.tsx:1",
      made: made && written + made,
      only: true,
      text: "Go",
      attributes: { id: "b" },
    };
    return app.save({}, {}, [mark]).marks.length;
  };
  assert.deepEqual([save(), save(20), save(-20)], [0, 1, 0]);
});

test("a page with the code from before it saved", () => {
  const code = `export const Page = () => (
  <main>
    <button
      id="a"
    >
      Go
    </button>
    <button id="b">Buy</button>
    <button id="c">Buy</button>
  </main>
);
`;
  const start = (text = code) => {
    const app = project({ "a.tsx": text });
    const file = join(app.root, "a.tsx");
    const made = statSync(file).mtimeMs + 1;
    const wait = () => {
      while (Date.now() < statSync(file).mtimeMs + 5);
    };
    /** The page never gets newer code, so it's always these lines. */
    const put = (id, line, name, hover) => {
      wait();
      const text = id === "a" ? "Go" : "Buy";
      const mark = { key: "k", tag: "button", place: `a.tsx:${line}`, made };
      return app.save({}, {}, [
        { ...mark, name, hover, only: true, text, attributes: { id } },
      ]).marks.length;
    };
    return { ...app, file, put, wait };
  };
  for (const text of [code, code.replaceAll("\n", "\r\n")]) {
    const app = start(text);
    // The first of them moves all that's below it.
    assert.equal(app.put("a", 3, "open", "off"), 1);
    assert.equal(app.put("c", 9, undefined, "off"), 1);
    assert.match(app.read("a.tsx"), /<button data-hover-sound="off" id="c">/);
    assert.equal(app.put("b", 8, "delete"), 1);
    assert.match(app.read("a.tsx"), /<button data-sound="delete" id="b">/);
    assert.equal(app.put("c", 9, undefined, "none"), 1);
    assert.equal(app.put("a", 3, "tap", "none"), 1);
    assert.equal(
      app.read("a.tsx").replaceAll("\r\n", "\n"),
      code
        .replace(`id="a"`, `data-sound="tap"\n      id="a"`)
        .replace(`id="b"`, `data-sound="delete" id="b"`),
    );
  }

  // Anyone else's change in between, and it's a guess again.
  const app = start();
  assert.equal(app.put("b", 8, "open"), 1);
  app.wait();
  writeFileSync(app.file, `// Mine\n${app.read("a.tsx")}`);
  const mine = app.read("a.tsx");
  assert.equal(app.put("b", 8, "delete"), 0);
  assert.equal(app.put("c", 9, "delete"), 0);
  assert.equal(app.read("a.tsx"), mine);
});

test("a page that says which code it has, and not since when", () => {
  const button = `<button>Go</button>`;
  const code = `const All = () => (\n  <p>\n    ${button}\n    ${button}\n  </p>\n);\n`;
  const start = (text = code) => {
    const app = project({ "a.tsx": text });
    const put = (line, name, version) =>
      app.save({}, {}, [
        {
          key: "k",
          name,
          tag: "button",
          place: `a.tsx:${line}`,
          only: true,
          text: "Go",
          attributes: {},
          ...version,
        },
      ]).marks.length;
    return { ...app, put };
  };
  const code1 = { code: idOf(code) };
  const app = start(code.replaceAll("\n", "\r\n"));
  assert.equal(app.put(4, "open", code1), 1);
  assert.match(app.read("a.tsx"), /<button>Go[^]*<button data-sound="open">/);
  // From before that was written, and then with it.
  assert.equal(app.put(3, "tap", code1), 1);
  const code2 = { code: idOf(app.read("a.tsx")) };
  assert.equal(app.put(3, "delete", code2), 1);
  assert.match(app.read("a.tsx"), /"delete">Go[^]*"open">Go/);

  // The same line is another one of them once someone adds one.
  const other = start();
  const added = code.replace(button, `${button}\n    ${button}`);
  writeFileSync(join(other.root, "a.tsx"), added);
  assert.equal(other.put(4, "open", code1), 0);
  // Not even if it's said to be new.
  assert.equal(other.put(4, "open", { ...code1, made: Infinity }), 0);
  assert.equal(other.put(4, "open", { made: undefined }), 0);
  assert.equal(other.read("a.tsx"), added);
});

test("takes a data-sound out again", () => {
  const tags = [
    `<button>Go</button>`,
    `<button id="b">Go</button>`,
    `<button\n    id="b"\n    type="button"\n  >\n    Go\n  </button>`,
  ];
  for (const tag of tags) {
    const app = project({
      "a.tsx": `export const A = () => (\n  ${tag}\n);\n`,
    });
    const put = (name) => {
      const mark = { key: "k", name, tag: "button", place: "a.tsx:2" };
      const attributes = {
        ...(tag.includes("id=") && { id: "b" }),
        ...(tag.includes("type=") && { type: "button" }),
      };
      const all = { ...mark, only: true, text: "Go", attributes };
      assert.ok(asked({ given: {}, next: {}, marks: [all] }));
      return app.save({}, {}, [all]).marks.length;
    };
    // There's none yet.
    assert.equal(put(null), 0);
    assert.equal(put("like"), 1);
    assert.match(app.read("a.tsx"), /data-sound="like"/);
    assert.equal(put(null), 1);
    app.untouched();
  }
});

test("hover sounds: on and off in a tag", () => {
  const on = { given: false, next: true };
  const off = { given: true, next: false };
  const turn = (tag, hover, next = {}) => {
    const app = project({
      "app/layout.tsx": `import { Sounds } from "tonette";\n\nexport default () => ${tag};\n`,
    });
    const said = save(app.root, { given: {}, next, marks: [], hover });
    if (!said.changes) app.untouched();
    return [
      said.why ?? app.read("app/layout.tsx").match(/<Sounds[^]*?\/>/)[0],
      said.wrote,
    ];
  };
  assert.deepEqual(turn("<Sounds />", on), ["<Sounds hover />", true]);
  assert.deepEqual(turn("<Sounds hover />", off), ["<Sounds />", true]);
  assert.deepEqual(turn("<Sounds links hover typing />", off), [
    "<Sounds links typing />",
    true,
  ]);
  assert.deepEqual(
    turn("<Sounds hover={false} />", on)[0],
    "<Sounds hover={true} />",
  );
  assert.deepEqual(
    turn("<Sounds hover={true} />", off)[0],
    "<Sounds hover={false} />",
  );
  assert.deepEqual(
    turn("<Sounds\n  links\n  typing\n/>", on)[0],
    "<Sounds\n  hover\n  links\n  typing\n/>",
  );
  assert.deepEqual(
    turn("<Sounds />", on, { tap: { decay: 90 } })[0],
    "<Sounds hover changes={changes} />",
  );
  assert.deepEqual(
    turn("<Sounds hover />", off, { tap: { decay: 90 } })[0],
    "<Sounds changes={changes} />",
  );
  // What it can't be sure about, or isn't what the page has.
  assert.deepEqual(turn("<Sounds hover={loud} />", on), ["unclear", false]);
  assert.deepEqual(turn("<Sounds {...props} />", on), ["unclear", false]);
  assert.deepEqual(turn("<Sounds hover />", on), ["different", false]);
  assert.deepEqual(turn("<Sounds />", off), ["different", false]);
  assert.deepEqual(turn("<><Sounds /><Sounds /></>", on), ["unclear", false]);
});

test("hover sounds: on and off without React", () => {
  const on = { given: false, next: true };
  const off = { given: true, next: false };
  const turn = (call, hover, next = {}) => {
    const app = project({
      "src/main.ts": `import { start } from "tonette/vanilla";\n\n${call};\n`,
    });
    const said = save(app.root, { given: {}, next, marks: [], hover });
    if (!said.changes) app.untouched();
    return said.why ?? app.read("src/main.ts").match(/start\([^]*\)/)[0];
  };
  assert.equal(turn("start()", on), "start({ hover: true })");
  assert.equal(turn("start({})", on), "start({ hover: true })");
  assert.equal(
    turn("start({ links: true })", on),
    "start({ links: true, hover: true })",
  );
  assert.equal(
    turn("start({\n  links: true,\n})", on),
    "start({\n  links: true,\n  hover: true,\n})",
  );
  assert.equal(turn("start({ hover: true })", off), "start({ hover: false })");
  assert.equal(
    turn("start()", on, { tap: { decay: 90 } }),
    "start({ hover: true, changes })",
  );
  assert.equal(turn("start({ hover })", on), "unclear");
  assert.equal(turn("start(options)", on), "unclear");
});

test("hover sounds: with changes that are there already", () => {
  const text = `import type { Changes } from "tonette";\n\nexport const changes: Changes = {\n  tap: { decay: 90 },\n};\n`;
  const given = { tap: { decay: 90 } };
  const hover = { given: false, next: true };
  const app = withFile(text);
  assert.equal(
    save(app.root, { given, next: given, marks: [], hover }).wrote,
    true,
  );
  assert.equal(app.read("app/sound-changes.ts"), text);
  assert.match(
    app.read("app/layout.tsx"),
    /<Sounds hover changes=\{changes\} \/>/,
  );
  const both = withFile(text);
  save(both.root, { given, next: { tap: { decay: 120 } }, marks: [], hover });
  assert.match(both.read("app/sound-changes.ts"), /decay: 120/);
  assert.match(both.read("app/layout.tsx"), /<Sounds hover changes/);
  // The page started with something else.
  const other = withFile(text);
  assert.equal(
    save(other.root, { given: {}, next: {}, marks: [], hover }).why,
    "different",
  );
  other.untouched();
  assert.ok(asked({ given, next: given, marks: [], hover }).hover.next);
  assert.equal(
    asked({ given, next: given, marks: [], hover: { given: "a", next: 1 } }),
    undefined,
  );
});

test("hover sounds: some kinds of things that differ", () => {
  const some = { tap: false };
  const turn = (tag, given, next) => {
    const app = project({
      "app/layout.tsx": `import { Sounds } from "tonette";\n\nexport default () => ${tag};\n`,
    });
    const hover = { given, next };
    const said = save(app.root, { given: {}, next: {}, marks: [], hover });
    if (!said.changes) app.untouched();
    return said.why ?? app.read("app/layout.tsx").match(/<Sounds[^]*?\/>/)[0];
  };
  const tag = "<Sounds hover={{ tap: false }} />";
  assert.equal(turn("<Sounds />", false, some), tag);
  assert.equal(turn("<Sounds hover />", true, some), tag);
  assert.equal(turn("<Sounds hover={true} links />", true, some).length, 39);
  assert.equal(turn(tag, some, true), "<Sounds hover />");
  assert.equal(turn(tag, some, false), "<Sounds hover={false} />");
  assert.equal(
    turn(tag, some, { tap: false, "my-tile": true }),
    `<Sounds hover={{ tap: false, "my-tile": true }} />`,
  );
  assert.equal(turn(tag, true, false), "different");
  assert.equal(turn("<Sounds hover={{ ...some }} />", some, true), "unclear");
  assert.equal(turn("<Sounds hover={{ tap: 1 }} />", some, true), "unclear");
  assert.equal(turn("<Sounds hover={{}} />", true, some), tag);

  const app = project({
    "src/main.ts": `import { start } from "tonette/vanilla";\n\nstart({ hover: true });\n`,
  });
  save(app.root, {
    given: {},
    next: {},
    marks: [],
    hover: { given: true, next: some },
  });
  assert.match(
    app.read("src/main.ts"),
    /start\(\{ hover: \{ tap: false \} \}\)/,
  );
});

test("an element's own hover sound: off, on and as it was", () => {
  const app = page();
  const mark = (hover, more) =>
    at(`<button className="a"`, {
      ...just("Save it"),
      name: undefined,
      hover,
      ...more,
    });
  const with_ = (said) =>
    PAGE.replace(`<button className="a"`, `<button${said} className="a"`);
  const put = (...marks) => app.save({}, {}, marks).marks.length;
  assert.equal(put(mark("off")), 1);
  assert.equal(app.read("src/page.tsx"), with_(` data-hover-sound="off"`));
  assert.equal(put(mark("on")), 1);
  assert.equal(app.read("src/page.tsx"), with_(` data-hover-sound="on"`));
  assert.equal(put(mark("none")), 1);
  assert.equal(app.read("src/page.tsx"), PAGE);
  // It isn't written there, so what says it is somewhere else.
  assert.equal(put(mark("none")), 0);
  // Both at once, or neither.
  assert.equal(put(mark("off", { name: "copy" })), 1);
  assert.equal(
    app.read("src/page.tsx"),
    with_(` data-sound="copy" data-hover-sound="off"`),
  );
  assert.equal(put(mark("on", { name: "copy" })), 0);
  assert.equal(
    app.read("src/page.tsx"),
    with_(` data-sound="copy" data-hover-sound="off"`),
  );
});

test("what may be asked about hover sounds", () => {
  const mark = at("<Fancy", { name: undefined });
  const ask = (more, hover) =>
    asked({ given: {}, next: {}, marks: [{ ...mark, ...more }], hover });
  assert.ok(ask({ hover: "off" }));
  assert.equal(ask({}), undefined);
  assert.equal(ask({ hover: `off" onClick="x` }), undefined);
  assert.ok(ask({ hover: "on" }, { given: true, next: { tap: false } }));
  for (const next of [{ tap: "x" }, { "a b": true }, [true], null, "on"])
    assert.equal(ask({ hover: "on" }, { given: true, next }), undefined);
});
