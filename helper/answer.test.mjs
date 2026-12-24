// `pnpm test`: who the helper does something for.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = realpathSync(mkdtempSync(join(tmpdir(), "tonette-answer-")));
await build({
  absWorkingDir: repo,
  entryPoints: ["helper/answer.ts", "helper/key.ts"],
  outdir: work,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  format: "esm",
  platform: "node",
  external: ["./save.js*"],
  logLevel: "error",
});
const { answering } = await import(join(work, "answer.mjs"));
const { keyFor } = await import(join(work, "key.mjs"));

const root = join(work, "app");
mkdirSync(join(root, "node_modules"), { recursive: true });
const key = keyFor(root);
const server = createServer(answering(root, key, () => {}));
server.listen(0, "127.0.0.1");
await once(server, "listening");
after(() => {
  server.close();
  rmSync(work, { recursive: true, force: true });
});

const ask = (path, options = {}) =>
  fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
/** What only this app's page may do. Without a version, that's a 400. */
const press = (path, headers = {}) =>
  ask(path, {
    method: "POST",
    headers: {
      origin: "http://localhost:3000",
      "content-type": "application/json",
      ...headers,
    },
    body: "{}",
  }).then(({ status }) => status);

test("a project keeps its key, and has one of its own", () => {
  assert.match(key, /^[\w-]{36}$/);
  assert.equal(keyFor(root), key);
  const other = join(work, "other");
  mkdirSync(join(other, "node_modules"), { recursive: true });
  assert.notEqual(keyFor(other), key);
});

test("a project without node_modules doesn't get one", () => {
  const bare = join(work, "bare");
  mkdirSync(bare);
  assert.equal(keyFor(bare), keyFor(bare));
  const hash = createHash("sha256").update(bare).digest("hex").slice(0, 16);
  rmSync(join(tmpdir(), `tonette-${hash}`), { recursive: true });
  assert.equal(existsSync(join(bare, "node_modules")), false);
});

test("only does something for who has the key", async () => {
  assert.equal(await press(`/?key=${key}`), 400);
  assert.equal(await press("/"), 403);
  assert.equal(await press("/?key="), 403);
  assert.equal(await press(`/?key=${key.slice(1)}`), 403);
  for (const odd of ["//", "//?key=", "/?", "/??key", "/%", "/?key=%"])
    assert.equal(await press(odd), 403, odd);
  assert.equal(await press(`/?key=${key}`, { origin: "https://a.com" }), 403);
  assert.equal(
    await press(`/?key=${key}`, { "content-type": "text/plain" }),
    403,
  );
});

test("says that it's there without the key, for a page from before", async () => {
  const answer = await ask("/", {
    headers: { origin: "http://localhost:3000" },
  });
  assert.equal(answer.status, 200);
  const said = await answer.text();
  assert.equal(JSON.parse(said).saves, true);
  assert.equal(said.includes(key), false);
  const away = await ask("/", { headers: { origin: "https://a.com" } });
  assert.equal(away.status, 403);
});
