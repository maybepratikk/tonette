import {
  changedOnly,
  nameFor,
  type Part,
  type Parts,
  type Where,
} from "@/lib/parts";
import { soundGroups } from "@/lib/examples";
import { soundIds, soundNames, type SoundId } from "@/lib/sounds";
import {
  ANY,
  FIELD,
  givenTo,
  hoverSaid,
  kindOf,
  KINDS,
  OURS as SILENT,
  usualKind,
  type Kind,
  type Options,
} from "./listen";
import { AT, AT_KEY, readMark, ROOT_KEY } from "@/lib/saving";
import type { ComponentInternalInstance, VNode } from "vue";
import type { Heard } from "./heard";
import { NONE } from "./sounds";

// Finds the part of an app someone points at, and everything like it. React,
// Vue and Svelte say during development which component made an element. How
// differs by version, and any of it can be missing, so it falls back on
// attributes, and last on how things are built.

/** What isn't there to be picked: the panel itself, wherever it is. */
const OURS = `${SILENT}, [data-unpickable]`;

// ---- What React knows ----

/** A fiber, or what's known of a component that ran on the server. */
interface Node {
  tag?: number;
  key?: string | null;
  type?: unknown;
  name?: string;
  return?: Node | null;
  child?: Node | null;
  index?: number;
  alternate?: Node | null;
  stateNode?: { current?: Node | null } | null;
  memoizedProps?: unknown;
  sibling?: Node | null;
  owner?: Node | null;
  _debugOwner?: Node | null;
  _debugInfo?: Node[] | null;
  _debugStack?: { stack?: string } | string | null;
  debugStack?: { stack?: string } | null;
  _debugSource?: { fileName: string; lineNumber: number } | null;
}

const read = <T>(element: Element, start: string) => {
  const key = Object.keys(element).find((key) => key.startsWith(start));
  return key ? (element as unknown as Record<string, T>)[key] : undefined;
};
const fiberOf = (element: Element) =>
  read<Node>(element, "__reactFiber$") ??
  read<Node>(element, "__reactInternalInstance$");

function nameOfType(type: unknown): string | undefined {
  if (!type || typeof type === "string") return undefined;
  const {
    displayName,
    name,
    render,
    type: inner,
  } = type as Record<string, unknown>;
  return (
    (displayName as string) ||
    (name as string) ||
    nameOfType(render) ||
    nameOfType(inner)
  );
}

const nameOf = (node: Node) => node.name ?? nameOfType(node.type);
const ownerOf = (node: Node) => node._debugOwner ?? node.owner;

// Writing out a stack is slow, and a page has thousands of elements.
const sites = new WeakMap<object, string | undefined>();

let current: WeakMap<Node, Node | null> | undefined;

/**
 * React keeps two of everything, and which of them is on the page only shows
 * from the top. Kept until whatever asks is done, as it's asked a lot.
 */
function currentOf(node: Node): Node | null {
  if (!current) {
    current = new WeakMap();
    queueMicrotask(() => (current = undefined));
  }
  const known = current.get(node);
  if (known !== undefined) return known;
  let found: Node | null | undefined = null;
  if (node.tag === 3) found = node.stateNode?.current;
  else if (node.return) {
    found = currentOf(node.return)?.child;
    while (found && found !== node && found !== node.alternate)
      found = found.sibling;
  }
  current.set(node, found ?? null);
  return found ?? null;
}

/** What's from the server can come in a wrapper of its own. */
function arrived(given: unknown) {
  const { _payload: from } = (given ?? {}) as {
    _payload?: { status?: string; value?: unknown } | null;
  };
  return from?.status === "fulfilled" ? from.value : given;
}

/** What a component gave React for this the last time it ran. */
function latestOf(node: Node) {
  const props = (node.return && currentOf(node.return))?.memoizedProps as
    { children?: unknown } | null | undefined;
  // A list has nothing around it, and is what it's given.
  const all = Array.isArray(props) ? props : props?.children;
  const given = Array.isArray(all) ? all.map(arrived) : arrived(all);
  const mine = [node, node.alternate].map((one) => one?.memoizedProps);
  const isIt = (one: { props?: unknown } | null | undefined) =>
    !!one?.props && mine.includes(one.props);
  if (!Array.isArray(given)) return isIt(given!) ? (given as Node) : undefined;
  const at = given[node.index ?? 0];
  return (isIt(at) ? at : given.find(isIt)) as Node | undefined;
}

