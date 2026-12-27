import type * as Tree from "@babel/types";
import type { Mark } from "@/lib/studio/saving";
import { styleOf, Unclear, within, type Node } from "./code";
import { objectFor, type File, type Project } from "./find";
import {
  inCode,
  putBefore,
  wordsFrom,
  type Added,
  type Imported,
  type Start,
  type Tag,
} from "./markup";
import {
  afterName,
  argOf,
  COMPONENT,
  directive,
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
  type Tag as Written,
  type Template,
} from "./template";

// Markup in a .vue file's template: where `<Sounds />` has its changes, and
// which tags give an element what's written on them.

const putIn = (file: File, tag: Written, said: string[]) =>
  putBefore(file, afterName(tag), tag.props[0] && startOf(tag.props[0]), said);

const spanOf = (it: Attribute | Directive) => ({
  start: startOf(it),
  end: endOf(it),
});

/** What it has under a name, written out or bound. */
function givenAs(tag: Written, name: string) {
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

/** The code that it's given by a name, if that's there. */
function givenIn(
  { children, isSetup }: Template,
  file: File,
  start: number,
  name: string,
) {
  const found = [...tagsIn(children)].find(({ tag }) => startOf(tag) === start);
  if (!found) return undefined;
  const { tag, around } = found;
  const given = givenAs(tag, name);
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

/** How code is written in there: in the quotes that the tag doesn't use. */
const styleIn = (text: string, code?: Node) => ({
  ...styleOf(text),
  quote: code && text[code.start - 1] === "'" ? '"' : "'",
});

/** Names alone where that's enough, or with the code for a value. */
const asProp = ([name, value]: Added) =>
  value === "true" ? name : `:${name}="${value}"`;

/** my-card, for MyCard. */
const inTag = (name: string) => name.replace(/\B([A-Z])/g, "-$1").toLowerCase();

/** Every place in a template that starts Tonette, by what it's called. */
export function startsInTemplate(
  project: Project,
  file: File,
  { name: called, from }: Imported,
): Start[] {
  const template = templateOf(project, file.path, file.text);
  const read = (text: string) => templateOf(project, file.path, text);
  return [...tagsIn(template.children)]
    .filter(({ tag: { tag } }) => tag === called || tag === inTag(called))
    .map(({ tag }) => ({
      file,
      from,
      check: read,
      object(name) {
        const given = givenIn(template, file, startOf(tag), name);
        if (!given) return undefined;
        const object = objectFor(project, file, given);
        if (object.node !== given) return inCode(object);
        return {
          ...object,
          check: read,
          style: styleIn(file.text, given),
          isInTag: true,
          again: (text) =>
            givenIn(read(text), { ...file, text }, startOf(tag), name),
        };
      },
      find(name) {
        const at = givenAs(tag, name);
        if (at?.type === 6 && at.value?.content)
          throw new Unclear("It's a text.");
        return (
          at && {
            ...spanOf(at),
            ...(at.type === 7 && { code: expressionIn(file, at) }),
          }
        );
      },
      put: (added) => putIn(file, tag, added.map(asProp)),
      say: asProp,
      styleAt: (code) => styleIn(file.text, code),
      nameFor(name, other) {
        // What's imported is only there in the template with `setup`.
        if (!template.isSetup) throw new Unclear("No way to give it.");
        // A template can have a name that isn't in the script, like a prop.
        const isTaken = (it: string) =>
          new RegExp(`(?<![\\w$-])${it}(?![\\w$-])`).test(file.text);
        if (!isTaken(name)) return name;
        if (isTaken(other)) throw new Unclear("Both names are taken.");
        return other;
      },
    }));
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
function isElement(
  file: File,
  { tag, tagType, props }: Written,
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
function isHandedOn(
  project: Project,
  file: File,
  tag: Written,
  around: Written[],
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

/** All the words on it, or nothing for what comes from somewhere else. */
function partsOf(tag: Written): (string | undefined)[] {
  for (const prop of tag.props) {
    if (prop.type === 6 && prop.name === "aria-label")
      return [prop.value?.content];
    if (
      prop.type === 7 &&
      (/^(text|html)$/.test(prop.name) ||
        (prop.name === "bind" &&
          (!argOf(prop)?.isStatic || argOf(prop)!.content === "aria-label")))
    )
      return [undefined];
  }
  return tag.children.flatMap((child) => {
    if (child.type === 5) return undefined;
    if (child.type === 2) return child.content;
    if (child.type !== 1) return [];
    // A slot, or something that's only there at times, or several times.
    const isCertain =
      child.tagType <= COMPONENT &&
      !["if", "else-if", "else", "for"].some((name) => directive(child, name));
    return isCertain ? partsOf(child) : undefined;
  });
}

function findOn(tag: Written, name: string) {
  const there = givenAs(tag, name) ?? givenAs(tag, camel(name));
  if (!there) return undefined;
  if (there.type === 7 || !there.value) return spanOf(there);
  const { content, loc } = there.value;
  const text = { start: startOf({ loc }), end: endOf({ loc }), value: content };
  return { ...spanOf(there), text };
}

/** Every tag in a file's template. */
export function tagsInTemplate(project: Project, file: File): Tag[] {
  if (!file.path.endsWith(".vue")) throw new Unclear("Not a template.");
  const check = (text: string) => templateOf(project, file.path, text);
  return [...tagsIn(check(file.text).children)].map(({ tag, around }) => ({
    file,
    check,
    start: startOf(tag),
    // Only the helper's own marks say it all.
    isAt: ({ place, column, code }) =>
      !!code &&
      place.endsWith(`:${tag.loc.start.line}`) &&
      column === tag.loc.start.column,
    words: () => wordsFrom(partsOf(tag)),
    isRepeated: () => isRepeatedTag(tag, around),
    // A file is one component.
    isWithin: () => true,
    isElement: (name, attributes) => isElement(file, tag, name, attributes),
    isHandedOn: (names) => isHandedOn(project, file, tag, around, names),
    written: () =>
      tag.props.flatMap((prop): Added[] =>
        prop.type === 6 ? [[prop.name, prop.value?.content ?? ""]] : [],
      ),
    find: (name) => findOn(tag, name),
    put: (said) => putIn(file, tag, said),
  }));
}
