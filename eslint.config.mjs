import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Rules from the AGENTS.md files, which have the reasons, that an import can break.
const icons = {
  regex: "^(central-icons|@central-icons-react)(/|$)",
  message: "Import icons from @/components/icons, and add new ones there.",
};
const three = {
  regex: "^three(/|$)",
  allowTypeImports: true,
  message:
    "three.js is only for what in-3d.tsx loads. Is this part of that? Then add it to `in3d` in eslint.config.mjs.",
};
/** The files with three.js in them. */
const in3d = [
  "src/components/not-found/blocks-world.ts",
  "src/components/not-found/tumble.ts",
  "src/components/playground/balls-world.ts",
  "src/components/playground/brick-shape.ts",
  "src/components/playground/bricks-world.ts",
  "src/components/playground/grab.ts",
  "src/components/playground/studio.ts",
  "src/components/playground/traced.ts",
];
const worlds = {
  regex: `/(${in3d.map((file) => file.match(/([^/]+)\.ts$/)[1]).join("|")})$`,
  allowTypeImports: true,
  message:
    "This brings three.js. Load it with import(), as in-3d.tsx is given.",
};
const play = {
  regex: "(^|/)lib/sound/engine$",
  importNames: ["play"],
  message: "The mute button wouldn't silence this. Play it through the store.",
};
const track = {
  regex: "(^|/)lib/site/track$",
  message: "Counting is for the live site, never for the package.",
};
const panel = {
  regex: "(^|/)toolbar/",
  message:
    "toolbar/ is only the panel. What apps run in production too is in runtime/.",
};
// A file only has the last of these that it's in, so each says all of them.
const never = (files, ...patterns) => ({
  files,
  rules: {
    "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
  },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  never(["**/*.{ts,tsx}"], icons, three, worlds),
  never(
    ["{helper,package,toolbar}/**/*.{ts,tsx}"],
    icons,
    three,
    worlds,
    track,
  ),
  never(["runtime/**/*.{ts,tsx}"], icons, three, worlds, track, panel),
  never(["src/lib/**/*.{ts,tsx}"], icons, three, worlds, panel),
  // The package has these too.
  never(
    ["src/lib/{library,sound,studio}/**/*.{ts,tsx}"],
    icons,
    three,
    worlds,
    track,
    panel,
  ),
  never(["src/{app,components}/**/*.{ts,tsx}"], icons, three, worlds, play),
  never(in3d, icons, play),
  never(["src/components/icons.ts"], three, worlds, play),
  // It hands `play` to the store, and asks if the page is muted first.
  never(["src/components/page/page-sounds.tsx"], icons, three, worlds),
  {
    files: ["{src,toolbar}/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement[name.name='select']",
          message: "Menus are our own (sound-menu.tsx), never the device's.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "dist/**",
    "toolbar/dist/**",
  ]),
]);

export default eslintConfig;
