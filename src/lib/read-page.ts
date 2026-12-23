import { parts, resolve, type Rule } from "./css";

// Works out what a page's CSS comes to for the elements in its HTML, as a
// browser would: which rules match, and which of them win. Only for the few
// properties that say how an interface looks and moves.
//
// Both texts come from strangers, so every step has a limit: the HTML is read
// in one pass, and matching stops for good once it has taken too long.

const ELEMENTS = 20_000;
/** How many comparisons one page may take. */
const WORK = 4_000_000;

export interface Element {
  tag: string;
  classes: Set<string>;
  attributes: Map<string, string>;
  /** -1 for the outermost. */
  parent: number;
  /** How many elements are inside it. */
  inside: number;
  /** How many characters of text it has, with what's in it. */
  text: number;
}

const EMPTY =
  /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
/** What isn't HTML inside. */
const RAW = /^(script|style|textarea|title|template|noscript|iframe|svg)$/;

const plain = (text: string) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");

/** Every element of a page, each after the one it's in. */
export function elementsOf(html: string) {
  const elements: Element[] = [];
  // Turkish İ is the one letter that gets longer in lower case, which would
  // move everything after it.
  const lower = html.replaceAll("İ", "I").toLowerCase();
  const open: number[] = [];
  let at = 0;
  while (elements.length < ELEMENTS) {
    const start = html.indexOf("<", at);
    if (start < 0) break;
    if (open.length)
      elements[open.at(-1)!].text += html.slice(at, start).trim().length;
    if (html.startsWith("<!--", start)) {
      const end = html.indexOf("-->", start);
      if (end < 0) break;
      at = end + 3;
      continue;
    }
    const tag = lower
      .slice(start + 1, start + 40)
      .match(/^\/?[a-z][\w-]*/)?.[0];
    if (!tag) {
      at = start + 1;
      continue;
    }
    // The end of the tag, which isn't a > inside a value.
    let end = start + 1 + tag.length;
    const attributes = new Map<string, string>();
    while (end < html.length && html[end] !== ">") {
      if (/[\s/]/.test(html[end])) {
        end++;
        continue;
      }
      const from = end;
      while (end < html.length && !/[\s=>/]/.test(html[end])) end++;
      const name = lower.slice(from, Math.min(end, from + 100));
      let value = "";
      if (html[end] === "=") {
        const quote = html[++end];
        if (quote === '"' || quote === "'") {
          const shut = html.indexOf(quote, end + 1);
          if (shut < 0) {
            end = html.length;
            break;
          }
          value = html.slice(end + 1, Math.min(shut, end + 5000));
          end = shut + 1;
        } else {
          const from = end;
          while (end < html.length && !/[\s>]/.test(html[end])) end++;
          value = html.slice(from, Math.min(end, from + 5000));
        }
      } else if (end === from) end++;
      if (name && !attributes.has(name)) attributes.set(name, plain(value));
    }
    at = end + 1;
    if (tag[0] === "/") {
      const name = tag.slice(1);
      // Closes the nearest one of its kind, and what was left open in it.
      for (let i = open.length - 1; i >= Math.max(open.length - 50, 0); i--)
        if (elements[open[i]].tag === name) {
          for (const index of open.splice(i))
            elements[index].inside = elements.length - index - 1;
          break;
        }
      continue;
    }
    elements.push({
      tag,
      classes: new Set(attributes.get("class")?.split(/\s+/).filter(Boolean)),
      attributes,
      parent: open.at(-1) ?? -1,
      inside: 0,
      text: 0,
    });
    if (RAW.test(tag)) {
      const shut = lower.indexOf(`</${tag}`, at);
      if (shut < 0) break;
      at = shut;
    }
    if (!EMPTY.test(tag) && html[end - 1] !== "/")
      open.push(elements.length - 1);
  }
  for (const index of open)
    elements[index].inside = elements.length - index - 1;
  // Each comes after the one it's in, so this adds up from the inside out.
  for (let i = elements.length - 1; i > 0; i--)
    if (elements[i].parent >= 0)
      elements[elements[i].parent].text += elements[i].text;
  setTheme(elements, html);
  return elements;
}

