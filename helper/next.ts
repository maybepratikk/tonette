import { existsSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { serve } from "./server";

interface Config {
  env?: Record<string, string | undefined>;
}

/** Starts it, and gives its address, if this is where the config is. */
function start() {
  const root = process.cwd();
  const file = ["ts", "mts", "js", "mjs"]
    .map((ending) => join(root, `next.config.${ending}`))
    .find((file) => existsSync(file));
  if (!file) return;
  // Next.js starts again when its config changes, or seems to have.
  return serve(root, () => {
    const now = new Date();
    utimesSync(file, now, now);
  }).address;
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
