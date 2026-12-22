// `pnpm toolbar`: makes the package people install in their app, from the same
// engine, sounds, sliders and undo as the site. Two files matter in it: what
// plays, and the panel, which only development ever loads.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "toolbar/dist");
const read = (file) => readFileSync(join(root, file), "utf8");

// Tailwind's compiler comes with the plugin the site uses.
const require = createRequire(import.meta.url);
const tailwind = createRequire(require.resolve("@tailwindcss/postcss"));
const { compile, optimize } = await import(
  tailwind.resolve("@tailwindcss/node")
);
const { Scanner } = await import(tailwind.resolve("@tailwindcss/oxide"));

const postcss = tailwind("postcss");

const { packageName } = await (async () => {
  const js = ts.transpileModule(read("src/lib/site.ts"), {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  }).outputText;
  return import(`data:text/javascript,${encodeURIComponent(js)}`);
})();
const name = `${packageName}-toolbar`;

const result = await build({
  absWorkingDir: root,
  entryPoints: ["toolbar/index.tsx", "toolbar/panel.tsx"],
  outdir: out,
  bundle: true,
  splitting: true,
  write: false,
  metafile: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  chunkNames: "shared",
  external: ["react", "react-dom"],
  // Left for the app's own build to fill in. That's what drops the panel.
  define: { "process.env.NODE_ENV": "process.env.NODE_ENV" },
  alias: { "@/components/icons": "./toolbar/icons.tsx" },
  legalComments: "none",
});

/** Only the classes used by what went into the panel. */
async function styles() {
  const files = Object.keys(result.metafile.inputs).filter((file) =>
    /^(src|toolbar)\/.*\.tsx?$/.test(file),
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
  css = `${css}\n${modules.text}\n:host { --font-allo: ui-sans-serif; }`;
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

const types = `import type { ReactNode } from "react";

${ts
  .transpileDeclaration(read("src/lib/engine.ts"), { compilerOptions: {} })
  .outputText.match(/export interface (Sound|PlayOptions) \{[^]*?\n\}/g)
  .join("\n\n")
  .replace("interface PlayOptions", "interface EngineOptions")}

export type SoundName =
  ${ids().join("\n  | ")};
/** The sounds that differ, and any under a name of your own. */
export type SoundSet = { [K in SoundName]?: Partial<Sound> } & {
  [name: string]: Partial<Sound> | undefined;
};

export interface PlayOptions extends EngineOptions {
  /** An element to move with the sound. */
  on?: Element | null;
}

export interface SoundsProps {
  /**
   * The sounds that differ, and any under a name of your own. An element with
   * data-sound="name" plays that one instead of its usual sound, and with
   * data-sound="none" it's silent.
   */
  sounds?: SoundSet;
  /** Plain links sound like buttons. Off unless asked for. */
  links?: boolean;
  /** Typing in a field sounds. Off unless asked for. */
  typing?: boolean;
}

/** Put it in the layout once. The app then sounds, with a panel in development. */
export declare function Sounds(props: SoundsProps): ReactNode;
/** Plays a sound, for what can't be seen from outside, like a finished save. */
export declare function play(
  sound: SoundName | (string & {}) | Partial<Sound>,
  options?: PlayOptions,
): () => void;
/** Mutes the app in this browser until it's turned back on. */
export declare function setMuted(muted: boolean): void;
/** Whether the app is muted in this browser, and a function to change it. */
export declare function useMuted(): readonly [boolean, typeof setMuted];
`;

function ids() {
  const [, names] = read("src/lib/sounds.ts").match(
    /soundNames: Record<SoundId, string> = \{([^}]*)\}/,
  );
  return [...names.matchAll(/^\s*(\w+):/gm)].map(([, id]) => `"${id}"`);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const css = await styles();
for (const { path, text } of result.outputFiles) {
  if (path.endsWith(".css")) continue;
  // What's bundled loses the marks that say it runs in the browser.
  const code = text
    .replace(/^\s*"use client";\n/gm, "")
    .replace(/\bPANEL_CSS\b/, () => JSON.stringify(css));
  writeFileSync(
    path,
    path.endsWith("index.js") ? `"use client";\n${code}` : code,
  );
}
writeFileSync(join(out, "index.d.ts"), types);
writeFileSync(
  join(out, "package.json"),
  `${JSON.stringify(
    {
      name,
      version: "0.0.1",
      description:
        "Interface sounds for a React app, with a panel to tune them.",
      type: "module",
      sideEffects: false,
      exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
      peerDependencies: { react: ">=18", "react-dom": ">=18" },
    },
    null,
    2,
  )}\n`,
);
execFileSync(
  "npm",
  ["pack", "--silent", "--pack-destination", join(root, "toolbar")],
  {
    cwd: out,
    stdio: "inherit",
  },
);