/** Where some JSX is, and what there is to say for it. */
export interface Spot {
  /** As the browser sees that file: address:line:column. */
  site?: string;
  tag?: string;
  /** Whether it's where that is in the code the page runs now. */
  isLatest: boolean;
  /** Which code that's a place in, by `idOf`, where it's said with it. */
  version?: string;
  /** The code of the component it's in, and where that made what there is. */
  code?: () => Running | undefined;
}
export interface Running {
  text: string;
  made: { site: string; tag?: string }[];
}

/** Plenty to tell the calls in a component apart. */
const ENOUGH = 2000;

function madeBy(owner: Node) {
  const made: Running["made"] = [];
  let left = ENOUGH;
  const look = (first: Node | null | undefined) => {
    for (let node = first; node && left-- > 0; node = node.sibling) {
      const by = ownerOf(node);
      const latest =
        by && (by === owner || by === owner.alternate) && latestOf(node);
      const site = latest && writtenAt(latest);
      if (site) made.push({ site, tag: tagOf(node) });
      look(node.child);
    }
  };
  look(owner.child);
  return made;
}
const tagOf = ({ type }: Node) => (typeof type === "string" ? type : undefined);

function spotOf(node: Node): Spot {
  const source = node._debugSource;
  const owner = ownerOf(node);
  const code = () => {
    const now = owner && (currentOf(owner) ?? owner);
    const type = now?.type as { render?: unknown } | null | undefined;
    const made = type?.render ?? type;
    if (!now || typeof made !== "function") return undefined;
    return { text: String(made), made: madeBy(now) };
  };
  if (source)
    return { site: `${source.fileName}:${source.lineNumber}`, isLatest: true };
  // One that stays while its code changes keeps the place it had at first.
  const latest = latestOf(node);
  const site = latest && writtenAt(latest);
  if (site) return { site, tag: tagOf(node), isLatest: true, code };
  // What's known of a component on the server comes along each time.
  return { site: writtenAt(node), isLatest: node.tag === undefined, code };
}

function writtenAt(node: Node) {
  const made = node._debugStack ?? node.debugStack;
  if (!made || typeof made === "string") return siteIn(made);
  if (!sites.has(made)) sites.set(made, siteIn(made.stack));
  return sites.get(made);
}

function siteIn(stack: string | null | undefined) {
  // The first line is React's own function that JSX turns into.
  const line = stack
    ?.split("\n")
    .filter((line) => /:\d+:\d+\)?$/.test(line))[1];
  return line?.replace(/^\s*at (?:.*? \()?|^[^@]*@|\)$/g, "");
}

/** When the file was made, in the way Vite puts that in its address. */
export const versionOf = (address: string | undefined) =>
  Number(address?.match(/[?&]t=(\d+)/)?.[1] ?? 0);

/** The same without what changes each time the file is built. */
export const steady = (site: string | undefined) =>
  site?.replace(/\?[\w.=&-]*(?=:\d+:\d+$)/, "");

const isLibrary = (site: string | undefined) =>
  !!site && /node_modules|_next_dist|\/\.vite\/deps\//.test(site);

/**
 * Next.js's own link. It isn't always in a file of its own on the page, so its
 * code tells it from an app's component with that name.
 */
const NEXT_LINK = "LinkComponent";
const isNextLink = ({ type }: Node) => {
  const made = (type as { render?: unknown } | null)?.render ?? type;
  return typeof made === "function" && /legacyBehavior/.test(String(made));
};

export interface Origin {
  /** The app's component that is this element, like Tile. */
  component?: string;
  /** Where that one's own JSX is. */
  inside?: string;
  insideAt?: Spot;
  /** The component it's used in. */
  owner?: string;
  /** Where it's used. */
  site?: string;
  siteAt?: Spot;
  /** Only the file it's used in, where nothing says the line. */
  file?: string;
}

