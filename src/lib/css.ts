import type { Easing } from "./design";

// Reads CSS: its rules, and what their values come to.
//
// On the server the text comes from strangers' pages, so nothing here may take
// longer than the text is long: it's read in one pass, and patterns only run
// on values short enough not to matter.

/** The longest value worth reading. Longer ones are pictures and fonts. */
export const LONGEST = 1000;

/** How much of the selectors around nested rules is read, all together. */
const NESTED = 20_000_000;

/** The window a page is read for: a laptop's. */
const WIDTH = 1440;
/** What's inside a container query is rarely as wide as the window. */
const INSIDE = 800;

const KEYWORDS: Record<string, Easing> = {
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
  linear: [0, 0, 1, 1],
};

/** Each length in a value, in pixels. */
export function lengths(value: string) {
  return [
    ...value.matchAll(
      /(?<![\w.#-])(-?(?:\d{1,12}(?:\.\d{1,20})?|\.\d{1,20}))(?:e[+-]?\d{1,2})?(px|rem|em)\b/g,
    ),
  ].map(([, number, unit]) => Number(number) * (unit === "px" ? 1 : 16));
}

/** Each time in a value, in milliseconds. */
export function times(value: string) {
  return [
    ...value.matchAll(
      /(?<![\w.#-])((?:\d{1,5}(?:\.\d{1,20})?|\.\d{1,20}))(ms|s)\b/g,
    ),
  ].map(([, number, unit]) => Number(number) * (unit === "s" ? 1000 : 1));
}

export function curves(value: string): Easing[] {
  const found = [...value.matchAll(/cubic-bezier\(([^)]+)\)/g)].flatMap(
    ([, inner]) => {
      const [x1, y1, x2, y2, extra] = inner.split(",").map(Number);
      const fine = [x1, y1, x2, y2].every(Number.isFinite);
      const inside = x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1;
      return fine && inside && extra === undefined
        ? [[x1, y1, x2, y2] as const]
        : [];
    },
  );
  if (found.length) return found;
  const word = value.match(
    /(?<![\w-])(ease-in-out|ease-in|ease-out|ease|linear)(?![\w-(])/,
  );
  return word ? [KEYWORDS[word[1]]] : [];
}

/** How solid a colour is, 0 to 1. */
function alpha(value: string) {
  if (/^transparent\b/i.test(value)) return 0;
  const hex = value.match(/^#([\da-f]{3,8})\b/i)?.[1];
  if (hex?.length === 4) return parseInt(hex[3], 16) / 15;
  if (hex?.length === 8) return parseInt(hex.slice(6), 16) / 255;
  // After a slash, or fourth in the older way with commas.
  const written =
    value.match(/^[a-z]+\([^()/]*\/\s*([\d.]+%?)\s*\)/i)?.[1] ??
    value.match(/^(?:rgb|hsl)a?\((?:[^(),]+,){3}\s*([\d.]+%?)\s*\)/i)?.[1];
  if (!written) return 1;
  return parseFloat(written) / (written.endsWith("%") ? 100 : 1);
}

/** Whether a background can be seen at all. */
export const visible = (value: string | undefined) =>
  !!value &&
  !/^(?:none|inherit|initial|unset|revert|0\b)/i.test(value) &&
  alpha(value) > 0;

/** How light a colour looks, 0 to 1. Nothing for one you can see through. */
export function lightness(value: string): number | undefined {
  // light-dark(#fff, #000): a page is light until the device says otherwise.
  const both = value.match(/^light-dark\((.*)\)$/);
  if (both) return lightness(parts(both[1])[0]);
  if (alpha(value) < 0.5) return undefined;
  if (/^white\b/i.test(value)) return 1;
  if (/^black\b/i.test(value)) return 0;
  const ok = value.match(/^okl(?:ch|ab)\(\s*([\d.]+)(%?)/i);
  if (ok) return Number(ok[1]) / (ok[2] ? 100 : 1);
  const lab = value.match(/^(?:lab|lch)\(\s*([\d.]+)/i);
  if (lab) return Number(lab[1]) / 100;
  const hsl = value.match(
    /^(?:hsla?\()?\s*[\d.]+(?:deg)?[\s,]+[\d.]+%[\s,]+([\d.]+)%/i,
  );
  if (hsl) return Number(hsl[1]) / 100;
  let rgb: number[] | undefined;
  const hex = value.match(/^#([\da-f]{3,8})\b/i)?.[1];
  if (hex)
    rgb = (hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex)
      .match(/../g)!
      .slice(0, 3)
      .map((pair) => parseInt(pair, 16));
  else if (/^rgb/i.test(value)) {
    const [r, g, b] = value.match(/[\d.]+/g)?.map(Number) ?? [];
    if (b !== undefined) rgb = [r, g, b];
  }
  if (!rgb) return undefined;
  return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
}

/** Splits at a character, but not where it's inside brackets. */
export function parts(text: string, at = ",") {
  const found: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === "(" || text[i] === "[") depth++;
    else if (text[i] === ")" || text[i] === "]") depth = Math.max(depth - 1, 0);
    else if (text[i] === at && !depth) {
      found.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  found.push(text.slice(from).trim());
  return found.filter(Boolean);
}

/** Where the bracket opened just before `from` closes. */
function closing(text: string, from: number) {
  let depth = 1;
  for (let i = from; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && !--depth) return i;
  }
  return -1;
}

/** One sum without brackets: 2 * 0.25rem - 1px. */
function sum(text: string) {
  let total = 0;
  let unit = "";
  // Plus and minus only count with spaces around them.
  const terms = text.trim().split(/\s+([+-])\s+/);
  for (let i = 0; i < terms.length; i += 2) {
    let value = 1;
    for (const [, by, number, of] of `*${terms[i]}`.matchAll(
      /([*/])\s*(-?(?:infinity|[\d.]+(?:e[+-]?\d+)?))([a-z%]*)/gi,
    )) {
      const amount = /infinity/i.test(number) ? 1e6 : Number(number);
      // As the page's own text is: 16 pixels.
      const scale = /^r?em$/.test(of) ? 16 : 1;
      value = by === "*" ? value * amount * scale : value / amount;
      if (of) unit = scale === 1 ? of : "px";
    }
    total += terms[i - 1] === "-" ? -value : value;
  }
  if (!Number.isFinite(total)) return "";
  const most = Math.min(Math.max(total, -1e6), 1e6);
  return `${Number(most.toFixed(4))}${unit}`;
}

/** A value with its variables filled in and its sums done. */
export function resolve(
  value: string,
  variable: (name: string) => string | undefined,
) {
  // Variables made of variables can grow without end.
  for (let i = 0; i < 60 && value.length <= LONGEST; i++) {
    // The last one has no others inside it.
    const start = value.lastIndexOf("var(");
    if (start < 0) break;
    const end = closing(value, start + 4);
    if (end < 0) return "";
    const inner = value.slice(start + 4, end);
    const comma = inner.indexOf(",");
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const own = variable(name);
    const filled =
      own !== undefined && own !== "initial"
        ? own
        : comma < 0
          ? ""
          : inner.slice(comma + 1).trim();
    value = value.slice(0, start) + filled + value.slice(end + 1);
  }
  if (value.length > LONGEST || value.includes("var(")) return "";
  for (let i = 0; i < 20; i++) {
    const start = value.lastIndexOf("calc(");
    if (start < 0) break;
    const end = closing(value, start + 5);
    if (end < 0) return "";
    const inner = value.slice(start + 5, end);
    const open = inner.lastIndexOf("(");
    const shut = open < 0 ? -1 : inner.indexOf(")", open);
    // Brackets first. Anything but a sum in them can't be worked out here.
    if (open >= 0 && (shut < 0 || /[\w-]$/.test(inner.slice(0, open))))
      return "";
    value =
      open < 0
        ? value.slice(0, start) + sum(inner) + value.slice(end + 1)
        : `${value.slice(0, start)}calc(${inner.slice(0, open)}${sum(
            inner.slice(open + 1, shut),
          )}${inner.slice(shut + 1)})${value.slice(end + 1)}`;
  }
  return value.trim();
}

function withoutComments(css: string) {
  const kept: string[] = [];
  let from = 0;
  for (;;) {
    const start = css.indexOf("/*", from);
    const end = start < 0 ? -1 : css.indexOf("*/", start + 2);
    kept.push(css.slice(from, start < 0 ? undefined : start));
    if (end < 0) return kept.join(" ");
    from = end + 2;
  }
}

export interface Rule {
  selector: string;
  /** Only for people whose device is set to dark. */
  dark: boolean;
  /** Not in use: for paper, another size of window, less motion. */
  off: boolean;
  /** Its cascade layer. What's in none comes last, and wins. */
  layer: number;
  declarations: [property: string, value: string][];
}

/** Whether a media or container query holds, going by its size mostly. */
function holds(query: string, width: number) {
  return parts(query).some((part) => {
    if (
      /\bprint\b|\bspeech\b|reduced-motion:\s*reduce|reduced-transparency:\s*reduce|hover:\s*none|pointer:\s*(?:coarse|none)|forced-colors:\s*active|contrast:\s*more|orientation:\s*portrait/.test(
        part,
      )
    )
      return /^not\b/.test(part);
    let fits = true;
    for (const [, side, number, unit] of part.matchAll(
      /(min-width:|max-width:|width\s*>=?|width\s*<=?)\s*([\d.]{1,12})(px|rem|em)/g,
    )) {
      const size = Number(number) * (unit === "px" ? 1 : 16);
      if (/min|>/.test(side) ? width < size : width > size) fits = false;
    }
    return /^not\b/.test(part) ? !fits : fits;
  });
}

/** Every rule, wherever it's nested. */
export function rulesOf(text: string) {
  const css = withoutComments(text);
  const rules: Rule[] = [];
  const open: Rule[] = [];
  const layers = new Map<string, number>();
  const layerOf = (name: string) => {
    if (!layers.has(name)) layers.set(name, layers.size);
    return layers.get(name)!;
  };
  let from = 0;
  let depth = 0;
  let nested = 0;
  const declare = (end: number) => {
    const rule = open.at(-1);
    if (end - from > LONGEST) return;
    if (!rule || css.startsWith("@", from)) {
      // @layer base, components; only says which comes first.
      const names = css.slice(from, end).match(/^\s*@layer\s+([^{]+)$/)?.[1];
      if (names) for (const name of parts(names)) layerOf(name.split(".")[0]);
      return;
    }
    // Only looks as far as the end: the next colon can be a whole file away.
    const written = css.slice(from, end);
    const colon = written.indexOf(":");
    if (colon < 0) return;
    rule.declarations.push([
      written.slice(0, colon).trim(),
      written.slice(colon + 1).trim(),
    ]);
  };
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === "\\") i++;
    else if (c === '"' || c === "'") {
      // A string that isn't closed ends with its line.
      while (++i < css.length && css[i] !== c && css[i] !== "\n")
        if (css[i] === "\\") i++;
    } else if (c === "(") depth++;
    else if (c === ")") depth = Math.max(depth - 1, 0);
    else if (c === ";" && !depth) {
      declare(i);
      from = i + 1;
    } else if (c === "{") {
      const written = css.slice(from, Math.min(i, from + LONGEST)).trim();
      const above = open.at(-1);
      const outer = above?.selector ?? "";
      const rule: Rule = {
        selector: outer,
        dark: above?.dark ?? false,
        off: above?.off ?? false,
        layer: above?.layer ?? Infinity,
        declarations: [],
      };
      if (written.startsWith("@")) {
        // @media and friends inside a rule are still about that rule.
        const [, name, query] = written.match(/^@([\w-]+)\s*([^]*)$/) ?? [];
        if (name === "layer")
          rule.layer = layerOf(query.split(".")[0] || `#${i}`);
        else if (name === "media") {
          if (/prefers-color-scheme:\s*dark/.test(query)) rule.dark = true;
          if (!holds(query, WIDTH)) rule.off = true;
        } else if (name === "container") {
          if (!holds(query, INSIDE)) rule.off = true;
        } else if (name === "supports") {
          if (/^not\b/.test(query)) rule.off = true;
        } else if (name !== "scope") rule.off = true;
      } else {
        // Each & and comma repeats all of what's around it.
        nested += outer.length * written.split(/[&,]/).length;
        if (nested > NESTED) return rules;
        const all = parts(outer).length > 1 ? `:is(${outer})` : outer;
        const whole = written.includes("&")
          ? written.replace(/&/g, () => all)
          : outer
            ? parts(written)
                .map((part) => `${all} ${part}`)
                .join(",")
            : written;
        rule.selector = whole.slice(0, LONGEST);
      }
      rules.push(rule);
      open.push(rule);
      from = i + 1;
      depth = 0;
    } else if (c === "}") {
      declare(i);
      open.pop();
      from = i + 1;
      depth = 0;
    }
    // What an open bracket or a missing brace leaves behind.
    if (i - from > 100_000) from = i;
  }
  declare(css.length);
  return rules;
}
