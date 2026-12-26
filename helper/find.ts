import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import type * as Tree from "@babel/types";
import { packageName } from "@/lib/site";
import { Broken, plain, read, Unclear, within, type Node } from "./code";
import { tagsIn, templateOf, type Tag } from "./template";

// Finds the one place in a project where Tonette starts, and the object with
// its `changes`. If it can't be sure, it says so and nothing is changed.

const CODE = /\.([cm]?[jt]s|[jt]sx|vue|svelte)$/;
const SCRIPTS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"];
const LEAVE = /^(node_modules|dist|build|out|coverage|public|vendor)$|^\./;
const MOST = 20_000;
const LARGE = 1_000_000;

/** A file of the project, as it was read. */
export interface File {
  path: string;
  text: string;
  tree: Tree.Program;
}

/** Where `~/…` and the like lead, by what comes before the slash. */
export type Aliases = Record<string, string>;

export class Project {
  private files = new Map<string, File>();
  constructor(
    readonly root: string,
    private readonly aliases: Aliases = {},
  ) {}

  /** Whether a path is in the project, and not in something it installed. */
  has(path: string) {
    const from = relative(this.root, path);
    return (
      !!from &&
      !from.startsWith("..") &&
      resolve(this.root, from) === path &&
      !from.split(sep).some((part) => LEAVE.test(part))
    );
  }

  open(path: string): File {
    const known = this.files.get(path);
    if (known) return known;
    // Where it really is, as a link can lead anywhere.
    if (!CODE.test(path) || !this.has(path) || !this.has(realpathSync(path)))
      throw new Unclear("Not a file of this project.");
    const text = readFileSync(path, "utf8");
    const file = { path, text, tree: read(path, text) };
    this.files.set(path, file);
    return file;
  }

  /** The files of its code with these words in them. */
  *containing(words: string): Generator<string> {
    const folders = [this.root];
    let seen = 0;
    for (let folder; (folder = folders.pop());)
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        if (LEAVE.test(entry.name)) continue;
        const path = join(folder, entry.name);
        if (entry.isDirectory()) folders.push(path);
        else if (entry.isFile() && CODE.test(entry.name)) {
          if (++seen > MOST) throw new Unclear("Too many files.");
          if (statSync(path).size > LARGE) continue;
          if (readFileSync(path, "utf8").includes(words)) yield path;
        }
      }
  }

  /** The file an import leads to, if it's one of the project's. */
  follow(from: File, source: string): File {
    const bases = source.startsWith(".")
      ? [resolve(dirname(from.path), source)]
      : this.aliased(source);
    for (const base of bases) {
      // In a module, a .ts can be asked for as .js.
      const other = base.replace(/\.([cm]?)js(x?)$/, ".$1ts$2");
      const tries = [
        base,
        other,
        ...SCRIPTS.map((ending) => base + ending),
        ...SCRIPTS.map((ending) => join(base, `index${ending}`)),
      ];
      for (const path of tries)
        if (CODE.test(path) && existsSync(path) && statSync(path).isFile())
          return this.open(path);
    }
    throw new Unclear("Not from this project.");
  }

  /** Where `@/…` and the like can lead, by its tsconfig or jsconfig. */
  private aliased(source: string): string[] {
    const [start] = source.split("/");
    if (Object.hasOwn(this.aliases, start)) {
      let folder = this.aliases[start];
      try {
        // As the project's own folder is known by where it really is.
        folder = realpathSync(folder);
      } catch {}
      return [join(folder, source.slice(start.length))];
    }
    for (const name of [
      "tsconfig.json",
      "tsconfig.app.json",
      "jsconfig.json",
    ]) {
      let config;
      try {
        // With its comments and last commas, which JSON doesn't have.
        const text = readFileSync(join(this.root, name), "utf8")
          .replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[^]*?\*\//g, "$1")
          .replace(/("(?:[^"\\]|\\.)*")|,(?=\s*[}\]])/g, "$1");
        config = JSON.parse(text).compilerOptions;
      } catch {
        continue;
      }
      const base = resolve(this.root, config?.baseUrl ?? ".");
      for (const [key, to] of Object.entries(config?.paths ?? {})) {
        const [start, end] = key.split("*");
        const isIt =
          end === undefined
            ? source === key
            : source.startsWith(start) && source.endsWith(end);
        if (!isIt) continue;
        const rest = source.slice(
          start.length,
          source.length - (end?.length ?? 0),
        );
        return (to as string[]).map((path) =>
          resolve(base, path.replace("*", rest)),
        );
      }
    }
    // The usual one in Vite and SvelteKit, which can have it elsewhere.
    const [, rest] = source.match(/^(?:@|~)\/(.*)$/) ?? [];
    if (rest) return [resolve(this.root, "src", rest)];
    const [, lib] = source.match(/^\$lib\/(.*)$/) ?? [];
    return lib ? [resolve(this.root, "src/lib", lib)] : [];
  }
}

