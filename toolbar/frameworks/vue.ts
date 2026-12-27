import type { ComponentInternalInstance, VNode } from "vue";
import { AT, AT_KEY, readMark, ROOT_KEY } from "@/lib/studio/saving";
import {
  isComponentName,
  isLibrary,
  nameOfFile,
  type Framework,
  type Origin,
  type Spot,
} from "./framework";

// Vue 3. An element has the component that drew it, which only says its file.
// The line comes from the helper, which puts it in templates (helper/lines.ts).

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
type Made = Element & {
  __vueParentComponent?: VueInstance;
  __vnode?: VueNode;
};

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
function drawnBy(element: Element, instance: VueInstance): Origin {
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

/** Vue puts a lot that never changes on the page as one text. */
function asText(element: Element): Origin | undefined {
  const spot = vueSpot(element.getAttribute(AT));
  return (
    spot && {
      site: spot.site,
      siteAt: spot,
      owner: nameOfFile(spot.site!.replace(/(:\d+)+$/, "")),
    }
  );
}

export const vue: Framework = {
  originOf(element) {
    const { __vueParentComponent: instance } = element as Made;
    return instance ? drawnBy(element, instance) : asText(element);
  },
  propsOf: (element) => (element as Made).__vnode?.props,
};
