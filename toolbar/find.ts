import type { Parts, Where } from "@/lib/studio/parts";
import type { SoundId } from "@/lib/sound/sounds";
import {
  ANY,
  FIELD,
  givenTo,
  kindOf,
  KINDS,
  OURS as SILENT,
  usualKind,
  type Kind,
} from "../runtime/listen";
import type { Options } from "../package/types/vanilla";
import { NONE } from "../runtime/sounds";
import {
  functionsIn,
  isComponent,
  originOf,
  propsOf,
  steady,
  type Origin,
} from "./origin";

// Finds the part of an app someone points at, and everything like it. It goes by
// where that was made (origin.ts). Where nothing says, it falls back on
// attributes, and last on how things are built.

/** What isn't there to be picked: the panel itself, wherever it is. */
const OURS = `${SILENT}, [data-unpickable]`;

/** Whether the app does something when it's pressed. */
export function isPressed(element: Element) {
  const props = propsOf(element);
  if (
    ["onClick", "onPointerDown", "onMouseDown", "onPointerUp"].some(
      (name) => functionsIn(props?.[name]).length > 0,
    ) ||
    (element as HTMLElement).onclick
  )
    return true;
  const { parentElement } = element;
  return (
    getComputedStyle(element).cursor === "pointer" &&
    !!parentElement &&
    getComputedStyle(parentElement).cursor !== "pointer"
  );
}

// ---- What it is ----

const WORDS: Record<Kind, string> = {
  toggle: "switch",
  check: "checkbox",
  choice: "choice",
  option: "option",
  slider: "slider",
  native: "select",
  button: "button",
  link: "link",
};
const ROLES: Record<string, string> = {
  tab: "tab",
  menuitem: "menu item",
  menuitemcheckbox: "menu item",
  menuitemradio: "menu item",
  treeitem: "tree item",
  combobox: "combobox",
};

/** In a word or two, as people would say it. */
export function wordFor(element: Element) {
  const kind = kindOf(element);
  const role = element.getAttribute("role") ?? "";
  if (ROLES[role]) return ROLES[role];
  if (kind) return kind === "choice" ? "option" : WORDS[kind];
  if (element.matches(FIELD)) return "field";
  if (element.matches("input[type=file]")) return "upload";
  return element.localName === "li" ? "list item" : "box";
}

export let toldOf: (element: Element) => SoundId | undefined = () => undefined;

/** For a page that plays sounds of its own, and knows which are where. */
export function setUsual(tell: typeof toldOf) {
  toldOf = tell;
}

/** The sound it plays by itself. Null is none. */
export const usualOf = (element: Element, options?: Options) =>
  toldOf(element) ?? usualKind(element, options);

/** Whether the page plays its sound, at a time of its own. */
export const playsItself = (element: Element) =>
  givenTo(element) === NONE && !!toldOf(element);

const classesOf = (element: Element) => [...element.classList];
const insideOf = (element: Element) =>
  [...element.children].map(({ localName }) => localName).join(" ");

/** How many of two lists of classes are the same, from 0 to 1. */
function overlap(a: string[], b: string[]) {
  if (!a.length && !b.length) return 1;
  const both = a.filter((name) => b.includes(name)).length;
  return both / (a.length + b.length - both);
}

const isBig = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return width * height > (innerWidth * innerHeight) / 2;
};

/** A name for its kind of thing that a library or the app put on it. */
function attributeOf(element: Element): Where["attribute"] {
  for (const name of ["data-slot", "data-component", "data-part"]) {
    const value = element.getAttribute(name);
    if (value) return [name, value];
  }
}

function hasTwins(element: Element) {
  const { parentElement } = element;
  return (
    !!parentElement &&
    [...parentElement.children].some(
      (other) =>
        other !== element &&
        other.localName === element.localName &&
        overlap(classesOf(other), classesOf(element)) > 0.5,
    )
  );
}

/**
 * What someone means who points at this: the button and not the icon in it,
 * the switch by its label, or a whole tile.
 */
export function meant(target: Element): Element | null {
  let still: Element | null = null;
  for (
    let el: Element | null = target;
    el && el !== document.body && el !== document.documentElement;
    el = el.parentElement
  ) {
    if (el.matches(OURS)) return null;
    if (el.matches(ANY) || el.matches(FIELD) || el.hasAttribute("data-sound"))
      return el;
    if (el.matches("label")) {
      const { control } = el as HTMLLabelElement;
      if (control) return control;
    }
    if (isBig(el)) continue;
    // A slider's track, around the part that has the role.
    const controls = el.querySelectorAll(ANY);
    if (controls.length === 1 && controls[0].matches(KINDS.slider))
      return controls[0];
    if (isPressed(el)) return el;
    if (
      !still &&
      !/^inline/.test(getComputedStyle(el).display) &&
      (originOf(el).component || hasTwins(el))
    )
      still = el;
  }
  return still;
}