/** The components with nothing but this element in them, from the inside. */
function wholes(fiber: Node) {
  const around = new Set<Node | string>();
  for (let at: Node | null | undefined = fiber; at; at = at.return) {
    if (at !== fiber && (at.tag === 5 || at.tag === 3)) break;
    around.add(at);
    for (const info of at._debugInfo ?? [])
      if (info.name) around.add(info).add(info.name);
    // One of a few, or of a list that only has one now.
    if (at.sibling || at.return?.child !== at || at.key != null) break;
  }
  const found: Node[] = [];
  let owner = ownerOf(fiber);
  while (owner && found.length < 30) {
    // Of one that ran on the server there can be several copies.
    const isWhole =
      around.has(owner) || (owner.tag === undefined && around.has(owner.name!));
    if (!isWhole) break;
    found.push(owner);
    owner = ownerOf(owner);
  }
  return { found, owner };
}

// With what Vue's own types leave out.
type VueNode = VNode & {
  /** The one whose template this is in, also when another one draws it. */
  ctx?: VueInstance | null;
};
type VueInstance = ComponentInternalInstance & {
  render?: unknown;
  vnode: VueNode;
  type: { __hmrId?: string };
};
interface SvelteMeta {
  loc?: { file: string; line: number; column: number };
  parent?: {
    type: string;
    file: string;
    line: number;
    column: number;
    componentTag?: string;
  } | null;
}
type Made = Element & {
  __vueParentComponent?: VueInstance;
  __vnode?: VueNode;
  __svelte_meta?: SvelteMeta;
};

const isComponentName = (name: string | undefined) =>
  !!name && /^[A-Z][\w$]*$/.test(name);
/** App, for src/App.vue. */
const nameOfFile = (file: string | undefined) =>
  file?.match(/([^/\\]+)\.\w+$/)?.[1];

/** The one element that something in Vue is, if that's all it is. */
function elementOf(node: VueNode | null | undefined): unknown {
  if (!node) return undefined;
  const { component, suspense, children, el, type } = node;
  if (component) return elementOf(component.subTree);
  if (suspense) return elementOf(suspense.activeBranch);
  if (typeof type === "string") return el;
  // What goes elsewhere on the page isn't what's here.
  if (!Array.isArray(children) || typeof type !== "symbol") return undefined;
  // During development a comment beside it is there too.
  const all = (children as VueNode[]).filter(
    (one) => one?.type !== Symbol.for("v-cmt"),
  );
  return all.length === 1 ? elementOf(all[0]) : undefined;
}

/**
 * Whether it's from a library. Those have no file, or one where they're
 * installed. One of the app's own made without a template has an id instead.
 */
const isVueLibrary = ({ type: { __file, __hmrId } }: VueInstance) =>
  __file ? isLibrary(__file) : !__hmrId;

const vueName = ({ type }: VueInstance) =>
  type.name ?? type.__name ?? nameOfFile(type.__file);

/** What a page and a layout are put in. Past those it's all of the app. */
const HOLDS = /^(RouterView|NuxtPage|NuxtLayout|LayoutLoader|RouteProvider)$/;

/** Whether it takes an element's sound for itself, instead of handing it on. */
const keepsSound = ({ type: { props } }: VueInstance) =>
  (Array.isArray(props) ? props : Object.keys(props ?? {})).some((name) =>
    /^data-?(hover-?)?sound$/i.test(name),
  );

/** The place in a template that the helper put there, if the app has it. */
function vueSpot(mark: unknown): Spot | undefined {
  const at = readMark(mark);
  return (
    at && {
      site: `${at.file}:${at.line}:${at.column}`,
      version: at.code,
      isLatest: true,
    }
  );
}

/** The same for a component, which has it in its props. */
const spotIn = ({ props }: VueNode) =>
  vueSpot((props as Record<symbol, unknown> | null)?.[Symbol.for(AT_KEY)]);

