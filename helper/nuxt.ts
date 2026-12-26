import { resolve } from "node:path";
import { addLines, type Config } from "./lines";
import { serve } from "./server";

/** What's used of Nuxt here. */
interface Nuxt {
  options: {
    dev: boolean;
    test?: boolean;
    rootDir: string;
    alias: Record<string, string>;
    vite: { define?: Record<string, unknown>; plugins?: unknown[] };
  };
  hook: (name: "close", does: () => Promise<void>) => void;
  callHook: (name: "restart", options: { hard: boolean }) => Promise<unknown>;
}

/** The ones that lead to the app's own code. Nuxt has others, for its own. */
const OWN = ["~", "@", "~~", "@@"];

/** For `modules` in the Nuxt config. It does nothing outside development. */
export default function tonette(_options: unknown, nuxt: Nuxt) {
  const { dev, test, rootDir, alias } = nuxt.options;
  if (!dev || test) return;
  const root = resolve(rootDir);
  // Its tsconfig.json leads to others that have these, so it's asked itself.
  const aliases = Object.fromEntries(
    OWN.filter((name) => alias[name]).map((name) => [name, alias[name]]),
  );
  // Nuxt can answer before Vite does, so this has an address of its own. A
  // process of its own as well, as this one keeps the code it has read.
  const { address, close } = serve(
    root,
    () => void nuxt.callHook("restart", { hard: true }),
    { aliases, waits: true },
  );
  // Or the old one keeps the port when Nuxt starts again.
  nuxt.hook("close", close);
  // Where the panel finds it (toolbar/helper.ts).
  const { vite } = nuxt.options;
  vite.define = {
    ...vite.define,
    __TONETTE_HELPER__: JSON.stringify(address),
  };
  vite.plugins = [
    ...(vite.plugins ?? []),
    // So that Save knows which element of a template it is.
    {
      name: "tonette",
      apply: "serve",
      configResolved: (config: Config) => addLines(config, root),
    },
  ];
}