/**
 * The same for who picks something. Just beside a link's words is the item of
 * the list it's in, which is no taller and makes no sound.
 */
export function pointed(target: Element): Element | null {
  const found = meant(target);
  if (
    found?.matches(`${ANY}, ${FIELD}, [data-sound]`) ||
    (found && isPressed(found))
  )
    return found;
  const row = found ?? target;
  const controls = row.querySelectorAll(ANY);
  const isRow =
    controls.length === 1 &&
    row.getBoundingClientRect().height -
      controls[0].getBoundingClientRect().height <=
      24;
  return isRow ? controls[0] : found;
}

/** Where to draw around it: a hidden input is seen through its label. */
export function boxOf(element: Element) {
  const box = element.getBoundingClientRect();
  if (
    box.width > 4 &&
    box.height > 4 &&
    getComputedStyle(element).opacity !== "0"
  )
    return box;
  const around = element.closest("label") ?? element.parentElement;
  return around?.getBoundingClientRect() ?? box;
}

const isShown = (element: Element) => {
  const { width, height } = boxOf(element);
  return width > 0 && height > 0 && element.checkVisibility();
};

// ---- What's said about it ----

export const short = (text: string, most: number) => {
  const plain = text.replace(/\s+/g, " ").trim();
  return plain.length > most ? `${plain.slice(0, most - 1).trimEnd()}…` : plain;
};

/** The words on it, and never what's typed in a field. */
export function textOf(element: Element, most = 60) {
  const label = element.getAttribute("aria-label");
  if (label) return short(label, most);
  const written = (from: Element) => {
    let text = "";
    const walker = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
    while (walker.nextNode() && text.length < 200) {
      const { parentElement, data } = walker.currentNode as Text;
      if (!parentElement?.closest(`${FIELD}, select, script, style`))
        text += ` ${data}`;
    }
    return text;
  };
  const labels = (element as HTMLInputElement).labels;
  const text = written(element).trim()
    ? written(element)
    : [...(labels ?? [])].map(written).join(" ");
  return short(text, most);
}

function selectorOf(element: Element) {
  const steps: string[] = [];
  for (
    let el: Element | null = element;
    el && el !== document.body && steps.length < 4;
    el = el.parentElement
  ) {
    const test = el.getAttribute("data-testid");
    if (el.id || test) {
      steps.unshift(
        el.id
          ? `#${CSS.escape(el.id)}`
          : `[data-testid=${JSON.stringify(test)}]`,
      );
      break;
    }
    const alike = [...(el.parentElement?.children ?? [])].filter(
      ({ localName }) => localName === el!.localName,
    );
    const nth =
      alike.length > 1 ? `:nth-of-type(${alike.indexOf(el) + 1})` : "";
    steps.unshift(`${el.localName}${nth}`);
  }
  return steps.join(" > ");
}

export { usualKind };

// ---- Everything like it ----

/** Whether an element is one of these, leaving out "only this one". */
function isAlike(element: Element, where: Where, siteIsHere: () => boolean) {
  const { by, component, owner, site, attribute, classes, inside } = where;
  // On a page that knows, those that look alike can play different sounds.
  if (toldOf(element) !== where.told) return false;
  if (by === "component") return isComponent(element, component!);
  if (by === "attribute")
    return element.getAttribute(attribute![0]) === attribute![1];
  if (
    element.localName !== where.tag ||
    element.getAttribute("role") !== where.role
  )
    return false;
  const near = overlap(classesOf(element), classes);
  if (by === "source") {
    const origin = originOf(element);
    // The address of a place in the code changes when the code does.
    if (siteIsHere())
      return steady(origin.site) === site && origin.owner === owner;
    return origin.owner === owner && !origin.component && near > 0.5;
  }
  return near > 0.7 && (classes.length > 0 || insideOf(element) === inside);
}

export const everything = (tag?: string) =>
  [...document.body.querySelectorAll(tag ?? "*")].filter(
    (element) => !element.closest(OURS),
  );

/** Whether the place it was made at still has the same address. */
function siteIsHere({ site, tag }: Where) {
  let here: boolean | undefined;
  return () =>
    (here ??=
      !!site &&
      everything(tag).some(
        (element) => steady(originOf(element).site) === site,
      ));
}

/**
 * Ids from React, Vue and the libraries on them, such as `:r3:`, `radix-_r_3_`,
 * `v-0-1` and `reka-tabs-v-0`.
 */
