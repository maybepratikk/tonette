import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import type * as Tree from "@babel/types";
import type { FilePreset } from "@/lib/studio/changes";
import { packageName, site } from "@/lib/site/site";
import {
  indentAt,
  lineStart,
  plain,
  styleOf,
  tall,
  toBecome,
  Unclear,
  valueOf,
  within,
  type Node,
  type Notes,
} from "./code";
import { isTyped, objectFor, Project, type Aliases, type File } from "./find";
import type { Start, WrittenObject } from "./markup";
import { startsIn } from "./places";
import { besideFile, bringIn, nameFor, type Plan } from "./plan";

// Has an app play a preset: finds where it starts, and puts Tonette there. Like
// Save, it only does what it's certain about.

/** The file with the preset in it, and what it's called in there. */
export const FILE = "sound-preset";
const NAME = "preset";
const OTHER = "soundPreset";

type Element = Node & (Tree.JSXElement | Tree.JSXFragment);

const isElement = (node: Tree.Node | null | undefined): node is Element =>
  node?.type === "JSXElement" || node?.type === "JSXFragment";
const tagOf = (node: Tree.Node) =>
  node.type === "JSXElement" &&
  node.openingElement.name.type === "JSXIdentifier"
    ? node.openingElement.name.name
    : undefined;

const nodesOf = (file: File) => [...within(file.tree as unknown as Node)];

/** The one of these that there is. */
function only<T>(all: T[], what: string): T {
  if (all.length !== 1) throw new Unclear(what);
  return all[0];
}

/** The project's files that go by one of these names. */
const there = (project: Project, names: string[]) =>
  names.map((name) => join(project.root, name)).filter(existsSync);

const ENDINGS = ["tsx", "jsx", "ts", "js"];
const ending = (names: string[], endings = ENDINGS) =>
  names.flatMap((name) => endings.map((end) => `${name}.${end}`));

// ---- Where an app starts ----

/** Puts a tag last in an element, on a line of its own where that can be. */
function putLast(file: File, element: Element, tag: string, plan: Plan) {
  const { text } = file;
  const [opening, closing] =
    element.type === "JSXElement"
      ? [element.openingElement, element.closingElement]
      : [element.openingFragment, element.closingFragment];
  if (!closing) throw new Unclear("It has nothing in it.");
  const start = opening.end!;
  const end = closing.start!;
  const { indent } = styleOf(text);
  const before = indentAt(text, element.start);
  const line = lineStart(text, end);
  const last = element.children.findLast(
    (child) => child.type !== "JSXText" || child.value.trim(),
  );
  if (line > start && !text.slice(line, end).trim()) {
    const inner =
      last && last.type !== "JSXText"
        ? indentAt(text, last.start!)
        : before + indent;
    return plan.edit(file, [
      { start: line, end: line, text: `${inner}${tag}\n` },
    ]);
  }
  // A new line beside words is a space.
  if (element.children.some((it) => it.type === "JSXText" && it.value.trim()))
    return plan.edit(file, [{ start: end, end, text: tag }]);
  const inner = `\n${before}${indent}`;
  const now = text.slice(start, end).trim();
  plan.edit(file, [
    { start, end, text: `${now && inner}${now}${inner}${tag}\n${before}` },
  ]);
}

/** Puts a tag beside an element, in whatever goes around both. */
function putBeside(file: File, element: Element, tag: string, plan: Plan) {
  const name = tagOf(element);
  const isStrict =
    name === "StrictMode" ||
    (element.type === "JSXElement" &&
      element.openingElement.name.type === "JSXMemberExpression" &&
      element.openingElement.name.property.name === "StrictMode");
  if (element.type === "JSXFragment" || isStrict)
    return putLast(file, element, tag, plan);
  const { text } = file;
  const { indent } = styleOf(text);
  const { start, end } = element;
  const line = lineStart(text, start);
  const before = indentAt(text, start);
  const isAlone = !text.slice(line, start).trim();
  const hasBrackets = isAlone || /\(\s*$/.test(text.slice(line, start));
  const out = isAlone ? before : before + indent;
  const own = text.slice(start, end);
  // What's in quotes over some lines would change with where it is.
  const inner = own.includes("`")
    ? own
    : own.replace(/\n(?=[^\n])/g, `\n${isAlone ? indent : indent + indent}`);
  const all = `<>\n${out}${indent}${inner}\n${out}${indent}${tag}\n${out}</>`;
  const comma =
    !isAlone && hasBrackets && /^\s*\)/.test(text.slice(end)) ? "," : "";
  plan.edit(file, [
    {
      start,
      end,
      text: isAlone
        ? all
        : hasBrackets
          ? `\n${out}${all}${comma}\n${before}`
          : `(\n${out}${all}\n${before})`,
    },
  ]);
}

