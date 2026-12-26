import type * as Tree from "@babel/types";
import type { Mark } from "@/lib/saving";
import { print, styleOf, Unclear, within, type Edit, type Node } from "./code";
import type { File, Project, TagStart } from "./find";
import {
  afterName,
  argOf,
  COMPONENT,
  endOf,
  expOf,
  expressionIn,
  isBoundWhole,
  isRepeatedTag,
  PLAIN,
  startOf,
  tagsIn,
  templateOf,
  type Attribute,
  type Directive,
  type Tag,
} from "./template";

// What Save has to know about Vue's templates: where `<Sounds />` has its
// changes, and which tags give an element what's written on them.

/** What's between the name of a tag and the first thing on it. */
function gapIn({ text }: File, tag: Tag) {
  const [first] = tag.props;
  const gap = first ? text.slice(afterName(tag), startOf(first)) : "";
  return /^\s*\n\s*$/.test(gap) ? gap : " ";
}

export const putIn = (file: File, tag: Tag, said: string[]): Edit => ({
  start: afterName(tag),
  end: afterName(tag),
  text: said.map((each) => gapIn(file, tag) + each).join(""),
});

export function takeOut({ text }: File, prop: Attribute | Directive): Edit {
  const [gap] = text.slice(0, startOf(prop)).match(/\s*$/)!;
  return { start: startOf(prop) - gap.length, end: endOf(prop), text: "" };
}

/** What it has under a name, written out or bound. */
function givenAs(tag: Tag, name: string) {
  if (isBoundWhole(tag)) throw new Unclear("Its props come from elsewhere.");
  const found = tag.props.filter((prop) =>
    prop.type === 6
      ? prop.name === name
      : prop.name === "model"
        ? argOf(prop)?.content === name
        : prop.name === "bind" && argOf(prop)!.content === name,
  );
  if (found.length > 1) throw new Unclear("It's there twice.");
  if (found[0]?.type === 7 && found[0].name === "model")
    throw new Unclear("It can become something else.");
  return found[0];
}

// ---- <Sounds /> ----

/** What it's given as `changes`, or nothing if that isn't there. */
export function changesOf({ file, tag, around, isSetup }: TagStart) {
  const given = givenAs(tag, "changes");
  if (!given) return undefined;
  if (given.type === 6) throw new Unclear("Not an expression.");
  const node = expressionIn(file, given);
  // Without `setup` a name there is something of the component's, and what's
  // around it can have a name of its own for something else.
  if (
    node.type !== "ObjectExpression" &&
    (!isSetup || isRepeatedTag(tag, around))
  )
    throw new Unclear("Its name is from somewhere else.");
  return node;
}

/** How an object is written in there: in the quotes that the tag doesn't use. */
export const styleIn = (text: string, at = -1) => ({
  ...styleOf(text),
  quote: text[at - 1] === "'" ? '"' : "'",
});

/** Names alone where that's enough, or with the code for a value. */
export const asProp = ([name, value]: [string, string]) =>
  value === "true" ? name : `:${name}="${value}"`;

/** Its `hover`, and the code that says it. */
export function hoverOf({ file, tag }: TagStart) {
  const at = givenAs(tag, "hover");
  if (at?.type === 6) {
    if (at.value?.content) throw new Unclear("It's a text.");
    return { at };
  }
  return at && { at, value: expressionIn(file, at) };
}

/** Changes its `hover` to this, from something else. */
export function hoverEdit(
  file: File,
  { at, value }: NonNullable<ReturnType<typeof hoverOf>>,
  next: boolean | object,
): Edit {
  const style = styleIn(file.text, value?.start);
  const said = print(next as never, style);
  if (value && !(next === true && value.type === "ObjectExpression"))
    return { start: value.start, end: value.end, text: said };
  return next
    ? { start: startOf(at), end: endOf(at), text: asProp(["hover", said]) }
    : takeOut(file, at);
}

// ---- The elements ----

