import {
  curves,
  lengths,
  lightness,
  parts,
  resolve,
  rulesOf,
  times,
  visible,
  type Rule,
} from "./css";
import { easings, type Corner, type Design, type Easing } from "./design";
import { elementsOf, Page } from "./read-page";

// Finds a design in a page, or in CSS or design tokens on their own.
//
// In a page it looks at the buttons and cards themselves, as its CSS leaves
// them. Without one it goes by what the rules are called, and falls back to
// tokens with telling names. The text can be a stranger's: see css.ts.

type Weighted<T> = { value: T; weight: number };

/** Design tokens in JSON, as custom properties. */
function fromJson(text: string) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const lines: string[] = [];
  const walk = (value: unknown, path: string[]) => {
    if (Array.isArray(value)) {
      if (value.length === 4 && value.every((n) => typeof n === "number"))
        lines.push(`--${path.join("-")}: cubic-bezier(${value.join(",")})`);
    } else if (value && typeof value === "object") {
      const { value: number, unit } = value as Record<string, unknown>;
      if (typeof number === "number" && typeof unit === "string")
        return void lines.push(`--${path.join("-")}: ${number}${unit}`);
      for (const [key, inner] of Object.entries(value))
        walk(inner, /^\$?value$/.test(key) ? path : [...path, key]);
    } else if (typeof value === "string" || typeof value === "number") {
      lines.push(`--${path.join("-")}: ${value}`);
    }
  };
  walk(data, []);
  return `:root{${lines.join(";")}}`;
}

/** The value half the weight is under. */
function median(found: Weighted<number>[]) {
  const sorted = found
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => a.value - b.value);
  let left = sorted.reduce((sum, { weight }) => sum + weight, 0) / 2;
  for (const { value, weight } of sorted)
    if ((left -= weight) <= 0) return value;
}

/** The value with the most weight. */
function mostUsed<T extends Corner | Easing>(found: Weighted<T>[]) {
  const totals = new Map<string, Weighted<T>>();
  for (const { value, weight } of found) {
    if (weight <= 0) continue;
    const total = totals.get(String(value)) ?? { value, weight: 0 };
    total.weight += weight;
    totals.set(String(value), total);
  }
  return [...totals.values()].sort((a, b) => b.weight - a.weight)[0]?.value;
}

/** From here up a radius is meant as "all the way". */
const PILL = 100;
/** What a button is tall without its padding: a line of text. */
const LINE = 20;

/** The first radius in a value. None for %, which makes circles and blobs. */
function cornerOf(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const first = parts(value, " ")[0] ?? "";
  if (/^0(?![\d.]*%)/.test(first) && !(lengths(first)[0] > 0)) return 0;
  return lengths(first)[0];
}

/** A transition's first time and curve, if it takes any time. */
function movement(page: Page, index: number) {
  const duration = page.value(index, "transition-duration") ?? "";
  if (/^none/.test(page.value(index, "transition-property") ?? "")) return;
  const written = parts(duration).map((part) => times(part)[0] ?? 0);
  const time = written.find((time) => time >= 40 && time <= 1500);
  if (!time) return;
  const curve = page.value(index, "transition-timing-function") ?? "";
  // The curve that isn't written is `ease`.
  return {
    time,
    easing: curves(parts(curve)[0] ?? "")[0] ?? curves("ease")[0],
  };
}

/** How many elements of a page are enough to go by. */
const ENOUGH = 1500;

/** What the buttons and the background of a page have. */
function fromPage(page: Page) {
  const seen = look(page, true);
  // Menus, dialogs and what scripts bring in have the same buttons.
  return seen.buttons === undefined
    ? { ...seen, buttons: look(page, false).buttons }
    : seen;
}

