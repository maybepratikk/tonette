import type { Changes } from "@/lib/changes";
import { isOutcome, type Part, type Parts } from "@/lib/parts";
import { savedChanges, type Mark, type Reason } from "@/lib/saving";
import { newsFor, withNews } from "./changes";
import { allOf, everything, originOf, partOf, steady, textOf } from "./find";
import { saveWith } from "./helper";
import { nameInCode, toMark, type Saving } from "./prompt";
import { lookAgain, madeAt, sourceOf } from "./source";

// Has the helper in the app's dev server put what's changed in the code.

/** The one place all of these were written at, if there is one. */
async function placeOf(sites: (string | undefined)[]) {
  const isOne = new Set(sites.map(steady)).size === 1;
  const place = isOne ? await sourceOf(sites[0]) : undefined;
  return place && /:\d+$/.test(place)
    ? { place, made: madeAt(sites[0]) }
    : undefined;
}

/** What has to change in the code for a part, or nothing if that's a guess. */
async function markFor(
  key: string,
  part: Part,
  parts: Parts,
): Promise<Mark | undefined> {
  const where = part.where!;
  // Its code plays that one, at a time only the code can tell.
  if (where.call || isOutcome(part)) return undefined;
  const here = allOf(where).filter((el) => partOf(el, parts) === key);
  if (!here.length) return undefined;
  const origins = here.map(originOf);
  const [{ component, owner, site }] = origins;
  const tag = here[0].localName;
  if (here.some(({ localName }) => localName !== tag)) return undefined;
  const mark = {
    key,
    name: nameInCode(key, part),
    only: !!where.only,
    text: textOf(here[0], 200),
    attributes: Object.fromEntries(
      [...here[0].attributes].map(({ name, value }) => [name, value]),
    ),
  };
  const inside = () => placeOf(origins.map(({ inside }) => inside));

  if (where.by === "component" && !where.only) {
    const place = await inside();
    return place ? { ...mark, ...place, tag, within: component } : undefined;
  }
  if (origins.some((origin) => origin.component !== component))
    return undefined;
  const place = await placeOf(origins.map(({ site }) => site));
  // Whatever else is made there would change along with it.
  const made = everything(tag).filter(
    (el) => steady(originOf(el).site) === steady(site),
  );
  if (!place || made.length !== here.length) return undefined;
  const through = component && (await inside());
  if (component && !through) return undefined;
  return {
    ...mark,
    ...place,
    within: owner,
    tag: component ?? tag,
    ...(through && { through: { ...through, tag } }),
  };
}

export interface Saved {
  /** The app's `changes` now, if they're in the code. */
  changes?: Changes;
  /** Whether anything was written, as it may have been there or be left. */
  wrote: boolean;
  /** The elements that have their sound now. */
  marked: string[];
  /** How many are left for someone who can read the code. */
  left: number;
  why?: Reason | "silent";
  /** The file that has an error. */
  file?: string;
}

export async function saveAll({ given, was, now }: Saving): Promise<Saved> {
  const { parts = {} } = now;
  const news = newsFor(given, was, now);
  const wanted = toMark(parts);
  lookAgain();
  const marks = await Promise.all(
    wanted.map(([key, part]) => markFor(key, part, parts)),
  );
  const request = {
    given: given.changes ?? {},
    next: withNews(given, news),
    marks: marks.filter((mark) => !!mark),
    ...(was.hover !== now.hover && {
      hover: { given: !!was.hover, next: !!now.hover },
    }),
  };
  const without = (kept: string[]) =>
    savedChanges(
      request,
      wanted.map(([key]) => key).filter((key) => !kept.includes(key)),
    );
  try {
    const answer = await saveWith({
      ...request,
      next: without(request.marks.map(({ key }) => key)),
    });
    return {
      changes: answer.changes ? without(answer.marks) : undefined,
      marked: answer.marks,
      left: wanted.length - answer.marks.length,
      wrote: answer.wrote,
      why: answer.why,
      file: answer.file,
    };
  } catch {
    return { wrote: false, marked: [], left: wanted.length, why: "silent" };
  }
}