/**
 * next-themes, which many sites use, only puts the theme on the page once it
 * runs. What it will put there is written where it's started.
 */
function setTheme(elements: Element[], html: string) {
  const root = elements.find(({ tag }) => tag === "html");
  const call = html.match(
    /\}\)\(("[\w-]{1,40}"|\[[^\]]{0,200}\]),"[^"]{0,100}","([^"]{0,40})",(?:null|void 0|"([^"]{0,40})"),\[[^\]]{0,1000}\],(\{[^}]{0,1000}\}|null|void 0)/,
  );
  if (!root || !call) return;
  const [, kinds, usual, forced, names] = call;
  const chosen = forced ?? (usual === "system" ? "light" : usual);
  let theme = chosen;
  try {
    theme = JSON.parse(names)?.[chosen] ?? chosen;
  } catch {}
  for (const [, kind] of kinds.matchAll(/"([\w-]+)"/g))
    if (kind === "class") root.classes.add(theme);
    else root.attributes.set(kind, theme);
}

type Test = (index: number) => boolean;

interface Compound {
  /** How it's tied to the one before it: anywhere inside, or right inside. */
  child: boolean;
  tests: Test[];
  /** One class or tag it can't do without, to find it by. */
  key?: string;
}

interface Selector {
  compounds: Compound[];
  /** Ids, then classes, then tags. */
  weight: number;
}

/** Whether a selector is for an element's own box, at rest. */
const ELSEWHERE =
  /::|:(?:before|after|hover|focus|active|disabled|checked|visited|target|invalid|placeholder|open|popover|fullscreen)/;

/** Everything the page's CSS says about its elements. */
export class Page {
  private work = 0;
  private byKey = new Map<string, [Selector, Rule, number][]>();
  private everywhere: [Selector, Rule, number][] = [];
  private known = new Map<number, Map<string, string>>();

  constructor(
    readonly elements: Element[],
    rules: Rule[],
  ) {
    const used = new Set(["html"]);
    for (const { tag, classes, attributes } of elements) {
      used.add(tag);
      for (const name of attributes.keys()) used.add(`[${name}`);
      for (const name of classes) used.add(`.${name}`);
    }
    rules.forEach((rule, order) => {
      if (rule.off || rule.dark || !rule.declarations.length) return;
      if (!rule.declarations.some(([property]) => WANTED.test(property)))
        return;
      for (const part of parts(rule.selector)) {
        const selector = this.compile(part);
        const key = selector?.compounds.at(-1)?.key;
        if (!selector || (key && !used.has(key))) continue;
        const entry: [Selector, Rule, number] = [selector, rule, order];
        if (!key) this.everywhere.push(entry);
        else if (this.byKey.has(key)) this.byKey.get(key)!.push(entry);
        else this.byKey.set(key, [entry]);
      }
    });
  }