/** Where Tonette starts: `<Sounds />`, or `start()` without React or Vue. */
export interface Start {
  file: File;
  node: Node & (Tree.JSXOpeningElement | Tree.CallExpression);
  /** What it's imported from. */
  from: string;
}
/** The same in the template of a .vue file. */
export interface TagStart {
  file: File;
  tag: Tag;
  /** What it's in there. */
  around: Tag[];
  isSetup: boolean;
  from: string;
}

/** What a file calls something it imports from the package. */
function imported({ tree }: File, name: string, from: string[]) {
  for (const node of tree.body)
    if (node.type === "ImportDeclaration" && from.includes(node.source.value))
      for (const each of node.specifiers)
        if (
          each.type === "ImportSpecifier" &&
          (each.imported.type === "Identifier"
            ? each.imported.name
            : each.imported.value) === name
        )
          return { name: each.local.name, from: node.source.value };
}

const MODULES = [`${packageName}/vanilla`, `${packageName}/plain`];
const FOR_VUE = `${packageName}/vue`;

/** my-card, for MyCard. */
const inTag = (name: string) => name.replace(/\B([A-Z])/g, "-$1").toLowerCase();

export function startsIn(project: Project): (Start | TagStart)[] {
  const found: (Start | TagStart)[] = [];
  for (const path of project.containing(packageName)) {
    let file: File;
    try {
      file = project.open(path);
    } catch (error) {
      // Something in it is beyond this, so it may be the one.
      if (/\b(Sounds|start)\b/.test(readFileSync(path, "utf8")))
        throw error instanceof Broken
          ? error
          : new Unclear("Can't read a file that may have it.");
      continue;
    }
    const element = imported(file, "Sounds", [packageName, FOR_VUE]);
    const call = imported(file, "start", MODULES);
    if (!element && !call) continue;
    if (element && /\.vue$/.test(path)) {
      const { children, isSetup } = templateOf(project, path, file.text);
      for (const { tag, around } of tagsIn(children))
        if (tag.tag === element.name || tag.tag === inTag(element.name))
          found.push({ file, tag, around, isSetup, from: element.from });
    }
    for (const { node } of within(file.tree as unknown as Node)) {
      const isIt =
        (element &&
          node.type === "JSXOpeningElement" &&
          node.name.type === "JSXIdentifier" &&
          node.name.name === element.name) ||
        (call &&
          node.type === "CallExpression" &&
          node.callee.type === "Identifier" &&
          node.callee.name === call.name);
      if (isIt)
        found.push({
          file,
          node: node as Start["node"],
          from: (node.type === "CallExpression" ? call : element)!.from,
        });
    }
  }
  return found;
}

