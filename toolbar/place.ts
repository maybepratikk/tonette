import type { Where } from "@/lib/studio/parts";
import { everything } from "./find";
import { originOf, steady, type Spot } from "./origin";
import { provenAt } from "./source";

// Where something is in the code, for Save. That's looked up as it's selected,
// as from then on the page and the code can each become something else. What's
// at the same spot later can be another one that looks the same.

/** The one place all of these were written at, if there is one. */
async function together(spots: (Spot | undefined)[]) {
  const isOne = new Set(spots.map((spot) => steady(spot?.site))).size === 1;
  return isOne && spots[0] ? provenAt(spots[0]) : undefined;
}

/** What a part's elements are in the code, or nothing if that's a guess. */
export async function placeOf(
  where: Where,
  elements: Element[],
): Promise<Where["at"]> {
  // Its code plays that one, at a time only the code can tell.
  if (where.call || !elements.length) return undefined;
  const origins = elements.map(originOf);
  const [{ component, owner, site }] = origins;
  const tag = elements[0].localName;
  if (elements.some(({ localName }) => localName !== tag)) return undefined;
  const inside = () => together(origins.map(({ insideAt }) => insideAt));

  if (where.by === "component" && !where.only) {
    const place = await inside();
    return place && { ...place, tag, within: component };
  }
  if (origins.some((origin) => origin.component !== component))
    return undefined;
  // Whatever else is made there would change along with it.
  const made = everything(tag).filter(
    (el) => steady(originOf(el).site) === steady(site),
  );
  if (made.length !== elements.length) return undefined;
  const [place, through] = await Promise.all([
    together(origins.map(({ siteAt }) => siteAt)),
    component ? inside() : undefined,
  ]);
  if (!place || (component && !through)) return undefined;
  return {
    ...place,
    within: owner,
    tag: component ?? tag,
    ...(through && { through: { ...through, tag } }),
  };
}

let looking: Promise<unknown> = Promise.resolve();

/** Has Save wait for this, for someone who's quicker than it is. */
export function lookingFor(places: Promise<unknown>) {
  looking = Promise.allSettled([looking, places]);
}
export const allFound = () => looking;