/** All the files of this name in a folder, however deep. */
function* named(folder: string, name: RegExp): Generator<string> {
  if (!existsSync(folder)) return;
  for (const entry of readdirSync(folder, { withFileTypes: true }))
    if (entry.isDirectory()) yield* named(join(folder, entry.name), name);
    else if (name.test(entry.name)) yield join(folder, entry.name);
}

type Put = (tag: string, plan: Plan) => void;

/** Before `</body>`, in the one file of these that has it. */
function inBody(project: Project, paths: string[]): [File, Put] {
  const found = paths
    .map((path) => project.open(path))
    .flatMap((file) =>
      nodesOf(file)
        .filter(({ node }) => tagOf(node) === "body")
        .map(({ node }) => ({ file, body: node as Element })),
    );
  const { file, body } = only(found, "Not one body.");
  return [file, (tag, plan) => putLast(file, body, tag, plan)];
}

/** Beside the page, in the Pages Router's own file for all of them. */
function besidePage(project: Project, path: string): [File, Put] {
  const file = project.open(path);
  const { node, around } = only(
    nodesOf(file).filter(({ node }) => tagOf(node) === "Component"),
    "Not one page.",
  );
  const top = around.find(isElement) ?? (node as Element);
  return [file, (tag, plan) => putBeside(file, top, tag, plan)];
}

/** Beside the app, where React is given it. */
function besideApp(project: Project, path: string): [File, Put] {
  const file = project.open(path);
  const given = nodesOf(file).flatMap(({ node }) => {
    if (node.type !== "CallExpression") return [];
    const { callee, arguments: all } = node;
    const isRender =
      callee.type === "MemberExpression" &&
      callee.property.type === "Identifier" &&
      callee.property.name === "render";
    const name = callee.type === "Identifier" ? callee.name : undefined;
    const app = isRender ? all[0] : name === "hydrateRoot" ? all[1] : undefined;
    const element = app && plain(app);
    return isElement(element) ? [element] : [];
  });
  const app = only(given, "Not one app.");
  return [file, (tag, plan) => putBeside(file, app, tag, plan)];
}

