import type { Framework, Origin } from "./frameworks/framework";
import { react } from "./frameworks/react";
import { svelte } from "./frameworks/svelte";
import { vue } from "./frameworks/vue";

// Where an element of an app came from. React, Vue and Svelte say during
// development which component made it. How differs by framework and by version,
// and any of it can be missing, so nothing may count on it.

export type { Origin, Spot } from "./frameworks/framework";

/** Another one is a file in `frameworks/`, and its name here. */
const frameworks: Framework[] = [react, vue, svelte];

/** What the first of them says that says anything. */
function first<T>(ask: (framework: Framework) => T | undefined) {
  for (const framework of frameworks) {
    const said = ask(framework);
    if (said !== undefined) return said;
  }
}

/** Which component an element is, and where it's written. */
export const originOf = (element: Element): Origin =>
  first(({ originOf }) => originOf(element)) ?? {};

/** Whether an element is this component. */
export const isComponent = (element: Element, component: string) =>
  first(({ isComponent }) => isComponent?.(element, component)) ??
  originOf(element).component === component;

/** What an element is given, with the functions on it. */
export const propsOf = (element: Element) =>
  first(({ propsOf }) => propsOf?.(element));

/** The functions behind a prop like onClick. Vue can have several in a list. */
export const functionsIn = (handler: unknown) =>
  (Array.isArray(handler) ? handler : [handler]).filter(
    (one): one is (...given: unknown[]) => unknown => typeof one === "function",
  );

/** A place without what changes each time the file is built. */
export const steady = (site: string | undefined) =>
  site?.replace(/\?[\w.=&-]*(?=:\d+:\d+$)/, "");
