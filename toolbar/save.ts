import { hoverFrom, type Changes } from "@/lib/changes";
import { changedOnly, isOutcome, nameInCode } from "@/lib/parts";
import { same } from "@/lib/saved";
import { savedChanges, type Mark, type Reason } from "@/lib/saving";
import { newsFor, withNews, type Panel } from "./changes";
import { allOf, partOf, textOf } from "./find";
import { saveWith } from "./helper";
import { hoverHere, hoverInCode } from "./pointing";
import { toMark, type Saving, type Todo } from "./prompt";

// Has the helper in the app's dev server put what's changed in the code.

/** What has to change in the code for a part, or nothing if that's a guess. */
function markFor(
  { key, part, sound, hover }: Todo,
  { parts = {}, pointing }: Panel,
): Mark | undefined {
  const where = part.where!;
  // Its code plays that one, at a time only the code can tell.
  if (!where.at || where.call || (sound && isOutcome(part))) return undefined;
  const changed = changedOnly(parts);
  const playing = allOf(where).filter((el) => partOf(el, changed) === key);
  const pointed = hover ? hoverHere(key, part, parts) : [];
  const here = sound ? playing : pointed;
  if (!here.length) return undefined;
  // One of them that's different would change along with the rest.
  if (
    where.by !== "component" &&
    !where.only &&
    here.length !== allOf(where).length
  )
    return undefined;
  // It's one place in the code, for both or for neither.
  if (
    sound &&
    hover &&
    (pointed.length !== here.length || pointed.some((el, i) => el !== here[i]))
  )
    return undefined;
  const needs = pointed.map((el) => hoverInCode(el, key, parts, pointing));
  if (new Set(needs).size > 1) return undefined;
  return {
    ...where.at,
    key,
    ...(sound && { name: nameInCode(key, part) }),
    ...(hover && { hover: needs[0] ?? ("none" as const) }),
    only: !!where.only,
    text: textOf(here[0], 200),
    attributes: Object.fromEntries(
      [...here[0].attributes].map(({ name, value }) => [name, value]),
    ),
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
  const news = newsFor(given, was, now);
  const wanted = toMark(now);
  const marks = wanted.map((todo) => markFor(todo, now));
  const request = {
    given: given.changes ?? {},
    next: withNews(given, news),
    marks: marks.filter((mark) => !!mark),
    ...(!same(hoverFrom(was), hoverFrom(now)) && {
      hover: { given: hoverFrom(was), next: hoverFrom(now) },
    }),
  };
  const without = (kept: string[]) =>
    savedChanges(
      request,
      wanted.map(({ key }) => key).filter((key) => !kept.includes(key)),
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
