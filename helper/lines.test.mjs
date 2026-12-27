// `pnpm test`: where Vue says each element is written, and what Nuxt is given.
import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { compileTemplate, parse } from "vue/compiler-sfc";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = realpathSync(mkdtempSync(join(tmpdir(), "tonette-lines-")));
after(() => rmSync(work, { recursive: true, force: true }));
writeFileSync(join(work, "package.json"), `{"type":"module"}`);
await build({
  absWorkingDir: repo,
  entryPoints: {
    lines: "helper/lines.ts",
    nuxt: "helper/nuxt.ts",
    helper: "helper/answer.ts",
    saving: "src/lib/studio/saving.ts",
  },
  entryNames: "[name]",
  outdir: work,
  bundle: true,
  format: "esm",
  platform: "node",
  logLevel: "error",
});
const { linesOf, addLines } = await import(join(work, "lines.js"));
const { idOf } = await import(join(work, "saving.js"));
const { default: tonette } = await import(join(work, "nuxt.js"));

const root = "/app";
const step = linesOf(root);
/** What Vue makes of a file, as Vite has it do that. */
function compile(source, { ssr = false, path = "/app/src/A.vue" } = {}) {
  const { descriptor } = parse(source, { filename: path });
  const { code, errors } = compileTemplate({
    source: descriptor.template.content,
    ast: descriptor.template.lang ? undefined : descriptor.template.ast,
    filename: path,
    id: "a",
    ssr,
    ssrCssVars: [],
    compilerOptions: { nodeTransforms: [step] },
  });
  assert.deepEqual(errors, []);
  return code;
}
const attributes = (code) =>
  [...code.matchAll(/data-tonette-at(?:\\?"|=|:|\s)*([^"\\ ]+)/g)]
    .map(([, at]) => at)
    .sort();
const keys = (code) =>
  [...code.matchAll(/Symbol\.for\("tonette-at"\)\]: "([^" ]+)/g)].map(
    ([, at]) => at,
  );

const FILE = `<script setup>
import Card from "./Card.vue";
</script>

<template>
  <main>
    <Card title="a" @click="go"><b>One</b></Card>
    <Card /><p v-if="x">{{ x }}</p>
    <Card v-bind="rest" />
    <li v-for="a in all" :key="a"><button @click="go">Go</button></li>
  </main>
</template>
`;

test("elements have their place, and components have a key", () => {
  const code = compile(FILE);
  assert.deepEqual(attributes(code), [
    "src/A.vue:10:35",
    "src/A.vue:10:5",
    "src/A.vue:6:3",
    "src/A.vue:7:33",
    "src/A.vue:8:13",
  ]);
  assert.ok(code.includes(idOf(FILE)));
  // The one with `v-bind="rest"` has none, as Vue puts its props together.
  assert.deepEqual(keys(code).sort(), ["src/A.vue:7:5", "src/A.vue:8:5"]);
});

test("a component that's all there is in a template says so", () => {
  const rootOf = (template) =>
    compile(`<template>\n${template}\n</template>`).match(
      /Symbol\.for\("tonette-root"\)\]: "([^" ]+)/,
    )?.[1];
  assert.equal(
    rootOf(`<!-- a --><Card a="1"><Icon /></Card>`),
    "src/A.vue:2:11",
  );
  // Its own place can't be there, and it isn't the one of what's in it.
  assert.equal(rootOf(`<Card v-bind="rest"><Icon /></Card>`), undefined);
  // Which one it is isn't known, or there's no single one.
  assert.equal(rootOf(`<Card v-if="a" /><Icon v-else />`), undefined);
  assert.equal(rootOf(`<Card /><Icon />`), undefined);
  assert.equal(rootOf(`<div><Card /></div>`), undefined);
});

test("a server has the same attributes, and never the key", () => {
  const code = compile(FILE, { ssr: true });
  assert.deepEqual([...new Set(attributes(code))], attributes(compile(FILE)));
  assert.ok(!code.includes("Symbol.for"));
});

test("not in what's installed, outside the project or in Pug", () => {
  for (const path of ["/app/node_modules/x/A.vue", "/other/A.vue"])
    assert.ok(!compile(FILE, { path }).includes("tonette-at"));
  // The one after a file that has none isn't taken for that one.
  assert.equal(attributes(compile(FILE)).length, 5);
});

const config = (options, mode = "development") => ({
  mode,
  plugins: [{ name: "vite:vue", api: { options } }, { name: "other" }],
});

test("keeps what Vue's plugin was given, and is added once", () => {
  const mine = () => {};
  const given = config({
    include: /x/,
    template: {
      transformAssetUrls: false,
      compilerOptions: { nodeTransforms: [mine], whitespace: "preserve" },
    },
  });
  // node --test has nothing of Vitest's.
  addLines(given, root);
  addLines(given, root);
  const { include, template } = given.plugins[0].api.options;
  assert.deepEqual(include, /x/);
  assert.equal(template.transformAssetUrls, false);
  assert.equal(template.compilerOptions.whitespace, "preserve");
  assert.equal(template.compilerOptions.nodeTransforms.length, 2);
  assert.equal(template.compilerOptions.nodeTransforms[0], mine);
  const testing = config({}, "test");
  addLines(testing, root);
  assert.deepEqual(testing.plugins[0].api.options, {});
});

function nuxt(options = {}) {
  const hooks = {};
  const called = [];
  return {
    hooks,
    called,
    options: {
      dev: true,
      rootDir: work,
      alias: { "~": `${work}/app`, "#app": "x" },
      vite: { define: { A: "1" }, plugins: ["mine"] },
      ...options,
    },
    hook: (name, does) => (hooks[name] = does),
    callHook: async (...all) => called.push(all),
  };
}
const ask = (address) =>
  new Promise((done) => {
    const sent = request(address, { agent: false }, (response) => {
      response.resume();
      done(response.statusCode);
    });
    sent.on("error", ({ code }) => done(code));
    sent.end();
  });

test("Nuxt: nothing outside development", () => {
  for (const options of [{ dev: false }, { test: true }]) {
    const app = nuxt(options);
    tonette({}, app);
    assert.deepEqual(app.hooks, {});
    assert.deepEqual(app.options.vite, {
      define: { A: "1" },
      plugins: ["mine"],
    });
  }
});

test("Nuxt: gives the address, and lets go of the port when it closes", async () => {
  const app = nuxt();
  tonette({}, app);
  const { define, plugins } = app.options.vite;
  assert.equal(define.A, "1");
  assert.equal(plugins[0], "mine");
  assert.equal(plugins.length, 2);
  const address = JSON.parse(define.__TONETTE_HELPER__);
  assert.match(address, /^http:\/\/127\.0\.0\.1:\d+\/\?key=[\w-]+$/);
  await new Promise((done) => setTimeout(done, 100));
  assert.equal(typeof (await ask(address)), "number");

  // The next one starts before this one is gone, at the same address.
  const next = nuxt();
  tonette({}, next);
  assert.equal(
    JSON.parse(next.options.vite.define.__TONETTE_HELPER__),
    address,
  );
  await app.hooks.close();
  await new Promise((done) => setTimeout(done, 700));
  assert.equal(typeof (await ask(address)), "number");
  await next.hooks.close();
  assert.equal(await ask(address), "ECONNREFUSED");
});