  /** Reads one selector. Null for one that isn't about a page at rest. */
  private compile(text: string, nesting = 0): Selector | null {
    if (nesting > 4) return null;
    const bare = text.replace(/:(?:not|has)\([^()]*\)/g, "");
    if (ELSEWHERE.test(bare)) return null;
    const { elements } = this;
    const compounds: Compound[] = [{ child: false, tests: [] }];
    let weight = 0;
    let i = 0;
    const word = () => {
      const from = i;
      while (i < text.length && /[\w\\-]|[^\0-\x7f]/.test(text[i]))
        i += text[i] === "\\" ? 2 : 1;
      // \32 xl is an escaped number: 2xl.
      return text
        .slice(from, i)
        .replace(/\\(?:([\da-f]{1,6})\s?|(.))/gi, (_, code, c) =>
          code
            ? String.fromCodePoint(Math.min(parseInt(code, 16), 0x10ffff))
            : c,
        );
    };
    while (i < text.length) {
      const c = text[i];
      const now = compounds.at(-1)!;
      if (/[\s>+~]/.test(c)) {
        let tie = " ";
        while (i < text.length && /[\s>+~]/.test(text[i]))
          if (/\S/.test(text[i++])) tie = text[i - 1];
        // What's beside an element isn't looked at.
        if (tie === "+" || tie === "~") return null;
        if (now.tests.length) compounds.push({ child: tie === ">", tests: [] });
      } else if (c === "*") {
        i++;
        now.tests.push(() => true);
      } else if (c === ".") {
        i++;
        const name = word();
        if (!name) return null;
        weight += 1000;
        now.key = `.${name}`;
        now.tests.push((index) => elements[index].classes.has(name));
      } else if (c === "#") {
        i++;
        const id = word();
        weight += 1_000_000;
        now.tests.push((index) => elements[index].attributes.get("id") === id);
      } else if (c === "[") {
        const end = text.indexOf("]", i);
        const test = text
          .slice(i + 1, end)
          .match(/^\s*([\w-]+)\s*(?:([~|^$*]?)=\s*["']?([^"']*)["']?.*)?$/);
        if (end < 0 || !test) return null;
        i = end + 1;
        weight += 1000;
        const [, name, how, wanted] = test;
        now.key ??= `[${name}`;
        now.tests.push((index) => {
          const value = elements[index].attributes.get(name);
          if (value === undefined || wanted === undefined)
            return value !== undefined;
          if (how === "~") return value.split(/\s+/).includes(wanted);
          if (how === "|")
            return value === wanted || value.startsWith(`${wanted}-`);
          if (how === "^") return value.startsWith(wanted);
          if (how === "$") return value.endsWith(wanted);
          if (how === "*") return value.includes(wanted);
          return value === wanted;
        });
      } else if (c === ":") {
        i++;
        const name = word();
        let inner = "";
        if (text[i] === "(") {
          let depth = 0;
          const from = i + 1;
          for (; i < text.length; i++) {
            if (text[i] === "\\") i++;
            else if (text[i] === "(") depth++;
            else if (text[i] === ")" && !--depth) break;
          }
          inner = text.slice(from, i++);
        }
        if (name === "root") {
          weight += 1000;
          now.key ??= "html";
          now.tests.push((index) => elements[index].tag === "html");
        } else if (name === "is" || name === "where" || name === "not") {
          const all = parts(inner);
          const options = all.flatMap(
            (part) => this.compile(part, nesting + 1) ?? [],
          );
          if (name === "not")
            now.tests.push(
              (index) => !options.some((option) => this.matches(index, option)),
            );
          else {
            if (!options.length) return null;
            now.tests.push((index) =>
              options.some((option) => this.matches(index, option)),
            );
          }
          if (name !== "where")
            weight += Math.max(0, ...options.map((option) => option.weight));
        } else if (name === "link" || name === "any-link") {
          weight += 1000;
          now.tests.push((index) => elements[index].attributes.has("href"));
        } else if (name !== "enabled") return null;
      } else {
        const tag = word().toLowerCase();
        if (!tag) return null;
        weight += 1;
        now.key ??= tag;
        now.tests.push((index) => elements[index].tag === tag);
      }
    }
    if (!compounds.at(-1)!.tests.length) return null;
    return { compounds, weight };
  }

  private matches(
    index: number,
    selector: Selector,
    at = selector.compounds.length - 1,
  ): boolean {
    if (this.work++ > WORK) return false;
    const { tests, child } = selector.compounds[at];
    if (!tests.every((test) => test(index))) return false;
    if (!at) return true;
    let above = this.elements[index].parent;
    for (; above >= 0; above = child ? -1 : this.elements[above].parent)
      if (this.matches(above, selector, at - 1)) return true;
    return false;
  }

