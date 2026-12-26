// `pnpm examples`: builds the package, packs it, and installs that file in the
// two test apps, as someone who gets it from npm would have it. Never a link to
// the source: what's missing from the package has to be missing here too.
import { execFile } from "node:child_process";
import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const dist = join(root, "dist");
/** Always this name, so the apps' package.json stays the same. */
const file = join(here, "tonette.tgz");

const windows = process.platform === "win32";
async function run(cwd, name, ...args) {
  try {
    // Windows only finds these through its shell.
    return await promisify(execFile)(name, args, { cwd, shell: windows });
  } catch (error) {
    console.error(`${error.stdout}${error.stderr}`);
    throw new Error(`${name} ${args.join(" ")} failed in ${cwd}`);
  }
}

await run(root, "node", "package/build.mjs");
await run(dist, "npm", "pack");
const packed = readdirSync(dist).find((name) => name.endsWith(".tgz"));
renameSync(join(dist, packed), file);

const apps = ["vue", "nuxt"].map((name) => join(here, name));
await Promise.all(
  apps.map(async (app) => {
    // Vite prepares packages once, and goes by the lockfile.
    rmSync(join(app, "node_modules/.vite"), { recursive: true, force: true });
    rmSync(join(app, "node_modules/.cache/vite"), {
      recursive: true,
      force: true,
    });
    // It's a new file under the same name, so it has to be looked at again.
    await run(app, "pnpm", "add", "tonette@file:../tonette.tgz");
    if (!existsSync(join(app, "node_modules/tonette/package.json")))
      throw new Error(`It isn't in ${app}.`);
  }),
);
console.log("The test apps have what's in dist now.");
