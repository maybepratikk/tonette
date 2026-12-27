import { parse } from "node:path";

// What an app can import, a row for each. The build takes its code, its place in
// `exports` and what it needs of the app from here. What people's editors show
// about it is in `package/types/`, under the name that the code's file has.
export const entries = [
  {
    at: ".",
    code: "package/react/index.tsx",
    runs: "browser",
    // For React's server components, which leave this one to the browser.
    client: true,
    peers: { react: ">=18", "react-dom": ">=18" },
  },
  {
    at: "./vue",
    code: "package/vue/vue.ts",
    runs: "browser",
    peers: { vue: "*" },
  },
  { at: "./vanilla", code: "package/core/vanilla.ts", runs: "browser" },
  { at: "./plain", code: "package/core/plain.ts", runs: "browser" },
  // What runs in the app's dev server.
  { at: "./next", code: "helper/next.ts", runs: "server" },
  { at: "./vite", code: "helper/vite.ts", runs: "server" },
  { at: "./nuxt", code: "helper/nuxt.ts", runs: "server" },
].map((entry) => ({ ...entry, name: parse(entry.code).name }));

/** What an app may have already. Each has some, and some have none. */
export const peers = Object.assign({}, ...entries.map(({ peers }) => peers));