const MADE_UP =
  /[:«]r[\da-z]{0,3}[:»]|_r_[\da-z]+_|(^|-)v(-\d+)+(-|$)|^(radix|reka|headlessui|react-aria|base-ui|mui)-/i;

export const textAlone = (element: Element) => textOf(element, 40);

// The words on a button often change right as its code plays something, to say
// that it worked. So once it's known which one it is, it stays that one.
const settled = new WeakMap<object, WeakRef<Element>>();
export const settle = (element: Element, { only }: Where) =>
  settled.set(only!, new WeakRef(element));

function isOnly(element: Element, { only, call }: Where) {
  if (!only) return true;
  if (only.path !== location.pathname) return false;
  if (only.id) return element.id === only.id;
  const known = call !== undefined && settled.get(only)?.deref();
  if (known && known.isConnected) return known === element;
  return textAlone(element) === only.text;
}

/** Everything on this page that a part is. */
export function allOf(where: Where): Element[] {
  const here = siteIsHere(where);
  const exact = where.by === "source" || where.by === "shape";
  const found = everything(exact ? where.tag : undefined).filter(
    (element) => isAlike(element, where, here) && isOnly(element, where),
  );
  const { only } = where;
  // Several can say the same.
  return only && !only.id && found.length > 1
    ? found.slice(only.index, only.index + 1)
    : found;
}

export const shown = (elements: Element[]) => elements.filter(isShown);

/** Whether an element is one of a part, wherever the app is by now. */
export function isPart(element: Element, where: Where) {
  if (!isAlike(element, where, siteIsHere(where)) || !isOnly(element, where))
    return false;
  if (!where.only) return true;
  const isIt = allOf(where).includes(element);
  if (isIt && where.call !== undefined) settle(element, where);
  return isIt;
}

/**
 * The part an element is. One that's only this element goes before the ones
 * like it, and either before what the code says.
 */
export function partOf(element: Element, parts: Parts) {
  const found = Object.entries(parts).filter(
    ([, { where }]) => where && !where.call && isPart(element, where),
  );
  const one = found.find(([, { where }]) => where!.only) ?? found[0];
  if (one) return one[0];
  const given = givenTo(element);
  return given && Object.hasOwn(parts, given) ? given : undefined;
}

/** The one this element has instead of a sound that its code plays. */
export const callOf = (element: Element, call: string, parts: Parts) =>
  Object.keys(parts).find((key) => {
    const { where } = parts[key];
    return where?.call === call && isPart(element, where);
  });

export function describe(
  element: Element,
  origin: Origin,
  how: Pick<Where, "by" | "attribute">,
  was: SoundId | null,
): Where {
  return {
    ...how,
    kind: wordFor(element),
    tag: element.localName,
    role: element.getAttribute("role"),
    component: origin.component,
    owner: origin.owner,
    site: steady(how.by === "component" ? origin.inside : origin.site),
    classes: classesOf(element),
    inside: insideOf(element),
    was,
    ...(givenTo(element) === null && { unsaid: was }),
    told: toldOf(element),
    text: textOf(element),
    selector: selectorOf(element),
    path: location.pathname,
    count: 0,
  };
}

/** The surest way to find the others like it. */
export function likeIt(element: Element, was: SoundId | null): Where {
  const origin = originOf(element);
  const by = (how: Pick<Where, "by" | "attribute">) =>
    describe(element, origin, how, was);
  if (origin.component) return by({ by: "component" });
  if (origin.site) {
    const same = by({ by: "source" });
    if (allOf(same).length > 1) return same;
  }
  const attribute = attributeOf(element);
  if (attribute) return by({ by: "attribute", attribute });
  const shape = by({ by: "shape" });
  // Without a class or anything in it, everything would be like it.
  if (!shape.classes.length && !shape.inside && origin.site)
    return by({ by: "source" });
  return shape;
}

/** What the code gives a sound of this name. */
export const withAttribute = (name: string) =>
  everything(`[data-sound=${JSON.stringify(name)}]`);

/** How to find this element alone, among the ones like it. */
export function aloneOf(
  element: Element,
  was: SoundId | null = null,
  { origin = originOf(element), where = likeIt(element, was) } = {},
  family = allOf(where),
): Where {
  const text = textAlone(element);
  const twins = family.filter((other) => textAlone(other) === text);
  return {
    ...describe(element, origin, where, was),
    site: steady(origin.site),
    count: family.length,
    nth: family.indexOf(element) + 1,
    only: {
      path: location.pathname,
      text,
      // One made up as the page is drawn is another one next time.
      id: MADE_UP.test(element.id) ? "" : element.id,
      index: Math.max(twins.indexOf(element), 0),
      same: twins.length > 1,
    },
  };
}

export const cap = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
