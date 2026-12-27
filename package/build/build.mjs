// `pnpm build:package`: makes the npm package in `dist`, from the same engine,
// sounds, sliders and undo as the site. `index.js` is for React, `vue.js` for
// Vue, `vanilla.js` works without either, and `panel.js` is only ever loaded in
// development.
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import ts from "typescript";
import { entries, peers } from "./entries.mjs";
import { check, saying } from "../pins/pinned.mjs";
import { checkMade, checkTypes, typesFrom } from "./types.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = join(root, "dist");
const read = (file) => readFileSync(join(root, file), "utf8");

// It takes longest, so it goes on beside the rest. If it finds something, that
// ends the build, and nothing is written before it's done.
const checked = checkTypes(root);

// Tailwind's compiler comes with the plugin the site uses.
const require = createRequire(import.meta.url);
const tailwind = createRequire(require.resolve("@tailwindcss/postcss"));
const { compile, optimize } = await import(
  tailwind.resolve("@tailwindcss/node")
);
const { Scanner } = await import(tailwind.resolve("@tailwindcss/oxide"));

const postcss = tailwind("postcss");

const { packageName, packageVersion, homeUrl } = await (async () => {
  const js = ts.transpileModule(read("src/lib/site/site.ts"), {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  }).outputText;
  return import(`data:text/javascript,${encodeURIComponent(js)}`);
})();

// The same few words in an app's code have to give the same sounds for good, or
// an update would change them.
const { ids, differences, added } = await check(root);
if (differences.length) throw new Error(saying(differences));

// What people read about it has to be about this version.
for (const id of ids)
  if (!read("package/README.md").includes(`\`${id}\``))
    throw new Error(`package/README.md doesn't mention the sound "${id}".`);
if (!read("CHANGELOG.md").includes(`## ${packageVersion}`))
  throw new Error(`CHANGELOG.md has nothing about ${packageVersion}.`);

// What an editor says about each entry has to be held against its code.
for (const { name } of entries)
  if (!read("package/types/check.ts").includes(`import("./${name}")`))
    throw new Error(`package/types/check.ts doesn't check "${name}".`);

/** What an app can import, for one of the two. */
const entriesOf = (where) => entries.filter(({ runs }) => runs === where);

/**
 * An app with React lends the panel its own, and any other gets one that comes
 * along, so what the panel imports from it is read from there (package/panel/react.ts).
 */
const REACT = {
  react: "react",
  "react/jsx-runtime": "jsx",
  "react-dom": "dom",
  "react-dom/client": "client",
};
const lentReact = {
  name: "lent-react",
  setup(build) {
    const filter = /^react(-dom)?(\/(jsx-runtime|client))?$/;
    build.onResolve({ filter }, ({ path, importer }) => {
      if (
        /[\\/](package[\\/]panel[\\/]own-react\.ts$|node_modules[\\/])/.test(
          importer,
        )
      )
        return undefined;
      return /[\\/]package[\\/](react[\\/]index\.tsx|panel[\\/]app-react\.ts)$/.test(
        importer,
      )
        ? { path, external: true }
        : { path, namespace: "lent" };
    });
    build.onLoad({ filter: /.*/, namespace: "lent" }, ({ path }) => ({
      resolveDir: root,
      contents: `import { held } from "./package/panel/react.ts";\n${Object.keys(
        require(path),
      )
        .filter((name) => !name.startsWith("__"))
        .map((name) => `export const ${name} = held.${REACT[path]}.${name};`)
        .join("\n")}`,
    }));
    // The one that comes along is the short one, whatever the app is built for.
    build.onLoad(
      { filter: /node_modules[\\/](react|react-dom|scheduler)[\\/].*\.js$/ },
      ({ path }) => ({
        contents: readFileSync(path, "utf8").replaceAll(
          "process.env.NODE_ENV",
          '"production"',
        ),
      }),
    );
  },
};

