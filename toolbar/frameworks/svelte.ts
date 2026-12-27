import {
  isComponentName,
  isLibrary,
  nameOfFile,
  type Framework,
  type Origin,
} from "./framework";

// Svelte 5. Every element has its own place, and what's around it.

interface Meta {
  loc?: { file: string; line: number; column: number };
  parent?: {
    type: string;
    file: string;
    line: number;
    column: number;
    componentTag?: string;
  } | null;
}
type Made = Element & { __svelte_meta?: Meta };

function originOf(element: Element): Origin | undefined {
  const { __svelte_meta: meta } = element as Made;
  if (!meta) return undefined;
  const { loc, parent } = meta;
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

export const svelte: Framework = { originOf };
