import {
  accessSync,
  chmodSync,
  constants,
  existsSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import type * as Tree from "@babel/types";
import { packageName } from "@/lib/site/site";
import {
  lineStart,
  read,
  styleOf,
  withEdits,
  within,
  type Edit,
  type Node,
} from "./code";
import { isTyped, type File } from "./find";
import { remember } from "./written";

// Changes to someone's files: what they'd be, and then all of them or none.

export class Different extends Error {}
export class Locked extends Error {}

/** What to do to the project's files, before any of it is done. */
export class Plan {
  private checks = new Map<File, (text: string) => unknown>();
  private edits = new Map<File, Edit[]>();
  private made = new Map<string, string>();

  /** With what reads the markup in it again, where some of it is in there. */
  edit(file: File, edits: Edit[], check?: (text: string) => unknown) {
    if (check) this.checks.set(file, check);
    if (edits.length)
      this.edits.set(file, [...(this.edits.get(file) ?? []), ...edits]);
  }
  make(path: string, text: string) {
    this.made.set(path, text);
  }

  /** Tells which of them weren't there before. */
  isNew() {
    const all = new Set(this.made.keys());
    return (path: string) => all.has(path);
  }

  /** The files as they'd be, all of which have to still make sense. */
  private results() {
    return [...this.edits].map(([file, edits]) => {
      const text = withEdits(file.text, edits);
      read(file.path, text);
      this.checks.get(file)?.(text);
      return { path: realpathSync(file.path), was: file.text, text, edits };
    });
  }

  /** All of it or nothing. */
  carryOut() {
    const files = this.results();
    for (const { path } of files)
      try {
        accessSync(path, constants.W_OK);
      } catch {
        throw new Locked(path);
      }
    // Beside the file first, so that a full disk can't leave half of one.
    const ready: { path: string; from: string; was?: string }[] = [];
    const done: typeof ready = [];
    try {
      const add = (path: string, text: string, was?: string) => {
        const from = join(dirname(path), `.${packageName}-${randomUUID()}`);
        ready.push({ path, from, was });
        writeFileSync(from, text, { flag: "wx" });
        if (was !== undefined) chmodSync(from, statSync(path).mode);
      };
      for (const [path, text] of this.made) add(path, text);
      for (const { path, text, was } of files) add(path, text, was);
      for (const { path, was } of files)
        if (readFileSync(path, "utf8") !== was) throw new Different(path);
      const since = files.map(({ path }) => statSync(path).mtimeMs);
      for (const each of ready) {
        if (each.was === undefined && existsSync(each.path))
          throw new Different(each.path);
        renameSync(each.from, each.path);
        done.push(each);
      }
      for (const [i, { path, ...file }] of files.entries())
        remember(path, {
          ...file,
          since: since[i],
          at: statSync(path).mtimeMs,
        });
    } catch (error) {
      for (const { path, was } of done)
        if (was === undefined) rmSync(path, { force: true });
        else writeFileSync(path, was);
      if (error instanceof Different) throw error;
      throw new Locked(String(error));
    } finally {
      for (const { from } of ready) rmSync(from, { force: true });
    }
    return [...this.made.keys(), ...files.map(({ path }) => path)];
  }
}

// ---- Imports ----

const importsOf = (file: File) =>
  file.tree.body.filter(
    (each) => each.type === "ImportDeclaration",
  ) as (Tree.ImportDeclaration & Node)[];

/** What to call it in a file: this, or the other if that's something there. */
export function nameFor(file: File, name: string, other: string) {
  const isTaken = [...within(file.tree as unknown as Node)].some(
    ({ node }) =>
      (node.type === "Identifier" || node.type === "JSXIdentifier") &&
      node.name === name,
  );
  return isTaken ? other : name;
}

/** How this file asks for one beside it, with or without the ending. */
export function besideFile(file: File, name: string, up = "./") {
  const ending = importsOf(file)
    .map(({ source }) => source.value.match(/^[.@~$].*\.([cm]?[jt]sx?)$/)?.[1])
    .find(Boolean);
  if (!ending) return `${up}${name}`;
  return `${up}${name}.${isTyped(file) && ending.includes("t") ? "ts" : "js"}`;
}

/** Imports something, after what the file imports already. */
export function bringIn(
  file: File,
  what: string,
  name: string,
  from: string,
  plan: Plan,
) {
  const { quote, semi } = styleOf(file.text);
  const said = what === name ? what : `${what} as ${name}`;
  const imports = importsOf(file);
  const same = imports.find(
    ({ source, importKind, specifiers }) =>
      source.value === from &&
      importKind !== "type" &&
      specifiers.at(-1)?.type === "ImportSpecifier",
  );
  if (same) {
    const { end } = same.specifiers.at(-1) as Tree.ImportSpecifier & Node;
    return plan.edit(file, [{ start: end, end, text: `, ${said}` }]);
  }
  const line = `import { ${said} } from ${quote}${from}${quote}${semi}`;
  const last =
    imports.at(-1) ?? (file.tree.directives.at(-1) as Node | undefined);
  // Before everything else, if there's nothing to come after.
  if (!last)
    return plan.edit(file, [{ start: 0, end: 0, text: `${line}\n\n` }]);
  const [before] = file.text
    .slice(lineStart(file.text, last.start))
    .match(/^[ \t]*/)!;
  const gap = last.type === "ImportDeclaration" ? "\n" : "\n\n";
  plan.edit(file, [
    { start: last.end, end: last.end, text: `${gap}${before}${line}` },
  ]);
}