const result = await build({
  absWorkingDir: root,
  entryPoints: [
    ...entriesOf("browser").map(({ code }) => code),
    "package/panel/own-react.ts",
    "toolbar/panel.tsx",
  ],
  outdir: out,
  entryNames: "[name]",
  bundle: true,
  splitting: true,
  write: false,
  metafile: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  chunkNames: "shared-[hash]",
  plugins: [lentReact],
  // The app's own. React goes by the plugin.
  external: Object.keys(peers).filter((name) => !(name in REACT)),
  // Left for the app's own build to fill in. That's what drops the panel.
  define: { "process.env.NODE_ENV": "process.env.NODE_ENV" },
  alias: { "@/components/icons": "./toolbar/icons.tsx" },
  legalComments: "none",
});

// Lint keeps these out of runtime/, toolbar/ and package/, but not out of what they use
// from src/.
for (const file of Object.keys(result.metafile.inputs))
  if (/^src\/lib\/site\/track\.ts$|node_modules\/three\//.test(file))
    throw new Error(`${file} is only for the site, and got into the package.`);

// The panel and its words are only for development, so what an app loads in
// production can't have any of them. Its own chunks do, and it's asked for by name.
const { outputs } = result.metafile;
const loaded = entriesOf("browser").map(({ name }) => `dist/${name}.js`);
for (const path of loaded) {
  const { imports, inputs } = outputs[path];
  for (const file of Object.keys(inputs))
    if (/^toolbar\/|^src\/lib\/sound\/about\.ts$/.test(file))
      throw new Error(`${file} is for the panel, and got into ${path}.`);
  for (const next of imports)
    if (
      !next.external &&
      !loaded.includes(next.path) &&
      !/\/(panel|own-react)\.js$/.test(next.path)
    )
      loaded.push(next.path);
}

/** Only the classes used by what went into the panel. */
async function styles() {
  const files = Object.keys(result.metafile.inputs).filter((file) =>
    /^(src|package|runtime|toolbar)\/.*\.tsx?$/.test(file),
  );
  const scanner = new Scanner({});
  const classes = scanner.scanFiles(
    files.map((file) => ({
      content: read(file),
      extension: file.split(".").pop(),
    })),
  );
  const compiler = await compile(read("src/app/globals.css"), {
    base: join(root, "src/app"),
    onDependency() {},
  });
  const modules = result.outputFiles.find(({ path }) => path.endsWith(".css"));
  let css = compiler.build(classes);
  // @property does nothing in a shadow root. Tailwind has a fallback for
  // browsers without it, which is what's needed here.
  css = css
    .replace(/@supports \(\(-webkit-hyphens[^{]*\{/, "@media all {")
    .replace(/@property [^{]+\{[^}]*\}/g, "");
  css = `${css}\n${modules.text}\n:host { --font-allo: ui-sans-serif; --font-geist-mono: ui-monospace; }`;
  const sheet = postcss.parse(optimize(css).code);
  sheet.walkRules((rule) => {
    rule.selector = rule.selector.replaceAll(":root", ":host");
  });
  // A rem is as big as the app says, and this has a size of its own.
  sheet.walkDecls((declaration) => {
    declaration.value = declaration.value.replace(
      /(\d*\.?\d+)rem\b/g,
      (_, size) => `${Number(size) * 16}px`,
    );
  });
  return optimize(sheet.toString(), { minify: true }).code;
}

/** The licences of what's built into the panel, which ask to come along. */
function notices() {
  const names = new Map([
    ["tailwindcss", join(root, "node_modules/tailwindcss")],
  ]);
  const files = [result, saver].flatMap(({ metafile }) =>
    Object.keys(metafile.inputs),
  );
  for (const file of files) {
    const [folder, name] =
      file.match(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/) ?? [];
    if (name) names.set(name, join(root, folder));
  }
  const texts = [...names].sort().map(([name, folder]) => {
    const file = ["LICENSE", "LICENSE.md", "license"].find((file) =>
      statSync(join(folder, file), { throwIfNoEntry: false }),
    );
    if (!file) throw new Error(`${name} has no licence to bring along.`);
    return `${name}\n\n${readFileSync(join(folder, file), "utf8").trim()}\n`;
  });
  return `The panel and the helper, which only run in development, have parts of these in them.\n\n${texts.join(`\n${"-".repeat(72)}\n\n`)}`;
}

// What runs in the app's dev server, so none of it is in the browser.
// Each asks for the next one only once it's needed.
const [types, helper, saver] = await Promise.all([
  typesFrom(root, ids),
  ...[
    {
      ...Object.fromEntries(
        entriesOf("server").map(({ name, code }) => [name, code]),
      ),
      helper: "helper/answer.ts",
    },
    { save: "helper/bring.ts", cli: "helper/cli.ts" },
  ].map((entryPoints) =>
    build({
      absWorkingDir: root,
      entryPoints,
      outdir: out,
      bundle: true,
      write: false,
      metafile: true,
      // They have all of a parser in them, which is there once.
      minify: "save" in entryPoints,
      splitting: "save" in entryPoints,
      chunkNames: "parser-[hash]",
      format: "esm",
      platform: "node",
      target: "node20",
      legalComments: "none",
    }),
  ),
]);

checkMade(out, types);
const css = await styles();
await checked;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const clients = entries
  .filter(({ client }) => client)
  .map(({ name }) => `${name}.js`);
for (const { path, text } of result.outputFiles) {
  if (path.endsWith(".css")) continue;
  // What's bundled loses the marks that say it runs in the browser.
  let code = text
    .replace(/^\s*"use client";\n/gm, "")
    .replace(/\bPANEL_CSS\b/, () => JSON.stringify(css));
  // Nobody reads React in there.
  if (path.endsWith("own-react.js"))
    ({ code } = await transform(code, { minify: true, target: "es2022" }));
  writeFileSync(
    path,
    clients.includes(basename(path)) ? `"use client";\n${code}` : code,
  );
}
for (const { path, text } of [...helper.outputFiles, ...saver.outputFiles])
  writeFileSync(path, text);
for (const [name, text] of types) writeFileSync(join(out, name), text);
writeFileSync(join(out, "THIRD-PARTY-LICENSES.txt"), notices());
copyFileSync(join(root, "package/README.md"), join(out, "README.md"));
for (const file of ["LICENSE", "CHANGELOG.md"])
  copyFileSync(join(root, file), join(out, file));

const github = "https://github.com/maybepratikk/tonette";
writeFileSync(
  join(out, "package.json"),
  `${JSON.stringify(
    {
      name: packageName,
      version: packageVersion,
      description: `Interface sounds for the web, made by code. ${ids.length} sounds, no audio files, and a panel on localhost to tune them in your own app.`,
      keywords: [
        "sound",
        "sounds",
        "ui",
        "ui-sounds",
        "sound-effects",
        "audio",
        "web-audio",
        "web-audio-api",
        "synthesizer",
        "react",
        "nextjs",
        "vue",
        "nuxt",
        "typescript",
        "micro-interactions",
        "design-engineering",
        "zero-dependencies",
      ],
      license: "MIT",
      author: "Pratik (https://github.com/maybepratikk)",
      homepage: homeUrl,
      repository: { type: "git", url: `git+${github}.git` },
      bugs: `${github}/issues`,
      type: "module",
      bin: { tonette: "cli.js" },
      sideEffects: false,
      main: "./index.js",
      types: "./index.d.ts",
      exports: {
        ...Object.fromEntries(
          entries.map(({ at, name }) => [
            at,
            { types: `./${name}.d.ts`, default: `./${name}.js` },
          ]),
        ),
        "./package.json": "./package.json",
      },
      files: ["*.js", "*.d.ts", "CHANGELOG.md", "THIRD-PARTY-LICENSES.txt"],
      peerDependencies: peers,
      // Each app has one of them, and `tonette/vanilla` has no use for any.
      peerDependenciesMeta: Object.fromEntries(
        Object.keys(peers).map((name) => [name, { optional: true }]),
      ),
    },
    null,
    2,
  )}\n`,
);

console.log(`${packageName} ${packageVersion} is ready in:\n${out}`);
if (added.length)
  console.log(
    `Not pinned yet: ${added.join(", ")}. When you publish it, run \`node package/pins/pin.mjs\` first.`,
  );