  /** What the winning rules say, variables and all. */
  private declared(index: number) {
    const known = this.known.get(index);
    if (known) return known;
    const { tag, classes, attributes } = this.elements[index];
    const won = new Map<string, [value: string, rank: number[]]>();
    const declare = (property: string, value: string, rank: number[]) => {
      const important = /!\s*important/.test(value);
      if (important) {
        // Pages hold all movement still like this until they have loaded.
        if (/^transition/.test(property) && /^none/.test(value)) return;
        value = value.replace(/!\s*important/, "").trim();
        // Among important ones the first layer wins, not the last.
        rank = [1, -rank[1], rank[2], rank[3]];
      }
      for (const [name, part] of longhands(property, value)) {
        const other = won.get(name)?.[1];
        const differs = other?.findIndex((n, i) => n !== rank[i]) ?? -1;
        if (!other || differs < 0 || rank[differs] > other[differs])
          won.set(name, [part, rank]);
      }
    };
    const candidates = [
      ...this.everywhere,
      ...(this.byKey.get(tag) ?? []),
      ...[...classes].flatMap((name) => this.byKey.get(`.${name}`) ?? []),
      ...[...attributes.keys()].flatMap(
        (name) => this.byKey.get(`[${name}`) ?? [],
      ),
    ];
    for (const [selector, rule, order] of candidates) {
      if (this.work > WORK) break;
      if (this.matches(index, selector))
        for (const [property, value] of rule.declarations)
          if (WANTED.test(property))
            declare(property, value, [0, rule.layer, selector.weight, order]);
    }
    for (const part of parts(attributes.get("style") ?? "", ";")) {
      const colon = part.indexOf(":");
      if (colon > 0)
        declare(part.slice(0, colon).trim(), part.slice(colon + 1).trim(), [
          0,
          Infinity,
          Infinity,
          0,
        ]);
    }
    const values = new Map([...won].map(([name, [value]]) => [name, value]));
    this.known.set(index, values);
    return values;
  }

  /** What an element has for a property, or undefined if nothing says. */
  value(index: number, property: string) {
    const written = this.declared(index).get(property);
    return written === undefined
      ? undefined
      : resolve(written, (name) => {
          for (let i = index; i >= 0; i = this.elements[i].parent) {
            const value = this.declared(i).get(name);
            if (value !== undefined && value !== "inherit") return value;
          }
        });
  }

  /** Whether it's on the page, going by its CSS and that of what it's in. */
  shown(index: number) {
    for (let i = index; i >= 0; i = this.elements[i].parent)
      if (
        this.elements[i].attributes.has("hidden") ||
        /^none/.test(this.value(i, "display") ?? "") ||
        /^hidden/.test(this.value(i, "visibility") ?? "") ||
        /^0(\.0+)?%?$/.test(this.value(i, "opacity") ?? "")
      )
        return false;
    return true;
  }
}

const WANTED =
  /^(?:--.+|border(?:-(?:top|left|bottom|right|block|inline|width|style|radius|top-left-radius|start-start-radius))?|background(?:-color|-image)?|box-shadow|padding(?:-\w+)*|(?:row-|column-)?gap|transition(?:-duration|-timing-function|-property)?|display|visibility|opacity|color-scheme|(?:min-)?height|width)$/;

/** The parts a declaration sets, by the names they're asked for with. */
function longhands(property: string, value: string): [string, string][] {
  if (property.startsWith("--")) return [[property, value]];
  switch (property) {
    case "border-top-left-radius":
    case "border-start-start-radius":
      return [["border-radius", value]];
    case "background":
    case "background-color":
      return [["background", value]];
    case "background-image":
      return [["background-image", value]];
    case "border-top":
    case "border-width":
    case "border-block":
    case "border-inline":
      return [["border", value]];
    case "border-left":
    case "border-bottom":
    case "border-right":
    case "border-style":
      // One line under or beside something doesn't make it a box.
      return [];
    case "transition":
      return [
        ["transition-duration", value],
        ["transition-timing-function", value],
        ["transition-property", value],
      ];
    case "gap":
    case "column-gap":
    case "row-gap":
      return [["gap", value]];
    case "padding": {
      const sides = parts(value, " ");
      return [
        ["padding-top", sides[0] ?? ""],
        ["padding-left", sides[3] ?? sides[1] ?? sides[0] ?? ""],
      ];
    }
    case "padding-block":
    case "padding-block-start":
      return [["padding-top", parts(value, " ")[0] ?? ""]];
    case "padding-inline":
    case "padding-inline-start":
      return [["padding-left", parts(value, " ")[0] ?? ""]];
  }
  return [[property, value]];
}
