// Makes the code that comes with the files: `node library/code/build.mjs`. It's
// the package's own listener, which knows a switch from a menu, with files to
// play in place of the package's sounds. What comes out is one file to read and
// change, in src/lib/library/library-code.json, as the site and the zips both need it.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { format } from "prettier";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");

/** Files in place of the package's own sounds, wherever those are asked for. */
const withFiles = {
  name: "with-files",
  setup({ onLoad, onResolve }) {
    onResolve({ filter: /(^@\/lib\/sound|^\.|runtime)\/sounds$/ }, () => ({
      path: resolve(here, "sounds.ts"),
    }));
    // Only its care for browsers is needed, and none of what makes sounds.
    onLoad({ filter: /src\/lib\/sound\/engine\.ts$/ }, ({ path }) => ({
      loader: "ts",
      contents: readFileSync(path, "utf8").replaceAll(
        /^(const \w+ = )(\w+\()/gm,
        "$1/* @__PURE__ */ $2",
      ),
    }));
  },
};

export async function codeNow() {
  const { outputFiles } = await build({
    absWorkingDir: root,
    entryPoints: ["library/code/tonette.ts"],
    bundle: true,
    write: false,
    format: "esm",
    target: "es2022",
    plugins: [withFiles],
    legalComments: "none",
  });
  const code = outputFiles[0].text
    // Which file each part is from means nothing outside this one.
    .replace(/^\/\/ .*\.ts\n/gm, "")
    .replace(/^var /gm, "let ")
    .replaceAll("/* @__PURE__ */ ", "");
  return {
    js: await format(code, { parser: "babel" }),
    types: readFileSync(resolve(here, "tonette.d.ts.txt"), "utf8"),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const made = await codeNow();
  writeFileSync(
    resolve(root, "src/lib/library/library-code.json"),
    `${JSON.stringify(made)}\n`,
  );
  console.log(`${made.js.length} characters of code`);
}
