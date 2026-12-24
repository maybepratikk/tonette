import { createHash } from "node:crypto";
import { existsSync, utimesSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { keyFor } from "./key";
import { answering } from "./lazy";

interface Config {
  env?: Record<string, string | undefined>;
}

/** Below what systems hand out by themselves, and the same for a project each
 * time, as Next.js starts over with its cache when a value changes. */
const portFor = (root: string) =>
  21000 + (createHash("sha256").update(root).digest().readUInt32BE() % 9000);

/** Starts it, and gives its address, if this is where the config is. */
function start() {
  const root = process.cwd();
  const file = ["ts", "mts", "js", "mjs"]
    .map((ending) => join(root, `next.config.${ending}`))
    .find((file) => existsSync(file));
  if (!file) return;
  const port = portFor(root);
  const key = keyFor(root);
  // Next.js starts again when its config changes, or seems to have.
  const answer = answering(root, key, () => {
    const now = new Date();
    utimesSync(file, now, now);
  });
  createServer((request, response) => void answer(request, response))
    // Another of its processes has it already.
    .on("error", () => {})
    .listen(port, "127.0.0.1")
    // It never keeps one of them going.
    .unref();
  return `http://127.0.0.1:${port}/?key=${key}`;
}

let address: string | undefined;

const add = <T extends object>(config: T): T => ({
  ...config,
  // Where the panel finds it (toolbar/helper.ts).
  env: { ...(config as Config).env, TONETTE_HELPER: address },
});

/** Goes around the Next.js config. It does nothing outside development. */
export function withTonette<T>(config: T): T {
  if (process.env.NODE_ENV !== "development") return config;
  address ??= start();
  if (!address) return config;
  if (typeof config === "function")
    return (async (...given: unknown[]) => add(await config(...given))) as T;
  return add(config as object) as T;
}