function look(page: Page, visibly: boolean) {
  const { elements } = page;
  const buttons: Weighted<Corner>[] = [];
  const duration: Weighted<number>[] = [];
  const easing: Weighted<Easing>[] = [];
  const space: Weighted<number>[] = [];
  const pixels = (index: number, property: string) =>
    lengths(page.value(index, property) ?? "")[0];
  const filled = (index: number) =>
    visible(page.value(index, "background")) ||
    /gradient\(/.test(page.value(index, "background-image") ?? "");
  const lined = (index: number) => {
    const border = page.value(index, "border") ?? "";
    if (!/transparent|none/.test(border) && lengths(border)[0] > 0) return true;
    // A ring made of shadow, which hasn't gone see-through.
    return parts(page.value(index, "box-shadow") ?? "").some(
      (shadow) =>
        lengths(shadow).some((length) => length !== 0) &&
        !/transparent|#0000\b/.test(shadow),
    );
  };

  let seen = 0;
  for (let index = 0; index < elements.length && seen < ENOUGH; index++) {
    const { tag, attributes, text, inside } = elements[index];
    if (/^(html|head|body|script|style|link|meta|title|svg|path)$/.test(tag))
      continue;
    const type = attributes.get("type") ?? "";
    const pressed =
      tag === "button" ||
      tag === "a" ||
      attributes.get("role") === "button" ||
      (tag === "input" && /^(submit|button)$/.test(type));
    if (visibly && !page.shown(index)) continue;
    seen++;

    for (const side of ["padding-top", "padding-left", "gap"]) {
      const size = pixels(index, side);
      if (size >= 4 && size <= 96) space.push({ value: size, weight: 1 });
    }
    const move = pressed && movement(page, index);
    if (move) {
      duration.push({ value: move.time, weight: 1 });
      easing.push({ value: move.easing, weight: 1 });
    }

    const top = pixels(index, "padding-top") ?? 0;
    const tall =
      pixels(index, "height") ?? pixels(index, "min-height") ?? top * 2 + LINE;
    if (pressed && inside < 8 && text <= 40 && tall <= 80) {
      // Words in something drawn. Icons in circles say nothing of the rest.
      const named = text || (tag === "input" && attributes.has("value"));
      const wide = pixels(index, "width");
      if (!named || (wide !== undefined && wide <= tall)) continue;
      // A painted link with no room beside its words is a tile.
      if (!(pixels(index, "padding-left")! >= 6)) continue;
      if (!filled(index) && !lined(index)) continue;
      const corner = cornerOf(page.value(index, "border-radius") ?? "0");
      if (corner !== undefined)
        buttons.push({
          value: corner >= PILL || corner >= tall / 2 ? "round" : corner,
          weight: 1,
        });
    }
  }

  return {
    buttons: mostUsed(buttons),
    duration: mostUsed(duration),
    easing: mostUsed(easing),
    space: median(space),
    light: background(page),
  };
}

/** How light the page is, behind everything on it. */
function background(page: Page) {
  const { elements } = page;
  const body = elements.findIndex(({ tag }) => tag === "body");
  if (body < 0) return undefined;
  const dark = /^(only )?dark$/.test(page.value(0, "color-scheme") ?? "");
  // What a browser draws when nothing says.
  let light: number | undefined = dark ? 0.07 : 1;
  const all = elements[body].inside;
  for (let index = 0; index <= body + all; index++) {
    const { tag, inside } = elements[index];
    // The page itself, then whatever most of it is in.
    const holds = index > body && inside > all * 0.6;
    if (tag !== "html" && index !== body && !holds) continue;
    const written = page.value(index, "background");
    if (visible(written))
      light = lightness(written!) ?? (holds ? light : undefined);
  }
  return light;
}

const BUTTON = /(?:^|[^a-z])(?:button|btn|cta)s?(?![a-z])/i;
/** Parts of buttons, and buttons that are only an icon. */
const OTHER =
  /icon|group|avatar|badge|radio|switch|toggle|close|::|:hover|:focus/i;

/** What CSS or tokens say on their own, going by what things are called. */
function fromRules(rules: Rule[]) {
  // The first value wins, which is the default theme's. The root goes first.
  const tokens = new Map<string, string>();
  const isRoot = ({ selector, dark }: Rule) =>
    !dark &&
    parts(selector).some((part) => /^(:root|:host|html|body)$/.test(part));
  for (const root of [true, false])
    for (const rule of rules)
      if (isRoot(rule) === root)
        for (const [property, value] of rule.declarations)
          if (/^--(?!tw-)/.test(property) && !tokens.has(property))
            tokens.set(property, value);
  const read = (value: string) =>
    resolve(value, (name) => tokens.get(name))
      .replace(/!\s*important/, "")
      .trim();

  const buttons: Weighted<Corner>[] = [];
  const corners: Weighted<number>[] = [];
  const duration: Weighted<number>[] = [];
  const easing: Weighted<Easing>[] = [];
  const space: Weighted<number>[] = [];
  let light: number | undefined;
  const plain = <T>(value: T) => ({ value, weight: 1 });
  const sizes = (value: string) =>
    lengths(value).filter((size) => size > 0 && size <= 96);

  const corner = (name: string, value: string) => {
    const radius = cornerOf(read(value));
    if (radius === undefined || OTHER.test(name)) return;
    if (BUTTON.test(name))
      buttons.push(plain(radius >= PILL ? "round" : radius));
    else if (radius >= PILL) return;
    else corners.push(plain(radius));
  };

  for (const rule of rules) {
    if (rule.off || rule.dark) continue;
    for (const [property, written] of rule.declarations) {
      if (property.startsWith("--")) continue;
      if (property === "border-radius") corner(rule.selector, written);
      else if (/^transition(-duration|-timing-function)?$/.test(property)) {
        const value = read(written);
        // In the shorthand each part's second time is its delay.
        for (const part of parts(value)) {
          const [time] = times(part);
          if (time >= 40 && time <= 1500) duration.push(plain(time));
        }
        easing.push(...curves(value).map(plain));
      } else if (/^(padding|gap|row-gap|column-gap)/.test(property))
        space.push(...sizes(read(written)).map(plain));
      else if (/^background(-color)?$/.test(property) && isRoot(rule))
        light = lightness(read(written)) ?? light;
    }
  }

  // Nothing used any: go by the names of the tokens.
  const named = (pattern: RegExp) =>
    [...tokens].filter(([name]) => pattern.test(name));
  const values = (pattern: RegExp) => named(pattern).map(([, v]) => read(v));
  if (!buttons.length && !corners.length)
    for (const [name, value] of named(/radius|rounded|corner/i))
      corner(name, value);
  if (!duration.length)
    duration.push(
      ...values(/duration|transition|speed|motion|time/i)
        .flatMap((value) => times(value).slice(0, 1))
        .filter((time) => time >= 40 && time <= 1500)
        .map(plain),
    );
  if (!easing.length)
    easing.push(
      ...values(/ease|easing|curve|transition|motion/i)
        .flatMap(curves)
        .map(plain),
    );
  if (!space.length)
    space.push(
      ...values(/spac|gap|padding|gutter/i)
        .flatMap((value) => sizes(value).slice(0, 1))
        // One small number is the unit of a scale, as in Tailwind.
        .map((size, _, all) =>
          plain(all.length === 1 && size <= 5 ? size * 4 : size),
        ),
    );
  for (const value of values(/^--(color-)?(background|bg|surface|canvas)$/))
    light ??= lightness(value);

  // A 0 next to other corners is a reset. On its own, it's the design.
  const general =
    median(corners.filter(({ value }) => value > 0)) ??
    (corners.length ? 0 : undefined);
  return {
    buttons: mostUsed(buttons) ?? general,
    duration: median(duration),
    easing: mostUsed(easing),
    space: median(space),
    light,
  };
}

/** Fewer elements than this, and scripts draw the page once it's open. */
const SHELL = 30;

/**
 * The parts of a design that this page gives away, or this CSS or JSON on its
 * own. What isn't in there is left out.
 */
export function readDesign(text: string, html?: string): Partial<Design> {
  const css = fromJson(text.trim()) ?? text;
  const rules = rulesOf(css.includes("{") ? css : `:root{${css}}`);
  const elements = html ? elementsOf(html) : [];
  const found =
    elements.length < SHELL
      ? fromRules(rules)
      : fromPage(new Page(elements, rules));

  const known = easings.find((e) => e.easing.join() === found.easing?.join());
  const rounded = (key: "buttons" | "duration" | "space") => {
    const value = found[key];
    if (value === undefined) return {};
    return { [key]: value === "round" ? value : Math.round(value) };
  };
  return {
    ...rounded("buttons"),
    ...rounded("duration"),
    ...(found.easing && { easing: known?.easing ?? found.easing }),
    ...rounded("space"),
    ...(found.light !== undefined && { light: Number(found.light.toFixed(2)) }),
  };
}
