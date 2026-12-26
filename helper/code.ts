import { parse, parseExpression } from "@babel/parser";
import type * as Tree from "@babel/types";

// Reads and changes code without touching anything else in it. It only ever
// puts text in at an exact place, so formatting and comments stay.

export type Node = Tree.Node & { start: number; end: number };

/** Text to put in the place of what's there. */
export interface Edit {
  start: number;
  end: number;
  text: string;
}

/** Said when something isn't written in a way this can be sure about. */
export class Unclear extends Error {}

/** Said when a file isn't code, most likely as there's an error in it. */
export class Broken extends Unclear {
  constructor(readonly file: string) {
    super("It can't be read.");
  }
}

const unclear = (what: string): never => {
  throw new Unclear(what);
};

/** Only the scripts of a Vue or Svelte file, with all else as spaces. */
function scriptsIn(text: string) {
  let isTyped = false;
  let code = "";
  let at = 0;
  const blank = (part: string) => part.replace(/[^\n]/g, " ");
  // Not the word in a comment in the markup.
  const bare = text.replace(/<!--[^]*?-->/g, blank);
  for (const { 0: whole, 1: tag, 2: body, index } of bare.matchAll(
    /(<script\b[^>]*>)([^]*?)<\/script\s*>/g,
  )) {
    if (/\blang\s*=\s*["']?tsx?\b/.test(tag)) isTyped = true;
    const start = index + tag.length;
    code +=
      blank(text.slice(at, start)) + text.slice(start, start + body.length);
    at = start + body.length;
    code += blank(whole.slice(tag.length + body.length));
    at = index + whole.length;
  }
  return { code: code + blank(text.slice(at)), isTyped };
}

export function read(file: string, text: string): Tree.Program {
  const mixed = /\.(vue|svelte)$/.test(file);
  const { code, isTyped } = mixed
    ? scriptsIn(text)
    : { code: text, isTyped: /\.[cm]?tsx?$/.test(file) };
  try {
    return parse(code, {
      sourceType: "module",
      allowReturnOutsideFunction: true,
      plugins: [
        ...(isTyped ? (["typescript"] as const) : []),
        ...(/\.[cm]?ts$/.test(file) ? [] : (["jsx"] as const)),
        "decorators",
      ],
    }).program;
  } catch {
    throw new Broken(file);
  }
}

/** A piece of code from inside a template, with places in the whole file. */
export function readExpression(code: string, at: number, isTyped: boolean) {
  try {
    return plain(
      parseExpression(" ".repeat(at) + code, {
        plugins: isTyped ? ["typescript"] : [],
      }),
    );
  } catch {
    return unclear("Not an expression.");
  }
}

/** Every node in it, with the ones around it, the nearest last. */
export function* within(
  node: Node,
  around: Node[] = [],
): Generator<{ node: Node; around: Node[] }> {
  yield { node, around };
  const inner = [...around, node];
  for (const [key, value] of Object.entries(node)) {
    if (/Comments$|^(loc|extra|errors)$/.test(key)) continue;
    for (const child of Array.isArray(value) ? value : [value])
      if (child && typeof child.type === "string") yield* within(child, inner);
  }
}

// ---- Values ----

type Value = string | number | boolean | { [key: string]: Value };
type Values = { [key: string]: Value };

/** Past what only TypeScript sees. */
export function plain(node: Tree.Node): Node {
  while (
    node.type === "TSAsExpression" ||
    node.type === "TSSatisfiesExpression" ||
    node.type === "TSNonNullExpression" ||
    node.type === "ParenthesizedExpression"
  )
    node = node.expression;
  return node as Node;
}

const isValues = (value: Value | undefined): value is Values =>
  typeof value === "object";

function keyOf(property: Tree.Node) {
  if (property.type !== "ObjectProperty" || property.computed)
    return unclear("Not a plain property.");
  const { key } = property;
  if (key.type === "Identifier") return key.name;
  if (key.type === "StringLiteral") return key.value;
  return unclear("Not a plain name.");
}

/** What it comes to, if it's all written there. */
export function valueOf(from: Tree.Node): Value {
  const node = plain(from);
  switch (node.type) {
    case "StringLiteral":
    case "NumericLiteral":
    case "BooleanLiteral":
      return node.value;
    case "UnaryExpression": {
      const value = valueOf(node.argument);
      if (typeof value === "number" && "+-".includes(node.operator))
        return node.operator === "-" ? -value : value;
      return unclear("Worked out.");
    }
    case "ObjectExpression": {
      const values: Values = {};
      for (const property of node.properties) {
        const key = keyOf(property);
        if (Object.hasOwn(values, key) || key === "__proto__")
          return unclear("It's there twice.");
        values[key] = valueOf((property as Tree.ObjectProperty).value);
      }
      return values;
    }
    default:
      return unclear("Worked out.");
  }
}

/** Whether two come to the same, in whatever order. */
export function same(a: Value | undefined, b: Value | undefined): boolean {
  if (!isValues(a) || !isValues(b)) return a === b;
  const keys = Object.keys({ ...a, ...b });
  return keys.every(
    (key) =>
      Object.hasOwn(a, key) && Object.hasOwn(b, key) && same(a[key], b[key]),
  );
}

// ---- Writing ----

export interface Style {
  quote: string;
  semi: string;
  /** One step in. */
  indent: string;
}

/** How a file is written, from what's in it. */
export function styleOf(text: string): Style {
  const imports = text.match(/^\s*import\b[^'"\n]*['"][^'"\n]*['"];?/gm) ?? [];
  const [, indent = "  "] = text.match(/^(\t| {2,8})\S/m) ?? [];
  return {
    quote: imports[0]?.includes("'") ? "'" : '"',
    semi: imports[0] && !imports[0].trim().endsWith(";") ? "" : ";",
    indent: indent === "\t" ? "\t" : " ".repeat(Math.min(indent.length, 4)),
  };
}

const WIDTH = 80;

const keyText = (key: string, { quote }: Style) =>
  /^[A-Za-z_$][\w$]*$/.test(key) ? key : quoted(key, quote);

/** A string as code, with nothing in it that could end it. */
function quoted(text: string, quote: string) {
  const inside = JSON.stringify(text).slice(1, -1);
  return quote === "'"
    ? `'${inside.replaceAll('\\"', '"').replaceAll("'", "\\'")}'`
    : `"${inside}"`;
}

/** A value as code: on one line while it fits. */
export function print(
  value: Value,
  style: Style,
  before = "",
  used = 0,
): string {
  if (typeof value === "string") return quoted(value, style.quote);
  if (!isValues(value)) return String(value);
  const entries = Object.entries(value);
  if (!entries.length) return "{}";
  const short = `{ ${entries
    .map(([key, value]) => `${keyText(key, style)}: ${print(value, style)}`)
    .join(", ")} }`;
  if (!short.includes("\n") && before.length + used + short.length < WIDTH)
    return short;
  return tall(value, style, before);
}

/** The same with a line for each. */
export function tall(value: Values, style: Style, before = "") {
  const inner = before + style.indent;
  const lines = Object.entries(value).map(([key, value]) => {
    const name = `${keyText(key, style)}: `;
    return `${inner}${name}${print(value, style, inner, name.length + 1)},\n`;
  });
  return `{\n${lines.join("")}${before}}`;
}

const lineStart = (text: string, at: number) =>
  text.lastIndexOf("\n", at - 1) + 1;
const indentAt = (text: string, at: number) =>
  text.slice(lineStart(text, at)).match(/^[ \t]*/)?.[0] ?? "";

/** What to change in an object for it to come to these values. */
export function toBecome(
  text: string,
  object: Node,
  next: Values,
  style: Style,
): Edit[] {
  const node = plain(object) as Tree.ObjectExpression & Node;
  if (node.type !== "ObjectExpression") return unclear("Not an object.");
  const now = valueOf(node) as Values;
  if (same(now, next)) return [];
  const properties = node.properties as (Tree.ObjectProperty & Node)[];
  const before = indentAt(text, node.start);
  const whole = text.slice(node.start, node.end);
  const isTall = /^\{[^\S\n]*(\/\/[^\n]*)?\n/.test(whole);
  const added = Object.keys(next).filter((key) => !Object.hasOwn(now, key));
  const rewrite = (): Edit[] => [
    {
      start: node.start,
      end: node.end,
      text: print(
        next,
        style,
        before,
        node.start - lineStart(text, node.start),
      ),
    },
  ];
  if (!properties.length) {
    if (/\/[/*]/.test(whole)) return unclear("Only a comment in it.");
    return rewrite();
  }

  const edits: Edit[] = [];
  const kept = properties.filter((property) =>
    Object.hasOwn(next, keyOf(property)),
  );
  properties.forEach((property, i) => {
    const key = keyOf(property);
    if (Object.hasOwn(next, key)) {
      const value = plain(property.value);
      const to = next[key];
      if (same(now[key], to)) return;
      if (isValues(now[key]) && isValues(to))
        return edits.push(...toBecome(text, value, to, style));
      return edits.push({
        start: value.start,
        end: value.end,
        text: print(to, style, indentAt(text, property.start)),
      });
    }
    // Taken out, with its line if nothing else is on it.
    const [comma] = text.slice(property.end).match(/^\s*,/) ?? [""];
    let end = property.end + comma.length;
    let start = property.start;
    const isAlone = !text.slice(lineStart(text, start), start).trim();
    const [rest] = text.slice(end).match(/^[ \t]*(\n|$)/) ?? [];
    if (isAlone && rest !== undefined) {
      start = lineStart(text, start);
      end += rest.length;
    } else if (i + 1 < properties.length) {
      if (!text.slice(end, properties[i + 1].start).trim())
        end = properties[i + 1].start;
    } else if (kept.length) {
      const last = kept.at(-1)!;
      // The comma before it goes too, unless something was said there.
      if (/^\s*,\s*$/.test(text.slice(last.end, start))) start = last.end;
    }
    edits.push({ start, end, text: "" });
  });

  if (added.length) {
    const last = properties.at(-1)!;
    const said = (key: string, inner: string) => {
      const name = `${keyText(key, style)}: `;
      return name + print(next[key], style, inner, name.length + 1);
    };
    const hasComma = /^\s*,/.test(text.slice(last.end));
    if (isTall) {
      const inner = indentAt(text, properties[0].start);
      const close = node.end - 1;
      const line = lineStart(text, close);
      if (text.slice(line, close).trim()) return unclear("Oddly laid out.");
      if (!hasComma && kept.includes(last))
        edits.push({ start: last.end, end: last.end, text: "," });
      edits.push({
        start: line,
        end: line,
        text: added.map((key) => `${inner}${said(key, inner)},\n`).join(""),
      });
    } else if (/\/[/*]/.test(whole)) {
      return unclear("A comment inside one line.");
    } else {
      // All of it on one line, so writing it again loses nothing.
      return rewrite();
    }
  }
  if (!kept.length && !added.length && !/\/[/*]/.test(whole)) return rewrite();
  return edits;
}

const endingsOf = (text: string) => (added: string) =>
  text.includes("\r\n") ? added.replace(/\r?\n/g, "\r\n") : added;

/** Where a place in the text is after these, if it's still there. */
export function moved(text: string, edits: Edit[], place: number) {
  const asIn = endingsOf(text);
  let by = 0;
  for (const { start, end, text } of edits) {
    if (start > place) continue;
    if (end > place) return undefined;
    by += asIn(text).length - (end - start);
  }
  return place + by;
}

/** The text with all of these put in. */
export function withEdits(text: string, edits: Edit[]) {
  let made = text;
  let from = Infinity;
  const asIn = endingsOf(text);
  const last = edits
    .map((edit, i) => ({ ...edit, i }))
    .sort((a, b) => b.start - a.start || b.end - a.end || b.i - a.i);
  for (const { start, end, text } of last) {
    if (end > from) unclear("Two changes in one place.");
    made = made.slice(0, start) + asIn(text) + made.slice(end);
    from = start;
  }
  return made;
}