const IN_RENDER = new RegExp(
  `\\[Symbol\\.for\\("${ROOT_KEY}"\\)\\]: ("(?:[^"\\\\]|\\\\.)*")`,
);

/**
 * The place of a component that's all another one is. What's handed on to it
 * has Vue make its props again, without the place. What draws it still has it.
 */
function rootSpot({ render }: VueInstance): Spot | undefined {
  const [, mark] =
    (typeof render === "function" && String(render).match(IN_RENDER)) || [];
  return mark ? vueSpot(JSON.parse(mark)) : undefined;
}

/** What Vue says, which has the file, and the line only with the helper. */
function vueOrigin(element: Element, instance: VueInstance): Origin {
  const origin: Origin = {};
  const { __vnode: own } = element as Made;
  // What's put in a component is drawn by that, but written somewhere else.
  let owner = own?.ctx ?? instance;
  let spot = vueSpot(element.getAttribute(AT));
  for (
    let at: VueInstance | null = instance;
    at && elementOf(at.subTree) === element;
    at = at.parent
  ) {
    const name = vueName(at);
    const isOwn = !isVueLibrary(at);
    if ((!isOwn && HOLDS.test(name ?? "")) || !at.parent) break;
    if (isOwn && isComponentName(name)) {
      origin.component = name;
      origin.inside = spot?.site ?? at.type.__file;
      origin.insideAt = keepsSound(at) ? undefined : spot;
    }
    owner = at.vnode.ctx ?? at.parent;
    spot =
      spotIn(at.vnode) ??
      (owner === at.parent && elementOf(owner.subTree) === element
        ? rootSpot(owner)
        : undefined);
  }
  // The nearest of the app's own, past any library's.
  for (let i = 0; isVueLibrary(owner) && i < 30; i++) {
    const next: VueInstance | null = owner.vnode.ctx ?? owner.parent;
    if (!next) break;
    spot = spotIn(owner.vnode);
    owner = next;
  }
  origin.file = owner.type.__file;
  origin.owner = nameOfFile(origin.file) ?? vueName(owner);
  if (spot) Object.assign(origin, { site: spot.site, siteAt: spot });
  return origin;
}

/** What Svelte says. */
function svelteOrigin(element: Element, { loc, parent }: SvelteMeta): Origin {
  if (!loc) return {};
  const site = `${loc.file}:${loc.line}:${loc.column + 1}`;
  // Whether it's all there is in the component.
  const isAlone = [
    element.previousElementSibling,
    element.nextElementSibling,
  ].every((other) => (other as Made)?.__svelte_meta?.parent !== parent);
  if (
    parent?.type !== "component" ||
    !isAlone ||
    !isComponentName(parent.componentTag) ||
    isLibrary(site)
  )
    return { site, owner: nameOfFile(loc.file) };
  return {
    component: parent.componentTag,
    inside: site,
    owner: nameOfFile(parent.file),
    site: `${parent.file}:${parent.line}:${parent.column + 1}`,
  };
}

/** Which component an element is, and where it's written. */
export function originOf(element: Element): Origin {
  const fiber = fiberOf(element);
  if (!fiber) {
    const { __vueParentComponent: vue, __svelte_meta: svelte } =
      element as Made;
    if (vue) return vueOrigin(element, vue);
    if (svelte) return svelteOrigin(element, svelte);
    // Vue puts a lot that never changes on the page as one text.
    const spot = vueSpot(element.getAttribute(AT));
    return spot
      ? {
          site: spot.site,
          siteAt: spot,
          owner: nameOfFile(spot.site!.replace(/(:\d+)+$/, "")),
        }
      : {};
  }
  const origin: Origin = {};
  const { found, owner: rest } = wholes(fiber);
  let spot = spotOf(fiber);
  for (const node of found) {
    const name = nameOf(node);
    if (
      name &&
      /^[A-Z][\w$]*$/.test(name) &&
      !isLibrary(spot.site) &&
      !(name === NEXT_LINK && isNextLink(node))
    ) {
      origin.component = name;
      origin.inside = spot.site;
      origin.insideAt = spot;
    }
    spot = spotOf(node);
  }
  // The nearest of the app's own, past any library's.
  let owner = rest;
  for (let i = 0; owner && isLibrary(spot.site) && i < 30; i++) {
    spot = spotOf(owner);
    owner = ownerOf(owner);
  }
  origin.site = spot.site;
  origin.siteAt = spot;
  origin.owner = owner ? nameOf(owner) : undefined;
  return origin;
}

