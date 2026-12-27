import {
  isComponentName,
  isLibrary,
  type Framework,
  type Origin,
  type Running,
  type Spot,
} from "./framework";

// React, from 18 on, also with server components. It has a tree of fibers, and
// which component made each. 18 says the line in the code, and 19 only keeps a
// stack from when it was made, so that's a place in what the browser runs.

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

/**
 * Next.js's own link. It isn't always in a file of its own on the page, so its
 * code tells it from an app's component with that name.
 */
const NEXT_LINK = "LinkComponent";
const isNextLink = ({ type }: Node) => {
  const made = (type as { render?: unknown } | null)?.render ?? type;
  return typeof made === "function" && /legacyBehavior/.test(String(made));
};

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

/** Which component an element is, and where it's written. */
function originOf(element: Element): Origin | undefined {
  const fiber = fiberOf(element);
  if (!fiber) return undefined;
  const origin: Origin = {};
  const { found, owner: rest } = wholes(fiber);
  let spot = spotOf(fiber);
  for (const node of found) {
    const name = nameOf(node);
    if (
      isComponentName(name) &&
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

/** The names are quick to rule it out. */
function isComponent(element: Element, component: string) {
  const fiber = fiberOf(element);
  if (fiber && !wholes(fiber).found.some((node) => nameOf(node) === component))
    return false;
  // What was picked with an earlier version has the link's own name.
  return component === NEXT_LINK || undefined;
}

export const react: Framework = {
  originOf,
  propsOf: (element) => read<Record<string, unknown>>(element, "__reactProps$"),
  isComponent,
};
