import { readFileSync } from "node:fs";
import { build } from "esbuild";

// A recorded page for the tests, as far as the panel looks at one. Everything
// is as big as everything else on it, and is shown.

const split = (list) => {
  const all = [""];
  let depth = 0;
  for (const char of list) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && !depth) all.push("");
    else all[all.length - 1] += char;
  }
  return all.map((one) => one.trim());
};
const PART =
  /([\w-]+|\*)|\[([\w-]+)(?:([~^]?)=("[^"]*"|[^\]]*))?\]|:not\((.*?)\)|(:[\w-]+)/y;

/** Whether an element is what a selector says, which has no spaces in it. */
function isIt(element, selector) {
  PART.lastIndex = 0;
  while (PART.lastIndex < selector.length) {
    const found = PART.exec(selector);
    if (!found) throw new Error(`Can't read ${selector}`);
    const [, tag, name, how, value, not, state] = found;
    if (state) return false;
    if (tag && tag !== "*" && tag !== element.localName) return false;
    if (not && element.matches(not)) return false;
    if (!name) continue;
    const its = element.getAttribute(name);
    if (its === null) return false;
    if (value === undefined) continue;
    const wanted = value.replace(/^"|"$/g, "");
    const isSame =
      how === "~"
        ? its.split(" ").includes(wanted)
        : how === "^"
          ? its.startsWith(wanted)
          : its === wanted;
    if (!isSame) return false;
  }
  return true;
}

export class Element {
  isConnected = true;
  parentElement = null;
  /** Elements and text. */
  has = [];
  constructor(localName, attributes) {
    this.localName = localName;
    this.given = new Map(Object.entries(attributes));
  }
  get children() {
    return this.has.filter((one) => one instanceof Element);
  }
  get attributes() {
    return [...this.given].map(([name, value]) => ({ name, value }));
  }
  get id() {
    return this.given.get("id") ?? "";
  }
  get classList() {
    return (this.given.get("class") ?? "").split(" ").filter(Boolean);
  }
  get previousElementSibling() {
    return this.beside(-1);
  }
  get nextElementSibling() {
    return this.beside(1);
  }
  beside(by) {
    const { children = [] } = this.parentElement ?? {};
    return children[children.indexOf(this) + by] ?? null;
  }
  getAttribute(name) {
    return this.given.get(name) ?? null;
  }
  hasAttribute(name) {
    return this.given.has(name);
  }
  matches(selector) {
    return split(selector).some((one) => isIt(this, one));
  }
  closest(selector) {
    if (this.matches(selector)) return this;
    return this.parentElement?.closest(selector) ?? null;
  }
  *inside() {
    for (const child of this.children) {
      yield child;
      yield* child.inside();
    }
  }
  querySelectorAll(selector) {
    return [...this.inside()].filter((one) => one.matches(selector));
  }
  contains(other) {
    return other === this || [...this.inside()].includes(other);
  }
  getBoundingClientRect() {
    return { width: 100, height: 30 };
  }
  checkVisibility() {
    return true;
  }
}

/** The text in it, in order. */
function* textIn(element) {
  for (const one of element.has)
    if (one instanceof Element) yield* textIn(one);
    else yield { data: one, parentElement: element };
}

/** The page of a recording by this name, as `document` and all. */
export function open(name) {
  const [, ...lines] = readFileSync(
    new URL(`${name}.jsonl`, import.meta.url),
    "utf8",
  )
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  const all = lines.map(({ element, attributes, code, list, name }) => {
    if (element) return new Element(element, attributes);
    if (list) return [];
    if (!code) return {};
    const made = () => {};
    Object.defineProperty(made, "name", { value: name });
    return Object.assign(made, { toString: () => code });
  });
  const get = (value) =>
    value === null || typeof value !== "object"
      ? value
      : "at" in value
        ? all[value.at]
        : Symbol.for(value.symbol);
  lines.forEach(({ list, has, is = {} }, i) => {
    const it = all[i];
    if (list) it.push(...list.map(get));
    for (const child of has ?? []) {
      it.has.push(get(child));
      if (typeof child === "object") get(child).parentElement = it;
    }
    const { symbols = {}, ...rest } = is;
    for (const [key, value] of Object.entries(rest))
      if (key !== "name" || typeof it !== "function") it[key] = get(value);
    for (const [key, value] of Object.entries(symbols))
      it[Symbol.for(key)] = get(value);
  });
  const [body] = all;
  Object.assign(globalThis, {
    document: {
      body,
      documentElement: null,
      createTreeWalker(from) {
        const texts = textIn(from);
        return {
          nextNode() {
            this.currentNode = texts.next().value;
            return !!this.currentNode;
          },
        };
      },
    },
    location: new URL("http://localhost:5173/"),
    innerWidth: 1000,
    innerHeight: 800,
    NodeFilter: { SHOW_TEXT: 4 },
    CSS: { escape: (text) => text },
    getComputedStyle: () => ({ cursor: "auto", display: "block" }),
    Element,
  });
  return body;
}

/** The one with these words on it, or its class. */
export function find(what) {
  const found = document.body
    .querySelectorAll("button, a, span, ul")
    .find(
      (one) =>
        [...textIn(one)].map(({ data }) => data).join("") === what ||
        one.classList.includes(what),
    );
  if (!found) throw new Error(`There's no ${what}`);
  return found;
}

let count = 0;
/** What these files of the panel have, as one, so that they share it all. */
export async function load(...files) {
  const { outputFiles } = await build({
    stdin: {
      contents: files.map((file) => `export * from "./${file}";`).join("\n"),
      resolveDir: "toolbar",
    },
    bundle: true,
    write: false,
    format: "esm",
    tsconfig: "tsconfig.json",
    define: { "process.env.NODE_ENV": '"development"' },
    jsx: "automatic",
    // Each time is a page that has just been loaded.
    footer: { js: `// ${count++}` },
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
  );
}