/** Vue's own links, and Nuxt's around them. They hand on what's on them. */
const LINK = /^(Nuxt|Router)-?Link$/i;
const FROM = /^(vue-router|#components|#imports|#app(\/.*)?|nuxt\/app)$/;

const isOwnName = ({ tree }: File, tag: string) =>
  tree.body.some(
    (each) =>
      each.type === "ImportDeclaration" &&
      !FROM.test(each.source.value) &&
      each.specifiers.some(({ local }) => local.name === tag),
  );

/**
 * Whether a tag is that element. One of a library's component is when the
 * element has what's written on the tag, as that got there the same way.
 */
export function isElement(
  file: File,
  { tag, tagType, props }: Tag,
  name: string,
  attributes: Mark["attributes"],
) {
  if (tagType === PLAIN) return tag === name;
  if (tagType !== COMPONENT || tag === "component") return false;
  if (name === "a" && LINK.test(tag) && !isOwnName(file, tag))
    return !props.some(
      (prop) =>
        (prop.type === 6 ? prop.name : argOf(prop)?.content) === "custom",
    );
  return props.some(
    (prop) =>
      prop.type === 6 &&
      /^(id$|data-(?!(hover-)?sound$))/.test(prop.name) &&
      !!prop.value?.content &&
      attributes[prop.name] === prop.value.content,
  );
}

const nameOf = (key: Tree.Node) =>
  key.type === "Identifier"
    ? key.name
    : key.type === "StringLiteral"
      ? key.value
      : undefined;

const camel = (name: string) =>
  name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

/** Whether a component gives this tag what's put on it where it's used. */
export function isHandedOn(
  project: Project,
  file: File,
  tag: Tag,
  around: Tag[],
  names: string[],
) {
  let inherits = true;
  for (const { node } of within(file.tree as unknown as Node)) {
    const name = nameOf(node);
    // A prop of that name keeps it, wherever it's said.
    if (name && names.some((one) => one === name || camel(one) === name))
      return false;
    if (name !== "inheritAttrs") continue;
    inherits = false;
  }
  if (!inherits && !isOff(file)) return false;
  const { children } = templateOf(project, file.path, file.text);
  const bound = [...tagsIn(children)].filter(({ tag }) =>
    tag.props.some(
      (prop) =>
        prop.type === 7 &&
        prop.name === "bind" &&
        !prop.arg &&
        expOf(prop)?.content.trim() === "$attrs",
    ),
  );
  if (isRepeatedTag(tag, around)) return false;
  const isRoot = children.length === 1 && startOf(children[0]) === startOf(tag);
  const gets = inherits && children.length === 1;
  if (!bound.length) return gets && isRoot;
  return (
    bound.length === 1 &&
    startOf(bound[0].tag) === startOf(tag) &&
    // Or what's around it has it as well.
    (!gets || isRoot) &&
    // Which of the two wins depends on which comes first.
    !tag.props.some((prop) =>
      names.includes(
        (prop.type === 6 ? prop.name : argOf(prop)?.content) ?? "",
      ),
    )
  );
}

/** Whether all it says about `inheritAttrs` is a plain false. */
function isOff({ tree }: File) {
  const all = [...within(tree as unknown as Node)];
  const said = all.filter(({ node }) => nameOf(node) === "inheritAttrs");
  return (
    said.length === 1 &&
    all.some(
      ({ node }) =>
        node.type === "ObjectProperty" &&
        node.key === said[0].node &&
        !node.computed &&
        node.value.type === "BooleanLiteral" &&
        !node.value.value,
    )
  );
}

/** Puts these on a tag, or takes them out where there's no value. */
export function soundEdits(
  file: File,
  tag: Tag,
  wanted: [name: string, value: string | undefined][],
): Edit[] {
  return wanted.map(([name, value]) => {
    const there = givenAs(tag, name) ?? givenAs(tag, camel(name));
    if (!there) {
      if (value === undefined) throw new Unclear("It isn't there.");
      return putIn(file, tag, [`${name}="${value}"`]);
    }
    if (there.type === 7 || !there.value)
      throw new Unclear("It's worked out there.");
    // The page would have it, so something keeps it from getting there.
    if (there.value.content === value) throw new Unclear("It's there.");
    if (value === undefined) return takeOut(file, there);
    const { loc } = there.value;
    return { start: startOf({ loc }), end: endOf({ loc }), text: `"${value}"` };
  });
}

const SAME = /^(id|type|role|title|name|href|alt|placeholder|(aria|data)-.+)$/;

/** Whether an element on the page can be from a tag, by what's written on it. */
export const fitsTag = (tag: Tag, attributes: Mark["attributes"]) =>
  tag.props.every((prop) => {
    if (prop.type !== 6) return true;
    const { name } = prop;
    const value = prop.value?.content ?? "";
    if (name === "class") {
      const has = (attributes.class ?? "").split(/\s+/);
      return value.split(/\s+/).every((one) => !one || has.includes(one));
    }
    return (
      name === "data-sound" ||
      name === "data-hover-sound" ||
      !SAME.test(name) ||
      attributes[name] === value
    );
  });
