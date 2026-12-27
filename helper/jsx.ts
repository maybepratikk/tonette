import type * as Tree from "@babel/types";
import { plain, styleOf, Unclear, within, type Node } from "./code";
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
import { nameFor } from "./plan";

// Markup in React's code, and `start()` in any other.

type Opening = Tree.JSXOpeningElement & Node;
type Starting = Node & (Tree.JSXOpeningElement | Tree.CallExpression);

const putIn = (file: File, tag: Opening, said: string[]) =>
  putBefore(
    file,
    tag.typeParameters?.end ?? tag.name.end!,
    tag.attributes[0]?.start ?? undefined,
    said,
  );

// ---- <Sounds /> and start() ----

/** The code that it's given by a name, if that's there. */
function givenTo(node: Starting, name: string): Node | undefined {
  if (node.type === "JSXOpeningElement") {
    let found: Node | undefined;
    for (const attribute of node.attributes) {
      if (attribute.type !== "JSXAttribute")
        throw new Unclear("Its props come from somewhere else.");
      if (attribute.name.name !== name) continue;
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
    if (key.type === "Identifier" && key.name === name)
      return plain(property.value);
  }
}

/** What it's given by a name, once it's known that names are all it has. */
function findIn(node: Starting, name: string) {
  const all =
    node.type === "JSXOpeningElement"
      ? node.attributes
      : ((node.arguments[0] as Tree.ObjectExpression | undefined)?.properties ??
        []);
  const found = all.filter(
    (each) =>
      (each.type === "JSXAttribute" && each.name.name === name) ||
      (each.type === "ObjectProperty" &&
        (each.key.type === "StringLiteral"
          ? each.key.value
          : (each.key as Tree.Identifier).name) === name),
  ) as (Node & (Tree.JSXAttribute | Tree.ObjectProperty))[];
  if (!found.length) return undefined;
  const [{ start, end, type, value }] = found;
  if (found.length > 1) throw new Unclear("It's there twice.");
  if (type === "JSXAttribute" && !value) return { start, end };
  const code =
    value?.type === "JSXExpressionContainer" ? value.expression : value;
  if (!code || (type === "JSXAttribute" && code === value))
    throw new Unclear("It's worked out there.");
  return { start, end, code: code as Node };
}

const asAttribute = ([name, value]: Added) =>
  value === "true" ? name : `${name}={${value}}`;
const asOption = ([name, value]: Added) =>
  name === value ? name : `${name}: ${value}`;

/** Puts these in the options of `start()`. */
function putInCall(
  file: File,
  node: Node & Tree.CallExpression,
  said: string[],
) {
  const options = node.arguments[0] as Tree.ObjectExpression | undefined;
  const last = options?.properties.at(-1);
  if (options && last) {
    // Each as the first one is: on a line of its own, or not.
    const [first] = options.properties;
    const text = said
      .map((each) => putBefore(file, options.start! + 1, first.start!, [each]))
      .map(({ text }) => `,${text}`)
      .join("");
    return { start: last.end!, end: last.end!, text };
  }
  const [start, end] = options
    ? [options.start!, options.end!]
    : [node.end - 1, node.end - 1];
  return { start, end, text: `{ ${said.join(", ")} }` };
}

/** Every place in a file's code that starts Tonette. */
export const startsInCode = (
  project: Project,
  file: File,
  element?: Imported,
  call?: Imported,
): Start[] =>
  [...within(file.tree as unknown as Node)].flatMap(({ node }) => {
    const it =
      node.type === "JSXOpeningElement"
        ? { called: node.name, is: element, say: asAttribute }
        : node.type === "CallExpression"
          ? { called: node.callee, is: call, say: asOption }
          : undefined;
    if (
      !it?.is ||
      (it.called.type !== "JSXIdentifier" && it.called.type !== "Identifier") ||
      it.called.name !== it.is.name
    )
      return [];
    const start = node as Starting;
    const { say } = it;
    return {
      file,
      from: it.is.from,
      object(name) {
        const given = givenTo(start, name);
        return given && inCode(objectFor(project, file, given));
      },
      find: (name) => findIn(start, name),
      put: (added) =>
        start.type === "JSXOpeningElement"
          ? putIn(file, start, added.map(say))
          : putInCall(file, start, added.map(say)),
      say,
      styleAt: () => styleOf(file.text),
      nameFor: (name, other) => nameFor(file, name, other),
    };
  });

// ---- The elements ----

/** What a file calls Next.js's own link. */
const nextLinksIn = (file: File) =>
  file.tree.body.flatMap((each) =>
    each.type === "ImportDeclaration" && each.source.value === "next/link"
      ? each.specifiers
          .filter(({ type }) => type === "ImportDefaultSpecifier")
          .map(({ local }) => local.name)
      : [],
  );

/** Whether something on a tag can put words in it. */
const hasOwnWords = ({ openingElement }: Tree.JSXElement) =>
  openingElement.attributes.some(
    (each) =>
      each.type === "JSXSpreadAttribute" ||
      /^(children|dangerouslySetInnerHTML)$/.test(String(each.name.name)),
  );

/** All the words on it, or nothing for what comes from somewhere else. */
function partsOf(element: Tree.JSXElement): (string | undefined)[] {
  for (const each of element.openingElement.attributes)
    if (each.type === "JSXAttribute" && each.name.name === "aria-label")
      return [
        each.value?.type === "StringLiteral" ? each.value.value : undefined,
      ];
  return element.children.flatMap((child) => {
    if (child.type === "JSXText") return child.value;
    if (child.type === "JSXElement")
      return hasOwnWords(child) ? undefined : partsOf(child);
    const code =
      child.type === "JSXExpressionContainer" ? child.expression : undefined;
    if (code?.type === "JSXEmptyExpression") return [];
    return code?.type === "StringLiteral" ? code.value : undefined;
  });
}

/** Whether what's in a function can be there more than once. */
function isRepeated(around: Node[]) {
  return around.some((node, i) => {
    if (/^(For|While|DoWhile)/.test(node.type)) return true;
    if (!/^(Arrow)?FunctionExpression$/.test(node.type)) return false;
    const call = around[i - 1];
    // Given to a component that calls it with each of what it has.
    if (call?.type === "JSXExpressionContainer")
      return (node as Tree.ArrowFunctionExpression).params.length > 0;
    if (call?.type !== "CallExpression" || call.callee === node) return false;
    const { callee } = call;
    const name =
      callee.type === "Identifier"
        ? callee.name
        : callee.type === "MemberExpression" &&
            callee.property.type === "Identifier"
          ? callee.property.name
          : "";
    return !/^(memo|forwardRef|observer|useMemo|useCallback)$/.test(name);
  });
}

const isFunction = (node: Node): node is Node & Tree.Function =>
  /^(Arrow)?Function(Declaration|Expression)$/.test(node.type);

/** Whether a component got this from whoever uses it: `props`, or `...rest`. */
function isGiven(name: string, around: Node[], attributes: string[]) {
  const [props] = (around.findLast(isFunction) as Tree.Function | undefined)
    ?.params ?? [undefined];
  if (props?.type === "Identifier") return props.name === name;
  if (props?.type !== "ObjectPattern") return false;
  const rest = props.properties.at(-1);
  return (
    rest?.type === "RestElement" &&
    rest.argument.type === "Identifier" &&
    rest.argument.name === name &&
    // Otherwise it stops there.
    !props.properties.some(
      (each) =>
        each.type === "ObjectProperty" &&
        each.key.type === "StringLiteral" &&
        attributes.includes(each.key.value),
    )
  );
}

/** Whether something else that's there with a tag gets the same as it. */
function isShared(file: File, tag: Opening, around: Node[], name: string) {
  const inside = around.findLast(isFunction);
  return [...within(file.tree as unknown as Node)].some((other) => {
    const { node } = other;
    if (
      node === tag ||
      node.type !== "JSXOpeningElement" ||
      other.around.findLast(isFunction) !== inside ||
      !node.attributes.some((each) => isSpread(each, name))
    )
      return false;
    // One or the other, if what's around both of them is a choice.
    const both = around.findLast((each) => other.around.includes(each))!;
    return /^JSX(Element|Fragment)$/.test(both.type);
  });
}

const isSpread = (each: Tree.Node, name: string) =>
  each.type === "JSXSpreadAttribute" &&
  each.argument.type === "Identifier" &&
  each.argument.name === name;

/** Whether a tag is that element: itself, or by `asChild ? Slot : "button"`. */
function isTag({ name }: Opening, around: Node[], tag: string, file: File) {
  if (name.type !== "JSXIdentifier") return false;
  if (tag === "a" && nextLinksIn(file).includes(name.name)) return true;
  if (/^[a-z]/.test(name.name)) return name.name === tag;
  const inside = around.findLast(isFunction);
  if (!inside) return false;
  for (const { node } of within(inside)) {
    if (
      node.type !== "VariableDeclarator" ||
      node.id.type !== "Identifier" ||
      node.id.name !== name.name ||
      !node.init
    )
      continue;
    const { init } = node;
    const either =
      init.type === "ConditionalExpression"
        ? [init.consequent, init.alternate]
        : [init];
    return either.some(
      (each) => each.type === "StringLiteral" && each.value === tag,
    );
  }
  return false;
}

/** Whether code is in the component that made the element. */
function isWithin(around: Node[], component: string | undefined) {
  const names = around.flatMap((node) =>
    (node.type === "FunctionDeclaration" ||
      node.type === "ClassDeclaration" ||
      node.type === "VariableDeclarator") &&
    node.id?.type === "Identifier"
      ? [node.id.name]
      : [],
  );
  return !component || !names.length || names.includes(component);
}

const isNamed = (each: Tree.Node, name: string) =>
  each.type === "JSXAttribute" && each.name.name === name;

/** What it has by a name, and that the page bears out. */
function findOn(
  node: Opening,
  name: string,
  attributes: Record<string, string>,
) {
  const all = node.attributes.filter((each) =>
    isNamed(each, name),
  ) as (Tree.JSXAttribute & Node)[];
  if (all.length > 1) throw new Unclear("It's there twice.");
  const [there] = all;
  const said =
    there?.value?.type === "StringLiteral"
      ? (there.value as Tree.StringLiteral & Node)
      : undefined;
  // What's spread after it wins, and is what the page has then. A page that has
  // none is only from before it was saved here.
  const shown = attributes[name];
  const later = node.attributes.slice(
    there ? node.attributes.indexOf(there) : 0,
  );
  if (
    shown !== undefined &&
    shown !== said?.value &&
    later.some(({ type }) => type === "JSXSpreadAttribute")
  )
    throw new Unclear("Its props come from somewhere else.");
  return there && { start: there.start, end: there.end, text: said };
}

/** Every tag in a file's code. */
export const tagsInCode = (_: Project, file: File): Tag[] =>
  [...within(file.tree as unknown as Node)].flatMap(({ node, around }) => {
    if (node.type !== "JSXOpeningElement") return [];
    return {
      file,
      start: node.start,
      // Several can be on a line, so it goes by what it's called as well.
      isAt: ({ place }, name) =>
        place.endsWith(`:${node.loc?.start.line}`) &&
        (name === undefined ||
          (node.name.type === "JSXIdentifier" &&
            (node.name.name === name ||
              // Next.js's link is a link too, and hands on what's put on it.
              (name === "a" && nextLinksIn(file).includes(node.name.name))))),
      words: () => wordsFrom(partsOf(around.at(-1) as Tree.JSXElement)),
      isRepeated: () => isRepeated(around),
      isWithin: (component) => isWithin(around, component),
      isElement: (name) => isTag(node, around, name, file),
      isHandedOn: (names) =>
        node.attributes.some(
          (each) =>
            each.type === "JSXSpreadAttribute" &&
            each.argument.type === "Identifier" &&
            isGiven(each.argument.name, around, names) &&
            !isShared(file, node, around, each.argument.name),
        ) &&
        !node.attributes.some((each) =>
          names.some((name) => isNamed(each, name)),
        ),
      written: () =>
        node.attributes.flatMap((each): Added[] =>
          each.type === "JSXAttribute" && each.value?.type === "StringLiteral"
            ? [
                [
                  each.name.name === "className"
                    ? "class"
                    : String(each.name.name),
                  each.value.value,
                ],
              ]
            : [],
        ),
      find: (name, attributes) => findOn(node, name, attributes),
      put: (said) => putIn(file, node, said),
    };
  });