/** The script that a page made by Vite starts with. */
function entryOf(project: Project) {
  const page = join(project.root, "index.html");
  if (!existsSync(page)) throw new Unclear("No page.");
  const scripts = [
    ...readFileSync(page, "utf8")
      .replace(/<!--[^]*?-->/g, "")
      .matchAll(/<script\b[^>]*>/g),
  ]
    .map(([tag]) => tag)
    .filter((tag) => /\btype\s*=\s*["']?module\b/.test(tag))
    .flatMap((tag) => tag.match(/\bsrc\s*=\s*["']([^"']+)["']/)?.[1] ?? [])
    .filter((source) => !/^(\w+:)?\/\//.test(source));
  const path = join(project.root, only(scripts, "Not one script."));
  if (!existsSync(path)) throw new Unclear("No such script.");
  return path;
}

/** The config that the helper goes in. */
interface HelperConfig {
  /** Whose it is, in words. */
  name: string;
  /** What its file starts with, and what the helper for it is called. */
  kind: "next" | "nuxt" | "vite";
  /** What to import there, and what to call it where that's taken. */
  brings?: [what: string, other: string];
  /** The list that it goes in. Without one, it goes around the config. */
  into?: string;
  /** What to write there by hand. */
  lines: string[];
}

const NEXT: HelperConfig = {
  name: "Next.js",
  kind: "next",
  brings: ["withTonette", "withSounds"],
  lines: [
    `import { withTonette } from "${packageName}/next";`,
    "",
    "export default withTonette(nextConfig);",
  ],
};
const NUXT: HelperConfig = {
  name: "Nuxt",
  kind: "nuxt",
  // It takes the name of one, and finds it by itself.
  into: "modules",
  lines: [
    `export default defineNuxtConfig({ modules: ["${packageName}/nuxt"] });`,
  ],
};
const VITE: HelperConfig = {
  name: "Vite",
  kind: "vite",
  brings: ["tonette", "sounds"],
  into: "plugins",
  lines: [
    `import { tonette } from "${packageName}/vite";`,
    "",
    "export default defineConfig({ plugins: [tonette()] });",
  ],
};

/** What the project is made with, by what it installs. */
export interface Made {
  name: string;
  /** The folder that the browser gets as it is. */
  files: string;
  /** Whether it only serves that if it was there as it started. */
  needsFiles?: boolean;
  /** Where the helper goes, for Save and Update in the panel. */
  helper?: HelperConfig;
  react: boolean;
  /** Whether it goes in a template, as in React and not as a call. */
  vue?: boolean;
  /** Its folder that `~` leads to, where that's certain, as in Nuxt. */
  home?: string;
  /** What the ones like it lead to, when no tsconfig.json says so. */
  aliases?: Aliases;
  /** Where it goes, in words, for whoever has to do it by hand. */
  where: string;
  /** Where it goes, if that's certain. */
  find?: (project: Project) => [File, Put?];
}

const CONFIGS = ["ts", "mts", "js", "mjs"];

/** Where Nuxt has its app.vue, which `~` leads to unless the config differs. */
function homeInNuxt(root: string) {
  const says = CONFIGS.map((type) => join(root, `nuxt.config.${type}`))
    .filter((file) => existsSync(file))
    .some((file) => /\b(srcDir|alias)\b/.test(readFileSync(file, "utf8")));
  if (says) return undefined;
  return [join(root, "app"), root].find((folder) =>
    existsSync(join(folder, "app.vue")),
  );
}

export function madeWith(root: string, uses: (name: string) => boolean): Made {
  const react = uses("react");
  const helper = uses("vite") ? VITE : undefined;
  if (uses("next"))
    return {
      name: "Next.js",
      files: "public",
      helper: NEXT,
      react,
      where: "at the end of <body> in app/layout.tsx",
      find: (project) => {
        const layouts = ["app", "src/app"].flatMap((folder) => [
          ...named(join(root, folder), /^layout\.[jt]sx?$/),
        ]);
        if (layouts.length) return inBody(project, layouts);
        const pages = ending(["pages/_app", "src/pages/_app"]);
        return besidePage(project, only(there(project, pages), "Not one."));
      },
    };
  if (uses("@sveltejs/kit"))
    return {
      name: "SvelteKit",
      files: "static",
      helper,
      react: false,
      where: "in src/hooks.client.ts, which you can make if it isn't there",
    };
  if (uses("nuxt")) {
    const home = homeInNuxt(root);
    return {
      name: "Nuxt",
      files: "public",
      needsFiles: true,
      helper: NUXT,
      react: false,
      vue: true,
      home,
      aliases: home
        ? { "~": home, "@": home, "~~": root, "@@": root }
        : undefined,
      where: `in ${home ? relative(root, join(home, "app.vue")) : "your app.vue"}, the imports in its <script setup> and the tag in its <template>`,
    };
  }
  if (uses("astro"))
    return {
      name: "Astro",
      files: "public",
      helper,
      react: false,
      where: "in a <script> of the layout that all pages have",
    };
  if (uses("@react-router/dev") || uses("@remix-run/react"))
    return {
      name: "React Router",
      files: "public",
      helper,
      react,
      where: "at the end of <body> in app/root.tsx",
      find: (project) =>
        inBody(project, there(project, ending(["app/root"], ["tsx", "jsx"]))),
    };
  if (uses("@tanstack/react-start"))
    return {
      name: "TanStack Start",
      files: "public",
      helper,
      react,
      where: "at the end of <body> in src/routes/__root.tsx",
      find: (project) =>
        inBody(
          project,
          there(
            project,
            ending(["src/routes/__root", "app/routes/__root"], ["tsx", "jsx"]),
          ),
        ),
    };
  const isOld = uses("react-scripts");
  if (uses("vite") || isOld) {
    const entry = (project: Project) =>
      isOld
        ? only(there(project, ending(["src/index"])), "Not one.")
        : entryOf(project);
    return {
      name: isOld ? "Create React App" : "Vite",
      files: "public",
      helper,
      react,
      where: react
        ? "beside <App /> in the file that starts your app, like src/main.tsx"
        : "in the file that starts your app, like src/main.ts",
      find: (project) =>
        react
          ? besideApp(project, entry(project))
          : [project.open(entry(project))],
    };
  }
  return {
    name: "",
    files:
      ["public", "static"].find((it) => existsSync(join(root, it))) ?? "public",
    react,
    where: react
      ? "in the file that wraps every page, once"
      : "in the file that starts your app, once",
  };
}

// ---- What goes there ----

/** What an app like this has it all from. */
export const entryFor = ({ react, vue }: Made) =>
  react ? packageName : `${packageName}/${vue ? "vue" : "vanilla"}`;

/** The lines that start it, for whoever puts them in by hand. */
export const linesFor = (made: Made, from: string) =>
  made.react || made.vue
    ? [
        `import { Sounds } from "${entryFor(made)}";`,
        `import { ${NAME} } from "${from}";`,
        "",
        made.vue
          ? `<Sounds :${NAME}="${NAME}" />`
          : `<Sounds ${NAME}={${NAME}} />`,
      ]
    : [
        `import { start } from "${packageName}/vanilla";`,
        `import { ${NAME} } from "${from}";`,
        "",
        `start({ ${NAME} });`,
      ];

/** The preset as a file of the app's own. */
export function presetFile(
  preset: FilePreset,
  notes: Notes,
  typed: boolean,
  from: string,
  text = "",
) {
  const style = styleOf(text);
  const { quote, semi } = style;
  const { takes, ...rest } = preset;
  const values = tall({ ...rest, takes: {} }, style).replace(
    "takes: {}",
    () => `takes: ${tall(takes, style, style.indent, notes)}`,
  );
  const about = `// From ${site.name}'s library. This puts another one here:
// npx ${packageName}@latest add <its name>
// Its sounds go in \`data-sound\` and \`play()\` by these names.
`;
  return typed
    ? `import type { FilePreset } from ${quote}${from}${quote}${semi}\n\n${about}export const ${NAME}: FilePreset = ${values}${semi}\n`
    : `${about}/** @type {import(${quote}${from}${quote}).FilePreset} */\nexport const ${NAME} = ${values}${semi}\n`;
}

/** Has the preset in a file that has one already be this one. */
export function rewrite(
  project: Project,
  path: string,
  preset: FilePreset,
  notes: Notes,
  plan: Plan,
) {
  const it = { type: "Identifier", name: NAME } as Tree.Identifier;
  const { file, node } = objectFor(project, project.open(path), it);
  plan.edit(
    file,
    toBecome(file.text, node, preset as never, styleOf(file.text), notes),
  );
}

/** Makes that file beside another one, and gives what it's called in there. */
function begin(
  project: Project,
  file: File,
  preset: FilePreset,
  notes: Notes,
  from: string,
  plan: Plan,
  name = nameFor(file, NAME, OTHER),
) {
  const typed = isTyped(file);
  const path = join(dirname(file.path), `${FILE}.${typed ? "ts" : "js"}`);
  if (existsSync(path)) rewrite(project, path, preset, notes, plan);
  else plan.make(path, presetFile(preset, notes, typed, from, file.text));
  bringIn(file, NAME, name, besideFile(file, FILE), plan);
  return name;
}

/** What the app plays now. */
export interface Now {
  start: Start;
  /** Its preset, and the object that it's written in. */
  preset?: WrittenObject & { value: FilePreset };
}

export function playedNow(project: Project): Now | undefined {
  const starts = startsIn(project);
  if (!starts.length) return undefined;
  const start = only(starts, "There are several.");
  const object = start.object("preset");
  if (!object) return { start };
  if (object.isInTag) throw new Unclear("It's all in the tag.");
  const value = valueOf(object.node) as unknown as FilePreset;
  if (typeof value.folder !== "string" || typeof value.takes !== "object")
    throw new Unclear("It's something else.");
  return { start, preset: { ...object, value } };
}

/** What someone saved can say that all of it is Glass, which goes first. */
function withoutOther({ start }: Now, plan: Plan) {
  const object = start.object("changes");
  if (!object) return undefined;
  const { file, node, style, check } = object;
  const changes = valueOf(node) as { all?: { preset?: string } };
  if (!changes.all?.preset) return undefined;
  const { preset, ...all } = changes.all;
  const rest = { ...changes };
  delete rest.all;
  const next = Object.keys(all).length ? { ...changes, all } : rest;
  plan.edit(file, toBecome(file.text, node, next as never, style), check);
  return preset;
}

/**
 * Works out how to have the app play this. Gives the name of a preset of the
 * panel's that it no longer has, if one was saved in its code.
 */
export function turnOn(
  project: Project,
  made: Made,
  now: Now | undefined,
  preset: FilePreset,
  notes: Notes,
  plan: Plan,
) {
  if (now?.preset) {
    const { file, node, style } = now.preset;
    plan.edit(file, toBecome(file.text, node, preset as never, style, notes));
    return withoutOther(now, plan);
  }
  if (now) {
    const { start } = now;
    const { file, from } = start;
    const as = start.nameFor(NAME, OTHER);
    const name = begin(project, file, preset, notes, from, plan, as);
    plan.edit(file, [start.put([[NAME, name]])], start.check);
    return withoutOther(now, plan);
  }
  if (!made.find) throw new Unclear("Nobody knows where.");
  const [file, put] = made.find(project);
  const [what, other, from] = put
    ? ["Sounds", "TonetteSounds", packageName]
    : ["start", "startSounds", `${packageName}/vanilla`];
  const call = nameFor(file, what, other);
  bringIn(file, what, call, from, plan);
  const name = begin(project, file, preset, notes, from, plan);
  if (put) put(`<${call} ${NAME}={${name}} />`, plan);
  else {
    const { semi } = styleOf(file.text);
    const { length } = file.text;
    const gap = file.text.endsWith("\n") ? "\n" : "\n\n";
    const said = name === NAME ? NAME : `${NAME}: ${name}`;
    plan.edit(file, [
      {
        start: length,
        end: length,
        text: `${gap}${call}({ ${said} })${semi}\n`,
      },
    ]);
  }
}

// ---- Save and Update ----

/** Puts the helper in the config, so that Save writes in the app's code. */
export function addHelper(project: Project, config: HelperConfig, plan: Plan) {
  const { kind, brings, into } = config;
  const names = ending([`${kind}.config`], CONFIGS);
  const file = project.open(only(there(project, names), "Not one config."));
  const from = `${packageName}/${kind}`;
  if (file.text.includes(from)) return;
  const name = brings && nameFor(file, ...brings);
  const { quote } = styleOf(file.text);
  if (!into) {
    const given = file.tree.body.find(
      (each) => each.type === "ExportDefaultDeclaration",
    )?.declaration;
    if (!given || /^(Function|Class|TS)\w*Declaration$/.test(given.type))
      throw new Unclear("Not a plain config.");
    const { start, end } = given as Node;
    plan.edit(file, [
      { start, end: start, text: `${name}(` },
      { start: end, end, text: ")" },
    ]);
  } else {
    const said = name ? `${name}()` : `${quote}${from}${quote}`;
    // The config's own list, and not one of something in it.
    const lists = nodesOf(file).flatMap(({ node, around }) =>
      node.type === "ObjectProperty" &&
      node.key.type === "Identifier" &&
      node.key.name === into &&
      node.value.type === "ArrayExpression" &&
      around.filter(({ type }) => type === "ObjectExpression").length === 1
        ? [node.value as Tree.ArrayExpression & Node]
        : [],
    );
    const list = only(lists, "Not one list.");
    const last = list.elements.at(-1);
    if (!last)
      plan.edit(file, [
        { start: list.start, end: list.end, text: `[${said}]` },
      ]);
    else {
      const line = lineStart(file.text, last.start!);
      const isTall = line > list.start;
      const gap = isTall ? `\n${indentAt(file.text, last.start!)}` : " ";
      plan.edit(file, [
        { start: last.end!, end: last.end!, text: `,${gap}${said}` },
      ]);
    }
  }
  if (brings) bringIn(file, brings[0], name!, from, plan);
  return basename(file.path);
}
