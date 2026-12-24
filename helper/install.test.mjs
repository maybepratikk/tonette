// `pnpm test`: when an update counts as installed.
import assert from "node:assert/strict";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = mkdtempSync(join(tmpdir(), "tonette-install-"));
after(() => rmSync(work, { recursive: true, force: true }));
await build({
  absWorkingDir: repo,
  entryPoints: ["helper/install.ts"],
  outfile: join(work, "install.mjs"),
  bundle: true,
  format: "esm",
  platform: "node",
  logLevel: "error",
});
const { install } = await import(join(work, "install.mjs"));

// Stands in for pnpm: it installs a version, says something and stops.
const app = join(work, "app");
const its = join(app, "node_modules/tonette");
mkdirSync(its, { recursive: true });
writeFileSync(join(app, "pnpm-lock.yaml"), "");
writeFileSync(join(work, "pnpm"), `#!/bin/sh\n. "${work}/does"\n`);
chmodSync(join(work, "pnpm"), 0o755);
process.env.PATH = `${work}${delimiter}${process.env.PATH}`;

const update = (gets, says, code) => {
  writeFileSync(join(its, "package.json"), `{"version":"1.0.0"}`);
  writeFileSync(
    join(work, "does"),
    `echo '{"version":"${gets}"}' > "${its}/package.json"\necho "${says}"\nexit ${code}\n`,
  );
  return install(app, "1.0.1");
};

test(
  "counts when it's in",
  { skip: process.platform === "win32" },
  async () => {
    const left = "ERR_PNPM_IGNORED_BUILDS Ignored build scripts: sharp";
    assert.equal(await update("1.0.1", "Done", 0), undefined);
    // pnpm leaves out build scripts, and says that it failed.
    assert.equal(await update("1.0.1", left, 1), undefined);
    assert.equal(await update("1.0.0", left, 1), left);
    assert.equal(await update("1.0.1", "No space left", 1), "No space left");
    assert.equal(await update("1.0.0", "Done", 0), "Done");
  },
);
