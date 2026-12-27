import type { Hover } from "@/lib/studio/changes";
import {
  changedOnly,
  nameInCode,
  type Part,
  type Parts,
} from "@/lib/studio/parts";
import { allOf, partOf } from "./find";
import { givenTo, hoversAs, hoverSaid } from "../runtime/listen";

// Whether pointing at something sounds, with what's changed in the panel. Its
// own word goes first, then that of everything like it, then what its element
// says in the code, and then the kind of thing it is.

/** The parts that say something about it. */
export const hoverParts = (parts: Parts): Parts =>
  Object.fromEntries(
    Object.entries(parts).filter(
      ([, { hover, where }]) => hover !== undefined && where && !where.call,
    ),
  );

/** The sound the code gives it, once the panel's changes are in there. */
function givenBy(control: Element, parts: Parts) {
  const key = partOf(control, changedOnly(parts));
  const part = key === undefined ? undefined : parts[key];
  return part?.where ? nameInCode(key!, part) : givenTo(control);
}

export function hovers(control: Element, parts: Parts, pointing?: Hover) {
  const key = partOf(control, hoverParts(parts));
  return (
    (key === undefined ? undefined : parts[key].hover) ??
    hoverSaid(control) ??
    asKind(control, parts, pointing)
  );
}

const asKind = (control: Element, parts: Parts, pointing: Hover = true) =>
  hoversAs(control, pointing, givenBy(control, parts));

export function without(parts: Parts, key: string): Parts {
  const rest = { ...parts };
  delete rest[key];
  return rest;
}

/** What a part's elements are now, leaving out those with a word of their own. */
export const hoverHere = (key: string, part: Part, parts: Parts) => {
  const saying = hoverParts(parts);
  return allOf(part.where!).filter((one) => partOf(one, saying) === key);
};

/**
 * What the element's `data-hover-sound` has to be. Null is none at all, as it
 * would do that anyway.
 */
export function hoverInCode(
  control: Element,
  key: string,
  parts: Parts,
  pointing?: Hover,
): "on" | "off" | null {
  const { hover, where } = parts[key];
  const rest = without(parts, key);
  const like = partOf(control, hoverParts(rest));
  // The ones like it can have it from the code they share.
  const said =
    where!.only &&
    allOf({ ...where!, only: undefined })
      .filter((one) => one !== control)
      .map(hoverSaid)
      .find((one) => one !== undefined);
  const usual =
    (like === undefined ? undefined : rest[like].hover) ??
    said ??
    asKind(control, rest, pointing);
  return hover === usual ? null : hover ? "on" : "off";
}

/** Whether the elements here say so by now. */
export function hoverIsInCode(
  key: string,
  part: Part,
  parts: Parts,
  pointing?: Hover,
) {
  const here = hoverHere(key, part, parts);
  return (
    here.length > 0 &&
    here.every((control) => {
      const said = hoverSaid(control);
      return (
        said === part.hover ||
        (said === undefined &&
          hoverInCode(control, key, parts, pointing) === null)
      );
    })
  );
}
