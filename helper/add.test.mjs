// `pnpm test`: what `tonette add` does to people's apps, and what it leaves
// alone. The library and npm are stand-ins here.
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
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { after, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = realpathSync(mkdtempSync(join(tmpdir(), "tonette-add-")));

const PRESETS = {
  upright: ["Upright", { click: 3, success: 1, paid: 1 }],
  glass: ["Glass", { click: 1, success: 1, paid: 1 }],
  things: ["Real things", { "light-on": 2, "drawer-open": 1 }],
  odd: ["Odd", { "../../x": 1 }],
  broken: ["Broken", { click: 1, success: 1 }],
};
const USES = {
  click: "any ordinary button is pressed",
  paid: "a payment went through",
  "light-on": "a light goes on",
  // Not something to write in anyone's code.
  success: "it worked\nprocess.exit()",
};
const sound = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(200, 7)]);
let asked = [];
const server = createServer(({ url }, answer) => {
  asked.push(url);
  const [, , id, file] = url.split("/");
  if (id === "presets.json")
    return answer.end(
      JSON.stringify([{ id: "upright" }, { id: "glass" }, { id: "wood" }]),
    );
  const preset = Object.hasOwn(PRESETS, id) && PRESETS[id];
  if (!preset) return answer.writeHead(404).end();
  if (file === "preset.json")
    return answer.end(
      JSON.stringify({ id, name: preset[0], takes: preset[1], uses: USES }),
    );
  answer.end(
    id === "broken" && file === "success.mp3" ? "<!doctype html>" : sound,
  );
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
process.env.TONETTE_LIBRARY = `http://127.0.0.1:${server.address().port}`;
after(() => {
  server.close();
  rmSync(work, { recursive: true, force: true });
});

// The compiler that a Vue app has.
mkdirSync(join(work, "node_modules"));
symlinkSync(
  join(repo, "node_modules/vue"),
  join(work, "node_modules/vue"),
  "junction",
);

await build({
  absWorkingDir: repo,
  entryPoints: ["helper/add.ts", "helper/bring.ts"],
  outdir: work,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  format: "esm",
  platform: "node",
  logLevel: "error",
});
const { add, isAsNew, closest } = await import(join(work, "add.mjs"));
const { save } = await import(join(work, "bring.mjs"));
const [, packageVersion] = readFileSync(
  join(repo, "src/lib/site/site.ts"),
  "utf8",
).match(/packageVersion = "([^"]+)"/);

// npm, which puts in what it's asked for, or says why not.
const isWindows = process.platform === "win32";
mkdirSync(join(work, "bin"));
writeFileSync(
  join(work, "bin/npm"),
  `#!/bin/sh
echo "$@" >> npm-was-asked
if [ -e npm-fails ]; then echo "No network"; exit 1; fi
mkdir -p node_modules/tonette
echo '{"version":"${packageVersion}"}' > node_modules/tonette/package.json
`,
);
chmodSync(join(work, "bin/npm"), 0o755);
process.env.PATH = `${join(work, "bin")}${delimiter}${process.env.PATH}`;

let count = 0;
beforeEach(() => (asked = []));
/** An app with these files, which has the package already unless it's said. */
function app(uses, files, { has = packageVersion } = {}) {
  const root = join(work, `app-${++count}`);
  const all = {
    "package.json": JSON.stringify({
      dependencies: Object.fromEntries(uses.map((name) => [name, "1"])),
    }),
    ...(has && {
      "node_modules/tonette/package.json": `{"version":"${has}"}`,
    }),
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    if (text === undefined) continue;
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const read = (name) => readFileSync(join(root, name), "utf8");
  return {
    root,
    read,
    has: (name) => existsSync(join(root, name)),
    add: (preset, more = {}) => add(root, { preset, ...more }),
    untouched() {
      for (const [name, text] of Object.entries(all))
        assert.equal(read(name), text, name);
      const now = readdirSync(root, {
        recursive: true,
        withFileTypes: true,
      }).filter(
        (entry) => entry.isFile() && !entry.name.startsWith("npm-"),
      ).length;
      assert.equal(now, Object.keys(all).length);
    },
  };
}

const LAYOUT = `import "./globals.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body className="a">{children}</body>
    </html>
  );
}
`;
const CONFIG = `const config = {};

export default config;
`;
const next = (files, more) =>
  app(
    ["next", "react"],
    { "next.config.ts": CONFIG, "app/layout.tsx": LAYOUT, ...files },
    more,
  );
const PAGE = `<!-- <script type="module" src="/old.js"></script> -->
<div id="root"></div><script type="module" src="/src/main.tsx"></script>`;
const vite = (main, files = {}) =>
  app(["vite", "react"], {
    "index.html": PAGE,
    "vite.config.ts": `import { defineConfig } from "vite";

export default defineConfig({ plugins: [], css: { plugins: [1] } });
`,
    "src/main.tsx": main,
    ...files,
  });

test("saves the sounds, and has a Next.js app play them", async () => {
  const it = next();
  const done = await it.add("Upright");
  assert.deepEqual(readdirSync(join(it.root, "public/sounds/upright")).sort(), [
    "click-2.mp3",
    "click-3.mp3",
    "click.mp3",
    "paid.mp3",
    "success.mp3",
  ]);
  assert.equal(
    it.read("app/layout.tsx"),
    `import "./globals.css";
import { Sounds } from "tonette";
import { preset } from "./sound-preset";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body className="a">
        {children}
        <Sounds preset={preset} />
      </body>
    </html>
  );
}
`,
  );
  assert.equal(
    it.read("app/sound-preset.ts"),
    `import type { FilePreset } from "tonette";

// From Tonette's library. This puts another one here:
// npx tonette@latest add <its name>
// Its sounds go in \`data-sound\` and \`play()\` by these names.
export const preset: FilePreset = {
  name: "Upright",
  folder: "/sounds/upright",
  takes: {
    click: 3, // any ordinary button is pressed
    success: 1,
    paid: 1, // a payment went through
  },
};
`,
  );
  assert.match(
    it.read("next.config.ts"),
    /export default withTonette\(config\);/,
  );
  assert.deepEqual(done.made, ["app/sound-preset.ts"]);
  assert.deepEqual(done.wrote, ["app/layout.tsx", "next.config.ts"]);
  assert.ok(done.isOn && !done.left.length && !done.installed);
});

test("puts it last in a body over some lines", async () => {
  const it = next({
    "app/layout.tsx": LAYOUT.replace(
      `<body className="a">{children}</body>`,
      `<body>
        <Nav />
        {children}
      </body>`,
    ),
  });
  await it.add("upright");
  assert.match(
    it.read("app/layout.tsx"),
    /\n {8}\{children\}\n {8}<Sounds preset=\{preset\} \/>\n {6}<\/body>/,
  );
});

test("finds the layout with the page in it", async () => {
  const it = next({
    "app/layout.tsx": `export default ({ children }) => children;\n`,
    "app/[locale]/layout.tsx": LAYOUT,
    "app/global-error.tsx": LAYOUT,
  });
  await it.add("upright");
  assert.match(it.read("app/[locale]/layout.tsx"), /<Sounds/);
  assert.ok(it.has("app/[locale]/sound-preset.ts"));
});

test("says what to write when there are two", async () => {
  const files = {
    "app/layout.tsx": `export default ({ children }) => children;\n`,
    "app/(shop)/layout.tsx": LAYOUT,
    "app/(blog)/layout.tsx": LAYOUT,
    "tsconfig.json": "{}",
  };
  const it = next(files);
  const done = await it.add("upright");
  for (const [name, text] of Object.entries(files))
    assert.equal(it.read(name), text);
  assert.ok(!done.isOn);
  assert.match(done.left[0].what, /<body> in app\/layout\.tsx/);
  assert.ok(done.left[0].lines.includes("<Sounds preset={preset} />"));
  assert.match(it.read("app/sound-preset.ts"), /name: "Upright"/);
  // The same file has the next one.
  await it.add("glass");
  assert.match(it.read("app/sound-preset.ts"), /name: "Glass"/);
});

test("goes beside the page in the Pages Router", async () => {
  const simple = `export default function App({ Component, pageProps }) {
  return <Component {...pageProps} />;
}
`;
  const it = app(["next", "react"], { "pages/_app.jsx": simple });
  const done = await it.add("upright");
  assert.equal(
    it.read("pages/_app.jsx"),
    `import { Sounds } from "tonette";

import { preset } from "./sound-preset";

export default function App({ Component, pageProps }) {
  return (
    <>
      <Component {...pageProps} />
      <Sounds preset={preset} />
    </>
  );
}
`,
  );
  assert.match(it.read("pages/sound-preset.js"), /@type \{import\("tonette"\)/);
  assert.match(done.left[0].what, /config/);

  const around = app(["next", "react"], {
    "src/pages/_app.tsx": `import "../a.css";

export default function App({ Component, pageProps }) {
  return (
    <Theme>
      <Component {...pageProps} />
    </Theme>
  );
}
`,
  });
  await around.add("upright");
  assert.match(
    around.read("src/pages/_app.tsx"),
    /return \(\n {4}<>\n {6}<Theme>\n {8}<Component \{\.\.\.pageProps\} \/>\n {6}<\/Theme>\n {6}<Sounds preset=\{preset\} \/>\n {4}<\/>\n {2}\);/,
  );
});

test("goes beside the app in Vite", async () => {
  const strict = vite(`import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`);
  await strict.add("upright");
  assert.match(
    strict.read("src/main.tsx"),
    /<App \/>\n {4}<Sounds preset=\{preset\} \/>\n {2}<\/StrictMode>/,
  );
  // Only the config's own list.
  assert.match(
    strict.read("vite.config.ts"),
    /plugins: \[tonette\(\)\], css: \{ plugins: \[1\] \}/,
  );

  const bare = vite(`import ReactDOM from "react-dom/client";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
`);
  await bare.add("upright");
  assert.match(
    bare.read("src/main.tsx"),
    /\.render\(\n {2}<>\n {4}<App \/>\n {4}<Sounds preset=\{preset\} \/>\n {2}<\/>,\n\);/,
  );
});

test("starts it in an app without React", async () => {
  const it = app(["vite", "vue"], {
    "index.html": PAGE.replace("main.tsx", "main.ts"),
    "vite.config.js": `import vue from '@vitejs/plugin-vue'\n\nexport default {\n  plugins: [\n    vue(),\n  ],\n}\n`,
    "src/main.ts": `import { createApp } from 'vue'\nimport App from './App.vue'\n\nconst start = createApp(App)\nstart.mount('#app')`,
  });
  await it.add("upright");
  assert.equal(
    it.read("src/main.ts"),
    `import { createApp } from 'vue'
import App from './App.vue'
import { start as startSounds } from 'tonette/vanilla'
import { preset } from './sound-preset'

const start = createApp(App)
start.mount('#app')

startSounds({ preset })
`,
  );
  assert.match(it.read("vite.config.js"), / {4}vue\(\),\n {4}tonette\(\),\n/);
  assert.match(it.read("src/sound-preset.ts"), /from 'tonette\/vanilla'/);
});

/** A Vue app with this in its App.vue. */
const vue = (template, { script = "", files = {} } = {}) =>
  app(["vite", "vue"], {
    "vite.config.ts": `import { tonette } from "tonette/vite";\n\nexport default { plugins: [tonette()] };\n`,
    "src/App.vue": `<script setup lang="ts">
import { Sounds } from "tonette/vue";
${script}</script>

<template>
  ${template}
</template>
`,
    ...files,
  });

test("Vue: goes on <Sounds /> in the template", async () => {
  const it = vue("<Sounds links />");
  const done = await it.add("upright");
  assert.ok(done.isOn && !done.left.length);
  assert.equal(done.from, "tonette/vue");
  assert.equal(
    it.read("src/App.vue"),
    `<script setup lang="ts">
import { Sounds } from "tonette/vue";
import { preset } from "./sound-preset";
</script>

<template>
  <Sounds :preset="preset" links />
</template>
`,
  );
  assert.match(
    it.read("src/sound-preset.ts"),
    /^import type \{ FilePreset \} from "tonette\/vue";/,
  );

  // Another one takes its place, and the template stays as it is.
  const was = it.read("src/App.vue");
  const other = await it.add("glass");
  assert.ok(other.isOn);
  assert.equal(other.before, "/sounds/upright");
  assert.equal(it.read("src/App.vue"), was);
  assert.match(it.read("src/sound-preset.ts"), /name: "Glass"/);
});

test("Vue: a preset over all of it goes, the rest stays", async () => {
  const beside = vue('<Sounds\n    hover\n    :changes="changes"\n  />', {
    script: `import { changes } from "./sound-changes";\n`,
    files: { "src/sound-changes.ts": CHANGES },
  });
  assert.equal((await beside.add("upright")).dropped, "Glass");
  assert.match(
    beside.read("src/App.vue"),
    /<Sounds\n {4}:preset="preset"\n {4}hover\n {4}:changes="changes"\n {2}\/>/,
  );
  assert.match(beside.read("src/sound-changes.ts"), /all: \{ pitch: 2 \}/);

  const inside = vue(
    `<Sounds :changes="{ all: { preset: 'Glass', pitch: 2 } }" />`,
  );
  assert.equal((await inside.add("upright")).dropped, "Glass");
  // The word is in there already, so it takes the other name to be safe.
  assert.match(
    inside.read("src/App.vue"),
    /<Sounds :preset="soundPreset" :changes="\{ all: \{ pitch: 2 \} \}" \/>/,
  );

  const plain = vue(`<Sounds :changes="{ tap: { pitch: 2 } }" />`);
  await plain.add("upright");
  assert.match(
    plain.read("src/App.vue"),
    /<Sounds :preset="preset" :changes="\{ tap: \{ pitch: 2 \} \}" \/>/,
  );
});

test("Vue: another name where that one is taken", async () => {
  const it = vue("<Sounds />\n  <p>{{ preset }}</p>", {
    script: `defineProps(["preset"]);\n`,
  });
  await it.add("upright");
  assert.match(it.read("src/App.vue"), /<Sounds :preset="soundPreset" \/>/);
  assert.match(
    it.read("src/App.vue"),
    /import \{ preset as soundPreset \} from "\.\/sound-preset";/,
  );
});

test("Vue: says what to write where it can't be sure", async () => {
  const cases = [
    // Two of them, or one of a list.
    vue('<Sounds v-if="a" />\n  <Sounds v-else />'),
    // Its props come from somewhere else.
    vue('<Sounds v-bind="all" />'),
    vue('<Sounds :preset="mine ? a : b" />'),
    vue(`<Sounds :preset="{ name: 'A', folder: '/a', takes: {} }" />`),
    // Both names mean something else.
    vue("<Sounds />\n  <p>{{ preset }} {{ soundPreset }}</p>"),
    // Without `setup`, what's imported isn't in the template.
    app(["vite", "vue"], {
      "src/App.vue": `<script>
import { Sounds } from "tonette/vue";
export default { components: { Sounds } };
</script>

<template><Sounds /></template>
`,
    }),
    // Pug.
    app(["vite", "vue"], {
      "src/App.vue": `<script setup>
import { Sounds } from "tonette/vue";
</script>

<template lang="pug">
Sounds
</template>
`,
    }),
  ];
  for (const it of cases) {
    const was = it.read("src/App.vue");
    const done = await it.add("upright");
    assert.ok(!done.isOn, was);
    assert.equal(it.read("src/App.vue"), was);
    assert.ok(it.has("public/sounds/upright/click.mp3"));
  }
});

test("Nuxt: says what goes in app.vue, and adds its module", async () => {
  const nuxt = (config, files = {}) =>
    app(["nuxt", "vite"], {
      "tsconfig.json": "{}",
      "nuxt.config.ts": config,
      "app/app.vue": "<template>\n  <NuxtPage />\n</template>\n",
      ...files,
    });
  const it = nuxt(
    `export default defineNuxtConfig({\n  modules: ["@nuxt/image"],\n  vite: { plugins: [] },\n});\n`,
  );
  const done = await it.add("upright");
  assert.ok(!done.isOn);
  assert.equal(done.from, "tonette/vue");
  // It had no public folder, and has one the next time.
  assert.equal(done.restart, true);
  assert.equal(done.left.length, 1);
  assert.match(done.left[0].what, /in app\/app\.vue, .*<template>:$/);
  assert.deepEqual(done.left[0].lines, [
    'import { Sounds } from "tonette/vue";',
    'import { preset } from "~/sound-preset";',
    "",
    '<Sounds :preset="preset" />',
  ]);
  assert.match(it.read("app/sound-preset.ts"), /from "tonette\/vue"/);
  assert.match(
    it.read("nuxt.config.ts"),
    /modules: \["@nuxt\/image", "tonette\/nuxt"\],\n {2}vite: \{ plugins: \[\] \}/,
  );
  // Once is enough, and with those lines in, the next one is on right away.
  const was = it.read("nuxt.config.ts");
  const [sounds, preset, , tag] = done.left[0].lines;
  writeFileSync(
    join(it.root, "app/app.vue"),
    `<script setup lang="ts">\n${sounds}\n${preset}\n</script>\n\n<template>\n  ${tag}\n  <NuxtPage />\n</template>\n`,
  );
  const next = await it.add("glass");
  assert.ok(next.isOn && !next.left.length && !next.restart);
  assert.match(it.read("app/sound-preset.ts"), /name: "Glass"/);
  assert.equal(it.read("nuxt.config.ts"), was);

  // Somewhere else, it can't be certain where that leads.
  const moved = nuxt(
    `export default defineNuxtConfig({ srcDir: "web/", modules: [] });\n`,
  );
  const [there] = (await moved.add("upright")).left;
  assert.match(there.what, /your app\.vue.* from there:$/);
  assert.match(there.lines[1], /"\.\/app\/sound-preset"/);
  // Before Nuxt 4 it was at the top.
  const old = nuxt("export default defineNuxtConfig({ modules: [] });\n", {
    "app.vue": "<template><NuxtPage /></template>\n",
    "app/app.vue": undefined,
    "app/router.options.ts": "export default {};\n",
  });
  const [here] = (await old.add("upright")).left;
  assert.match(here.what, /in app\.vue, /);
  assert.ok(old.has("sound-preset.ts") && !old.has("app/sound-preset.ts"));

  const none = nuxt("export default defineNuxtConfig({ ssr: true });\n");
  const [, config] = (await none.add("upright")).left;
  assert.match(config.what, /Nuxt config/);
  assert.deepEqual(config.lines, [
    'export default defineNuxtConfig({ modules: ["tonette/nuxt"] });',
  ]);

  // Where it starts already, that's all there is to it.
  const on = nuxt(`export default defineNuxtConfig({ modules: [] });\n`, {
    "app/app.vue": `<script setup>
import { Sounds } from "tonette/vue";
</script>

<template>
  <Sounds />
  <NuxtPage />
</template>
`,
  });
  const all = await on.add("upright");
  assert.ok(all.isOn && !all.left.length);
  assert.match(on.read("app/app.vue"), /<Sounds :preset="preset" \/>/);
  assert.match(on.read("nuxt.config.ts"), /modules: \["tonette\/nuxt"\]/);
});

test("says what's left where it hasn't been tried", async () => {
  const it = app(["@sveltejs/kit", "svelte", "vite"], {
    "src/app.html": "<body></body>",
    "tsconfig.json": "{}",
  });
  const done = await it.add("upright");
  assert.ok(it.has("static/sounds/upright/click.mp3"));
  assert.ok(!done.isOn && done.from === "tonette/vanilla");
  assert.match(done.left[0].what, /src\/hooks\.client\.ts/);
  assert.ok(done.left[0].lines.includes("start({ preset });"));
});

const WITH = LAYOUT.replace(
  `import "./globals.css";`,
  `import { play, Sounds } from "tonette";\nimport { changes } from "./sound-changes";`,
).replace("{children}<", "{children}<Sounds hover changes={changes} /><");
const CHANGES = `// Ours.
export const changes = {
  all: { preset: "Glass", pitch: 2 },
  tap: { preset: "Wood", decay: 90 },
};
`;

test("keeps what an app has, but for a preset over all of it", async () => {
  const it = next({ "app/layout.tsx": WITH, "app/sound-changes.ts": CHANGES });
  const done = await it.add("upright");
  assert.match(
    it.read("app/layout.tsx"),
    /<Sounds preset=\{preset\} hover changes=\{changes\} \/>/,
  );
  assert.equal(
    it.read("app/sound-changes.ts"),
    CHANGES.replace(`{ preset: "Glass", pitch: 2 }`, "{ pitch: 2 }"),
  );
  assert.equal(done.dropped, "Glass");
});

test("puts another preset in the same place", async () => {
  const it = next();
  await it.add("upright", { things: ["light-on"] });
  // It's served from somewhere else, and that stays.
  const moved = it
    .read("app/sound-preset.ts")
    .replace("/sounds/upright", "/shop/sounds/upright");
  writeFileSync(join(it.root, "app/sound-preset.ts"), moved);
  const layout = it.read("app/layout.tsx");
  const done = await it.add("glass", { only: ["click", "paid"] });
  assert.equal(it.read("app/layout.tsx"), layout);
  assert.equal(
    it.read("app/sound-preset.ts"),
    moved
      .replace("Upright", "Glass")
      .replace("/upright", "/glass")
      .replace("click: 3", "click: 1")
      .replace("    success: 1,\n", ""),
  );
  assert.equal(done.before, "/shop/sounds/upright");
  assert.ok(it.has("public/sounds/upright/click.mp3"));
  assert.ok(it.has("public/sounds/glass/light-on-2.mp3"));
  assert.ok(!it.has("public/sounds/glass/success.mp3"));
  assert.equal(it.read("next.config.ts").match(/withTonette\(/g).length, 1);
});

test("keeps a sound of the app's own beside the preset's", async () => {
  const it = next();
  await it.add("upright");
  const file = join(it.root, "app/sound-preset.ts");
  writeFileSync(
    file,
    it
      .read("app/sound-preset.ts")
      .replace("  },\n", "    ours: 1, // our own\n  },\n"),
  );
  await it.add("upright");
  assert.match(it.read("app/sound-preset.ts"), /ours: 1, \/\/ our own/);
});

test("has more of the same preset beside what's there", async () => {
  const it = next();
  await it.add("upright", { only: ["click"] });
  const one = it.read("app/sound-preset.ts");
  await it.add("upright", { only: ["paid"], things: ["light-on"] });
  assert.equal(
    it.read("app/sound-preset.ts"),
    one.replace(
      "pressed\n",
      `pressed
    paid: 1, // a payment went through
    "light-on": 2, // a light goes on
`,
    ),
  );
  assert.ok(it.has("public/sounds/upright/click-3.mp3"));
  // What's behind a sound goes with it.
  await it.add("glass", { only: ["click"] });
  assert.doesNotMatch(it.read("app/sound-preset.ts"), /paid|payment/);
});

test("leaves two starts alone, and says so", async () => {
  const two = `import { Sounds } from "tonette";\nexport const a = <Sounds />;\n`;
  const it = next({ "app/a.tsx": two, "app/b.tsx": two });
  const done = await it.add("upright");
  assert.equal(it.read("app/a.tsx"), two);
  assert.equal(it.read("app/layout.tsx"), LAYOUT);
  assert.ok(!done.isOn);
});

test("changes nothing about a preset or a sound that isn't there", async () => {
  const it = next({}, { has: "" });
  await assert.rejects(it.add("uprigth"), /Did you mean upright\?/);
  await assert.rejects(it.add("../secrets"), /no preset called/);
  await assert.rejects(it.add("things"), /no preset called/);
  await assert.rejects(
    it.add("upright", { only: ["clik"] }),
    /Upright has no clik\. Did you mean click\?/,
  );
  await assert.rejects(
    it.add("upright", { things: ["dragon"] }),
    /The real things has no dragon|no dragon/,
  );
  await assert.rejects(it.add("odd"), /isn't what it should be/);
  await assert.rejects(it.add("broken"), /success\.mp3 isn't a sound/);
  it.untouched();
});

test("says where it should be run", async () => {
  await assert.rejects(add(tmpdir(), { preset: "upright" }), /package\.json/);
  const all = app(["turbo"], { "pnpm-workspace.yaml": "" });
  await assert.rejects(all.add("upright"), /several projects/);
  const phone = app(["react-native", "react"], {});
  await assert.rejects(phone.add("upright"), /React Native/);
});

test("installs the package first", { skip: isWindows }, async () => {
  const it = next({}, { has: "" });
  const done = await it.add("upright");
  assert.equal(it.read("npm-was-asked"), `install tonette@${packageVersion}\n`);
  assert.equal(done.installed, `tonette ${packageVersion}`);
  assert.ok(done.isOn);

  const old = next({}, { has: "0.1.5" });
  await old.add("upright");
  assert.ok(old.has("npm-was-asked"));
  const later = next({}, { has: "9.0.0" });
  await later.add("upright");
  assert.ok(!later.has("npm-was-asked"));

  const fails = next({ "npm-fails": "" }, { has: "" });
  await assert.rejects(fails.add("upright"), /No network/);
  assert.equal(fails.read("app/layout.tsx"), LAYOUT);
  assert.ok(!fails.has("public") && !fails.has("app/sound-preset.ts"));
});

test("only adds the helper to a config that's clear", async () => {
  const old = `module.exports = {};\n`;
  const it = next({ "next.config.ts": old });
  const done = await it.add("upright");
  assert.equal(it.read("next.config.ts"), old);
  assert.ok(done.isOn);
  assert.match(done.left[0].lines.at(-1), /withTonette\(nextConfig\)/);

  const more = next({
    "next.config.ts": `import type { NextConfig } from "next";

export default withMDX({ a: 1 } satisfies NextConfig);
`,
  });
  await more.add("upright");
  assert.match(
    more.read("next.config.ts"),
    /export default withTonette\(withMDX\(\{ a: 1 \} satisfies NextConfig\)\);/,
  );
});

test("says what goes in the config where that isn't clear", async () => {
  const config = "export default make({});\n";
  for (const [uses, file, name, line] of [
    [["next"], "next.config.ts", "Next.js", "withTonette(nextConfig)"],
    [["vite", "react"], "vite.config.ts", "Vite", "plugins: [tonette()]"],
    [["@sveltejs/kit", "vite"], "vite.config.ts", "Vite", "[tonette()]"],
  ]) {
    const it = app(uses, {
      [file]: file.startsWith("next") ? "module.exports = {};\n" : config,
    });
    const { left, restart } = await it.add("upright");
    assert.equal(restart, false);
    const { what, lines } = left.at(-1);
    assert.equal(
      what,
      `For Save and Update in the panel, put this in your ${name} config:`,
    );
    assert.ok(lines.at(-1).includes(line), lines.at(-1));
  }
  // Without one of those there's nothing to put it in.
  const { left } = await app(["react-scripts", "react"], {}).add("upright");
  assert.equal(left.length, 1);
});

test("knows a later version, and a name that's nearly right", () => {
  assert.ok(isAsNew("0.1.6", "0.1.6"));
  assert.ok(isAsNew("0.2.0", "0.1.9"));
  assert.ok(isAsNew("1.0.0-beta.1", "0.1.6"));
  assert.ok(!isAsNew("0.1.5", "0.1.6"));
  assert.ok(!isAsNew("0.1.10", "0.2.0"));
  assert.equal(closest("tpyewriter", ["typewriter", "marimba"]), "typewriter");
  assert.equal(closest("zzz", ["typewriter", "marimba"]), undefined);
});

// ---- Save, once one was picked in the panel ----

const HOME = `${process.env.TONETTE_LIBRARY}/library`;
const PLAIN = `import { Sounds } from "tonette";

export default function Layout({ children }) {
  return (
    <body>
      {children}
      <Sounds />
    </body>
  );
}
`;
/** What the panel asks for. */
const wanted = (preset, next = {}, given = {}) => ({
  given,
  next,
  marks: [],
  preset,
});

test("Save puts a picked preset in, with what was changed about it", async () => {
  const it = next({ "app/layout.tsx": PLAIN });
  const answer = await save(
    it.root,
    wanted("upright", {
      all: { pitch: 2 },
      drawer: { real: `${HOME}/upright/paid` },
    }),
  );
  assert.equal(answer.changes, true);
  assert.equal(answer.wrote, true);
  assert.deepEqual(answer.preset, {
    name: "Upright",
    folder: "/sounds/upright",
    takes: { click: 3, success: 1, paid: 1 },
  });
  assert.deepEqual(answer.files.sort(), [
    "app/layout.tsx",
    "app/sound-changes.ts",
    "app/sound-preset.ts",
  ]);
  assert.ok(it.has("public/sounds/upright/click-3.mp3"));
  assert.match(it.read("app/layout.tsx"), /preset=\{preset\}/);
  assert.match(it.read("app/layout.tsx"), /changes=\{changes\}/);
  const changes = it.read("app/sound-changes.ts");
  assert.match(changes, /pitch: 2/);
  assert.match(changes, /real: "\/sounds\/upright\/paid"/);
  // It has the helper already, or nobody could have asked.
  assert.equal(it.read("next.config.ts"), CONFIG);
});

test("it takes the place of the one before, and of the panel's own", async () => {
  const it = next({ "app/layout.tsx": WITH, "app/sound-changes.ts": CHANGES });
  const tap = { preset: "Wood", decay: 90 };
  const given = { all: { preset: "Glass", pitch: 2 }, tap };
  const answer = await save(
    it.root,
    wanted("upright", { all: { pitch: 2 }, tap }, given),
  );
  assert.equal(answer.changes, true, answer.why);
  assert.doesNotMatch(it.read("app/sound-changes.ts"), /Glass/);
  const again = await save(
    it.root,
    wanted("glass", { all: { pitch: 3 }, tap }, { all: { pitch: 2 }, tap }),
  );
  assert.equal(again.changes, true, again.why);
  assert.match(it.read("app/sound-preset.ts"), /name: "Glass"/);
  assert.match(it.read("app/sound-changes.ts"), /pitch: 3/);
  assert.ok(it.has("public/sounds/upright/click.mp3"));
});

test("Vue: Save puts a preset in the template, with what was changed", async () => {
  const it = vue("<Sounds />");
  const answer = await save(
    it.root,
    wanted("upright", { all: { pitch: 2 }, tap: { decay: 90 } }),
  );
  assert.equal(answer.changes, true, answer.why);
  assert.deepEqual(answer.files.sort(), [
    "src/App.vue",
    "src/sound-changes.ts",
    "src/sound-preset.ts",
  ]);
  const text = it.read("src/App.vue");
  assert.match(text, /import \{ preset \} from "\.\/sound-preset";/);
  assert.match(text, /import \{ changes \} from "\.\/sound-changes";/);
  assert.match(
    text,
    /<Sounds (?=[^>]*:preset="preset")(?=[^>]*:changes="changes")[^>]*\/>/,
  );
  assert.match(it.read("src/sound-changes.ts"), /pitch: 2/);

  // The next one goes in the same place.
  const again = await save(
    it.root,
    wanted(
      "glass",
      { all: { pitch: 3 }, tap: { decay: 90 } },
      { all: { pitch: 2 }, tap: { decay: 90 } },
    ),
  );
  assert.equal(again.changes, true, again.why);
  assert.equal(it.read("src/App.vue"), text);
  assert.match(it.read("src/sound-preset.ts"), /name: "Glass"/);

  // Nothing at all where it can't be sure.
  const two = vue('<Sounds v-if="a" />\n  <Sounds v-else />');
  assert.equal((await save(two.root, wanted("upright"))).why, "unclear");
  two.untouched();
});

test("Nuxt: Save finds what its aliases stand for", async () => {
  const it = app(["nuxt"], {
    "app/app.vue": `<script setup lang="ts">
import { Sounds } from "tonette/vue";
import { preset } from "~/sounds/preset";
</script>

<template>
  <Sounds :preset="preset" />
</template>
`,
    "app/sounds/preset.ts": `import type { FilePreset } from "tonette/vue";

export const preset: FilePreset = {
  name: "Glass",
  folder: "/sounds/glass",
  takes: { click: 1 },
};
`,
  });
  const aliases = { "~": join(it.root, "app") };
  const answer = await save(it.root, wanted("upright"), aliases);
  assert.equal(answer.changes, true, answer.why);
  assert.deepEqual(answer.files, ["app/sounds/preset.ts"]);
  assert.match(it.read("app/sounds/preset.ts"), /name: "Upright"/);
});

test("it writes nothing when the library or the code can't be read", async () => {
  const away = next({ "app/layout.tsx": PLAIN });
  for (const id of ["broken", "nowhere"]) {
    const { why, wrote, changes } = await save(away.root, wanted(id));
    assert.deepEqual([why, wrote, changes], ["away", false, false], id);
    away.untouched();
  }
  // Two that start it: nobody knows which.
  const two = next({ "app/layout.tsx": PLAIN, "app/shop/layout.tsx": PLAIN });
  assert.equal((await save(two.root, wanted("upright"))).why, "unclear");
  two.untouched();
  const broken = next({ "app/layout.tsx": PLAIN.replace("</body>", "") });
  assert.equal((await save(broken.root, wanted("upright"))).wrote, false);
  broken.untouched();
});

test(
  "a file it can't write to leaves no sounds behind",
  { skip: isWindows },
  async () => {
    const it = next({ "app/layout.tsx": PLAIN });
    chmodSync(join(it.root, "app/layout.tsx"), 0o444);
    chmodSync(join(it.root, "app"), 0o555);
    const { why, wrote } = await save(it.root, wanted("upright"));
    chmodSync(join(it.root, "app"), 0o755);
    assert.deepEqual([why, wrote], ["locked", false]);
    it.untouched();
  },
);