/** What it's given as `changes`, or nothing if that isn't there. */
export function givenTo({ node }: Start): Node | undefined {
  if (node.type === "JSXOpeningElement") {
    let found: Node | undefined;
    for (const attribute of node.attributes) {
      if (attribute.type !== "JSXAttribute")
        throw new Unclear("Its props come from somewhere else.");
      if (attribute.name.name !== "changes") continue;
      const { value } = attribute;
      if (value?.type !== "JSXExpressionContainer")
        throw new Unclear("Not an expression.");
      found = plain(value.expression as Tree.Expression);
    }
    return found;
  }
  if (!node.arguments.length) return undefined;
  const options = plain(node.arguments[0]);
  if (node.arguments.length > 1 || options.type !== "ObjectExpression")
    throw new Unclear("Its options come from somewhere else.");
  for (const property of options.properties) {
    if (property.type !== "ObjectProperty" || property.computed)
      throw new Unclear("Its options come from somewhere else.");
    const { key } = property;
    if (key.type === "Identifier" && key.name === "changes")
      return plain(property.value);
  }
}

/** The object behind it, in whichever file it's written. */
export function objectFor(
  project: Project,
  file: File,
  from: Tree.Node,
  hops = 0,
): { file: File; node: Node } {
  const node = plain(from);
  if (node.type === "ObjectExpression") return { file, node };
  if (node.type !== "Identifier" || hops > 4)
    throw new Unclear("Worked out somewhere.");
  const { name } = node;

  // Something else of that name further in would make this a guess.
  let made = 0;
  for (const { node } of within(file.tree as unknown as Node))
    if (
      (node.type === "VariableDeclarator" &&
        node.id.type === "Identifier" &&
        node.id.name === name) ||
      ("params" in node &&
        Array.isArray(node.params) &&
        node.params.some((param) =>
          [...within(param as Node)].some(
            ({ node }) => node.type === "Identifier" && node.name === name,
          ),
        ))
    )
      made++;
  if (made > 1) throw new Unclear("More than one has that name.");

  for (const each of file.tree.body) {
    if (each.type === "ImportDeclaration")
      for (const one of each.specifiers) {
        if (one.local.name !== name) continue;
        if (made || one.type === "ImportNamespaceSpecifier")
          throw new Unclear("Not a plain import.");
        const next = project.follow(file, each.source.value);
        const wanted =
          one.type === "ImportDefaultSpecifier"
            ? "default"
            : one.imported.type === "Identifier"
              ? one.imported.name
              : one.imported.value;
        return exported(project, next, wanted, hops + 1);
      }
    const declared =
      each.type === "ExportNamedDeclaration" ? each.declaration : each;
    if (declared?.type !== "VariableDeclaration") continue;
    for (const { id, init } of declared.declarations)
      if (id.type === "Identifier" && id.name === name) {
        if (declared.kind !== "const" || !init)
          throw new Unclear("It can become something else.");
        return objectFor(project, file, init, hops + 1);
      }
  }
  throw new Unclear("Not found.");
}

function exported(
  project: Project,
  file: File,
  name: string,
  hops: number,
): { file: File; node: Node } {
  for (const each of file.tree.body) {
    if (each.type === "ExportDefaultDeclaration" && name === "default")
      return objectFor(project, file, each.declaration, hops);
    if (each.type !== "ExportNamedDeclaration") continue;
    if (
      each.declaration?.type === "VariableDeclaration" &&
      each.declaration.declarations.some(
        ({ id }) => id.type === "Identifier" && id.name === name,
      )
    )
      return objectFor(
        project,
        file,
        { type: "Identifier", name } as Tree.Identifier,
        hops,
      );
    for (const one of each.specifiers) {
      if (one.type !== "ExportSpecifier") continue;
      const as =
        one.exported.type === "Identifier"
          ? one.exported.name
          : one.exported.value;
      if (as !== name) continue;
      return each.source
        ? exported(
            project,
            project.follow(file, each.source.value),
            one.local.name,
            hops + 1,
          )
        : objectFor(project, file, one.local, hops);
    }
  }
  throw new Unclear("Not found there.");
}

export const isTyped = ({ path, text }: File) =>
  /\.[cm]?tsx?$/.test(path) ||
  (!/\.[jt]sx?$/.test(extname(path)) &&
    /<script\b[^>]*\blang\s*=\s*["']?ts/.test(text));