/** Whether an element is this component. The name is quick to rule out. */
function isComponent(element: Element, component: string) {
  const fiber = fiberOf(element);
  return (
    (!fiber ||
      wholes(fiber).found.some((node) => nameOf(node) === component)) &&
    // What was picked with an earlier version has the link's own name.
    (component === NEXT_LINK || originOf(element).component === component)
  );
}

/** What React or Vue gave an element, with the functions on it. */
export const propsOf = (element: Element) =>
  read<Record<string, unknown>>(element, "__reactProps$") ??
  (element as Made).__vnode?.props;

/** The functions behind a prop like onClick. Vue can have several in a list. */
export const functionsIn = (handler: unknown) =>
  (Array.isArray(handler) ? handler : [handler]).filter(
    (one): one is (...given: unknown[]) => unknown => typeof one === "function",
  );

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

let toldOf: (element: Element) => SoundId | undefined = () => undefined;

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

const short = (text: string, most: number) => {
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
const settle = (element: Element, { only }: Where) =>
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
function likeIt(element: Element, was: SoundId | null): Where {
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

/** What to change the sound of: everything like it, or only this one. */
export interface Scope {
  id: "all" | "only";
  /** Switch, or Tile. */
  name: string;
  elements: () => Element[];
  /** The sound it is to change. */
  sound?: SoundId;
  /** Or the part. */
  key?: string;
  part?: Part;
}

/** One of the sounds that a picked element plays. */
export interface Plays {
  /** Tap, or Success. */
  name: string;
  /** The name in the `play` in its code, when that's what plays it. */
  call?: string;
  scopes: Scope[];
  first: Scope["id"];
}

export interface Picked {
  element: Element;
  origin: Origin;
  /** What it's called on the page. */
  word: string;
  /** Usually one. The first is what to show. */
  plays: Plays[];
  /** What it can be taken as, whether or not its press is one of those. */
  scopes: Scope[];
  first: number;
  heard?: Heard;
  /** Nothing says what it does yet, only that it's pressed. */
  asks: boolean;
}

/** What every control with the same usual sound is, together. */
const TOGETHER: Partial<Record<SoundId, string>> = {
  tap: "button",
  toggle: "switch",
  check: "checkbox",
  select: "choice",
  tick: "slider",
  dialog: "dialog",
  open: "menu",
  expand: "accordion",
};

/** The sounds that go well with something, for the short list. */
const SUITS: Record<string, SoundId[]> = {
  switch: ["toggle", "check", "tap", "select", "tick", "unlock"],
  checkbox: ["check", "toggle", "select", "tap", "tick", "accept"],
  slider: ["tick", "step", "select", "rate", "digit", "progress"],
  field: ["type", "tick", "digit", "tap", "select", "copy"],
  dialog: ["dialog", "open", "expand", "swipe", "tap", "notify"],
  open: ["open", "expand", "dialog", "tap", "select", "swipe"],
  expand: ["expand", "open", "swipe", "tap", "select", "tick"],
  choice: ["select", "tick", "tap", "step", "swipe", "digit"],
  press: ["tap", "select", "tick", "add", "like", "delete"],
  good: ["success", "accept", "complete", "copy", "check", "send"],
  bad: ["failure", "error", "warning", "info", "disconnect", "stop"],
};
const CHOICES = ["radio", "tab", "option", "select", "tree item", "combobox"];

/** What to choose from first, for this kind of thing. */
export function suiting(
  word: string | undefined,
  plays: SoundId,
  on?: { part: Part },
  call?: string,
): SoundId[] {
  if (call) {
    const like = on?.part.before?.from ?? plays;
    const own = [SUITS.good, SUITS.bad].find((some) => some.includes(like));
    const group = soundGroups.find(({ sounds }) => sounds.includes(like));
    return own ?? [...new Set([like, ...(group?.sounds ?? [])])];
  }
  const usual = on ? on.part.before?.from : plays;
  return (
    SUITS[word ?? ""] ??
    (usual && SUITS[usual]) ??
    SUITS[CHOICES.includes(word ?? "") ? "choice" : "press"]
  );
}

/** What something does when it's pressed, and the sound that goes with it. */
export const DOES: Partial<Record<SoundId, string>> = {
  tap: "Just a press",
  copy: "Copies",
  success: "Saves",
  send: "Sends",
  add: "Adds",
  delete: "Deletes",
  undo: "Undoes",
  like: "Likes",
  open: "Opens",
};
/** What the words on it often mean. */
const MEANS: [SoundId, RegExp][] = [
  ["copy", /\bcop(y|ied)\b/i],
  ["success", /\b(save|submit|update|confirm)\b/i],
  ["send", /\b(send|share|post|publish|invite)\b/i],
  ["add", /\b(add|create|new)\b/i],
  ["delete", /\b(delete|remove|trash|clear)\b/i],
  ["undo", /\b(undo|restore|revert)\b/i],
  ["like", /\b(like|love|fav|star)/i],
];

/** What to ask first about this one. The likely ones are at the top. */
export function mayDo(text: string): SoundId[] {
  const likely = MEANS.filter(([, words]) => words.test(text));
  return [
    ...new Set<SoundId>([
      "tap",
      ...likely.map(([id]) => id),
      "copy",
      "success",
      "delete",
      "like",
      "open",
    ]),
  ].slice(0, 7);
}

export const cap = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/**
 * What a picked element can be taken as. There are two at most: everything like
 * it, in the one way that fits best, and only this one.
 */
export function pickedFrom(
  element: Element,
  parts: Parts,
  options: Options,
  heard?: Heard,
  /** Others that have had a name. */
  before: Parts = {},
): Picked {
  const names = { ...before, ...parts };
  const given = givenTo(element);
  const usual =
    given === NONE && !playsItself(element)
      ? null
      : soundIds.includes(given as SoundId)
        ? (given as SoundId)
        : usualOf(element, options);
  const own = Object.entries(parts);
  const changed = changedOnly(parts);
  const mine = own.find(
    ([, { where }]) => where?.only && !where.call && isPart(element, where),
  );
  const theirs = own.find(([key, { where }]) =>
    where ? !where.only && isPart(element, where) : key === given,
  );

  const origin = originOf(element);
  const word = wordFor(element);
  // Only where someone listens for what the code plays.
  const asks =
    !!heard &&
    !heard.names.length &&
    !given &&
    !toldOf(element) &&
    (usual === null || usual === "tap") &&
    word !== "field";
  const where = theirs?.[1].where ?? { ...likeIt(element, usual), asks };
  const attributed = theirs && !theirs[1].where;
  const elements = attributed
    ? () => withAttribute(theirs[0])
    : () => allOf(where);
  const component = where.component;
  const together = usual && TOGETHER[usual];
  const alike = elements();
  const count = shown(alike).length;
  const name = theirs?.[1].label ?? component ?? cap(word);

  // What it plays now, which its own sound starts from.
  const now: Part = theirs?.[1] ?? { label: short(name, 14), from: usual };
  const scopes: Scope[] = [];
  // All of a component are the same ones each time.
  const known =
    where.by === "component"
      ? Object.keys(before).find((key) => {
          const { where: its } = before[key];
          return (
            !(key in parts) &&
            its?.by === "component" &&
            !its.only &&
            its.component === component
          );
        })
      : undefined;
  // Every switch is one kind of thing, whatever it's called in the code. A
  // button can be anything, so there the ones that look alike belong together.
  const isKind =
    !!together &&
    !toldOf(element) &&
    !theirs &&
    !given &&
    (component?.toLowerCase() === together ||
      !["button", "choice"].includes(together) ||
      (!component && count < 2));
  if (isKind)
    scopes.push({
      id: "all",
      name: cap(together === "choice" ? word : together),
      sound: usual,
      elements: () =>
        everything(ANY).filter(
          (el) =>
            usualOf(el, options) === usual &&
            !givenTo(el) &&
            !partOf(el, changed),
        ),
    });
  else if (theirs || component || count > 1)
    scopes.push({
      id: "all",
      name,
      key: theirs?.[0] ?? known ?? nameFor(component ?? word, word, names),
      part: theirs?.[1] ?? {
        ...now,
        before: { from: usual },
        where: { ...where, count },
      },
      elements,
    });

  const everyOne = scopes[0];
  const text = textAlone(element);
  const family = attributed ? allOf(likeIt(element, usual)) : alike;
  const alone = {
    ...aloneOf(element, usual, { origin, where }, family),
    asks,
  };
  if (attributed) {
    alone.by = "attribute";
    alone.attribute = ["data-sound", theirs[0]];
  }
  const words = text.split(" ").slice(0, 2).join(" ");
  scopes.push({
    id: "only",
    name,
    key:
      mine?.[0] ??
      // Not what all of them together are called.
      nameFor(words, component ?? word, {
        ...names,
        ...(everyOne?.key &&
          everyOne.part && { [everyOne.key]: everyOne.part }),
      }),
    part: mine?.[1] ?? {
      label: short(words || name, 14),
      from: now.from,
      edits: now.edits,
      detached: now.detached,
      before: { from: now.from, edits: now.edits, detached: now.detached },
      where: alone,
    },
    elements: () => {
      const found = allOf(alone);
      return element.isConnected ? [element] : found;
    },
  });

  // ---- What its code plays ----

  const played = (heard?.names ?? []).flatMap((call): Plays[] => {
    // The code can have it under a name of its own.
    const named = parts[call]?.where ? undefined : parts[call];
    const from = soundIds.includes(call as SoundId)
      ? (call as SoundId)
      : named?.from;
    if (from === undefined || call === usual) return [];
    const title = named?.label ?? soundNames[from!];
    const key = callOf(element, call, parts);
    const { edits, detached } = named ?? {};
    return [
      {
        name: title,
        call,
        first: key ? "only" : "all",
        scopes: [
          {
            id: "all",
            name: title,
            ...(named ? { key: call, part: named } : { sound: from! }),
            elements: () => {
              const others = everything(
                `[data-plays~=${JSON.stringify(call)}]`,
              );
              const mine = element.isConnected ? [element] : allOf(alone);
              return [...new Set([...mine, ...others])];
            },
          },
          {
            id: "only",
            name: title,
            key:
              key ??
              nameFor(`${text.split(" ")[0] || word} ${call}`, word, names),
            part: key
              ? parts[key]
              : {
                  label: short(
                    `${text.split(" ")[0] || cap(word)}: ${title}`,
                    20,
                  ),
                  from,
                  edits,
                  detached,
                  before: { from, edits, detached },
                  where: {
                    ...alone,
                    only: { ...alone.only! },
                    call,
                    was: from,
                  },
                },
            elements: () =>
              element.isConnected ? [element] : allOf({ ...alone, call }),
          },
        ],
      },
    ];
  });
  for (const { scopes } of played) settle(element, scopes[1].part!.where!);
  // Its code says something about it that it doesn't about the others.
  const said = hoverSaid(element);
  const isApart =
    said !== undefined &&
    !!everyOne?.elements().some((one) => hoverSaid(one) !== said);
  const press: Plays = {
    name: usual ? soundNames[usual] : "Press",
    scopes,
    // With nothing beside it to choose from, every button in the app would
    // change with this one, and nobody could tell.
    first:
      mine ||
      isApart ||
      (asks && everyOne?.sound && shown(everyOne.elements()).length < 2)
        ? "only"
        : scopes[0].id,
  };
  // What's silent, or claimed by the code, isn't one of its sounds.
  const isSilent = !(mine ?? theirs)?.[1].from && (!usual || heard?.instead);
  const plays = played.length && isSilent ? played : [press, ...played];
  return { element, origin, word, plays, scopes, first: 0, heard, asks };
}
