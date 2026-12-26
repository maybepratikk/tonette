import { createRequire } from "node:module";
import { join } from "node:path";
import type { parse, SFCTemplateBlock } from "vue/compiler-sfc";
import { Broken, readExpression, Unclear, type Node } from "./code";
import { isTyped, type File, type Project } from "./find";

// Reads the template of a .vue file with the app's own compiler, so it's read
// as the app does it. Its places count from the start of the file, not of the
// template, so the same edits work on it.

/** What `tagType` says of a plain element, and of a component. */
export const PLAIN = 0;
export const COMPONENT = 1;

type Child = NonNullable<SFCTemplateBlock["ast"]>["children"][number];
export type Tag = Extract<Child, { tag: string }>;
type Prop = Tag["props"][number];
/** `name="value"`, as it's written. */
export type Attribute = Extract<Prop, { nameLoc: object }>;
/** `:name="value"` and all the others that Vue does something with. */
export type Directive = Exclude<Prop, Attribute>;
type Written = Extract<Directive["exp"], { isStatic: boolean }>;

/** Only what compiles a template puts these together from several. */
export const argOf = ({ arg }: Directive) => arg as Written | undefined;
export const expOf = ({ exp }: Directive) => exp as Written | undefined;

export interface Template {
  children: Child[];
  /** Whether what its script has is there in the template as well. */
  isSetup: boolean;
}

/** The app's, or the one that its Nuxt has. */
function compilerOf(root: string): { parse: typeof parse } {
  const from = createRequire(join(root, "package.json"));
  for (const find of [() => from, () => createRequire(from.resolve("nuxt"))])
    try {
      return find()("vue/compiler-sfc");
    } catch {}
  throw new Unclear("No compiler to read it with.");
}

const isBlank = (child: Child) =>
  child.type === 3 || (child.type === 2 && !child.content.trim());

export function templateOf(
  { root }: Project,
  path: string,
  text: string,
): Template {
  const { descriptor, errors } = compilerOf(root).parse(text, {
    filename: path,
    sourceMap: false,
    // It keeps what it has read, and the dev server changes that as it goes
    // on. With this, the one here is another one.
    sourceRoot: "tonette",
  });
  if (errors.length) throw new Broken(path);
  const { template, scriptSetup } = descriptor;
  // Another language, or in another file.
  if (template?.src || (template?.lang && template.lang !== "html"))
    throw new Unclear("Not a template that's written here.");
  return {
    children: (template?.ast?.children ?? []).filter((one) => !isBlank(one)),
    isSetup: !!scriptSetup,
  };
}

/** Every tag in it, with the ones around it, the nearest last. */
export function* tagsIn(
  children: Child[],
  around: Tag[] = [],
): Generator<{ tag: Tag; around: Tag[] }> {
  for (const child of children) {
    if (child.type !== 1) continue;
    yield { tag: child, around };
    yield* tagsIn(child.children, [...around, child]);
  }
}

export const startOf = ({ loc }: Pick<Child, "loc">) => loc.start.offset;
export const endOf = ({ loc }: Pick<Child, "loc">) => loc.end.offset;
/** Right after its name, where something can be put in. */
export const afterName = (tag: Tag) => startOf(tag) + 1 + tag.tag.length;

export const directive = (tag: Tag, name: string) =>
  tag.props.find(
    (prop): prop is Directive => prop.type === 7 && prop.name === name,
  );

/** The code in `:name="…"`, with places in the file. */
export function expressionIn(file: File, prop: Directive): Node {
  const exp = expOf(prop);
  // `:changes` alone is short for `:changes="changes"`.
  if (!exp) return { type: "Identifier", name: argOf(prop)!.content } as Node;
  const { start, end } = exp.loc;
  const text = file.text.slice(start.offset, end.offset);
  // With something like `&quot;` in it, its places would be others.
  if (text !== exp.content) throw new Unclear("Not written as it is.");
  return readExpression(text, start.offset, isTyped(file));
}

// ---- The words on it ----

/** The words on it, if all of them are written right there. */
export function wordsOnTag(tag: Tag): string | undefined {
  for (const prop of tag.props) {
    if (prop.type === 6 && prop.name === "aria-label")
      return prop.value?.content;
    if (
      prop.type === 7 &&
      (/^(text|html)$/.test(prop.name) ||
        (prop.name === "bind" &&
          (!argOf(prop)?.isStatic || argOf(prop)!.content === "aria-label")))
    )
      return undefined;
  }
  let words = "";
  for (const child of tag.children) {
    if (child.type !== 1) {
      if (child.type === 5) return undefined;
      if (child.type === 2) words += ` ${child.content}`;
      continue;
    }
    // A slot, or something that's only there at times, or several times.
    if (child.tagType > COMPONENT) return undefined;
    if (["if", "else-if", "else", "for"].some((name) => directive(child, name)))
      return undefined;
    const inner = wordsOnTag(child);
    // An icon has none, and says nothing about the rest.
    if (inner) words += ` ${inner}`;
    else if (inner === undefined) return undefined;
  }
  return words;
}

/** Whether it can be there more than once, as one of a list. */
export const isRepeatedTag = (tag: Tag, around: Tag[]) =>
  [tag, ...around].some(
    (one) => directive(one, "for") || directive(one, "slot")?.exp,
  );

/** Whether what it's given is partly put together elsewhere: `v-bind="…"`. */
export const isBoundWhole = (tag: Tag) =>
  tag.props.some(
    (prop) => prop.type === 7 && prop.name === "bind" && !argOf(prop)?.isStatic,
  );
