import { existsSync, realpathSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { Hover } from "@/lib/studio/changes";
import {
  savedChanges,
  type Mark,
  type Reason,
  type SaveAnswer,
  type SaveRequest,
} from "@/lib/studio/saving";
import { site } from "@/lib/site/site";
import {
  Broken,
  print,
  same,
  styleOf,
  tall,
  toBecome,
  Unclear,
  valueOf,
  withEdits,
  type Edit,
} from "./code";
import { isTyped, Project, type Aliases } from "./find";
import { isName as isPreset } from "./library";
import {
  fits,
  isSaid,
  takeOut,
  type Added,
  type Start,
  type Tag,
} from "./markup";
import { PLACE, readerFor, startsIn, tagAt } from "./places";
import { besideFile, bringIn, Different, Locked, Plan } from "./plan";

// Puts what someone changed in the panel in their app's code. Whatever it
// isn't certain about it leaves alone, and says so.

/** On, off, or on with some that differ, which none do in an empty one. */
const isHover = (value: unknown): value is Hover =>
  typeof value === "boolean" ||
  (!!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([name, on]) => isName(name) && typeof on === "boolean",
    ));
const simply = (hover: Hover) =>
  typeof hover === "object" && !Object.keys(hover).length ? true : hover;

/** Turns that on or off. Gives what's still to be put in, if it isn't there. */
function turnHover(
  { file, check, ...start }: Start,
  { given, next }: NonNullable<SaveRequest["hover"]>,
  plan: Plan,
): Added[] {
  const at = start.find("hover");
  const now: unknown = at?.code ? valueOf(at.code) : !!at;
  if (!isHover(now)) throw new Unclear("It's something else.");
  // It only has to change once the code has what the page does.
  if (!same(simply(now) as never, simply(given) as never))
    throw new Different();
  if (same(simply(now) as never, simply(next) as never)) return [];
  const said = print(next as never, start.styleAt(at?.code));
  if (!at) return [["hover", said]];
  const { code } = at;
  plan.edit(
    file,
    [
      code && !(next === true && typeof now === "object")
        ? { start: code.start, end: code.end, text: said }
        : next
          ? { start: at.start, end: at.end, text: start.say(["hover", said]) }
          : takeOut(file, at),
    ],
    check,
  );
  return [];
}

/** Makes `changes` for it in a new file beside it, and gives what to add. */
function begin(start: Start, next: SaveRequest["next"], plan: Plan): Added {
  const { file, from } = start;
  const name = start.nameFor("changes", "soundChanges");
  const typed = isTyped(file);
  const style = styleOf(file.text);
  const { quote, semi } = style;
  const path = join(dirname(file.path), `sound-changes.${typed ? "ts" : "js"}`);
  if (existsSync(path)) throw new Unclear("There's a file already.");
  const values = tall(next as Parameters<typeof tall>[0], style);
  const about = `// From ${site.name}'s panel. Its README says what else can go here.\n`;
  plan.make(
    path,
    typed
      ? `import type { Changes } from ${quote}${from}${quote}${semi}\n\n${about}export const changes: Changes = ${values}${semi}\n`
      : `${about}/** @type {import(${quote}${from}${quote}).Changes} */\nexport const changes = ${values}${semi}\n`,
  );

  bringIn(file, "changes", name, besideFile(file, "sound-changes"), plan);
  return ["changes", name];
}

function putChanges(
  project: Project,
  { given, next, hover }: SaveRequest,
  plan: Plan,
) {
  const isSame = same(given as never, next as never);
  if (isSame && !hover) return;
  const starts = startsIn(project).map((start) => {
    const object = start.object("changes");
    return { start, object, now: object ? valueOf(object.node) : {} };
  });
  if (!starts.length) throw new Unclear("It isn't there.");
  // What the file says has to be what the app plays, or this isn't the one.
  const right = starts.filter(({ now }) => same(now, given as never));
  if (!right.length) throw new Different();
  const objects = new Set(right.map(({ object }) => object?.node));
  if (objects.size > 1 || (right.length > 1 && (hover || !right[0].object)))
    throw new Unclear("There are several.");
  const [{ start, object }] = right;
  const added = hover ? turnHover(start, hover, plan) : [];
  if (!isSame && !object) added.push(begin(start, next, plan));
  if (added.length) plan.edit(start.file, [start.put(added)], start.check);
  if (isSame || !object) return;

  const { file, node, style, check } = object;
  const edits = toBecome(file.text, node, next as never, style);
  // Reads it back, in case any of that went wrong.
  const again = object.again(withEdits(file.text, edits));
  if (!again || !same(valueOf(again), next as never))
    throw new Unclear("It came out as something else.");
  plan.edit(file, edits, check);
}

// ---- The elements ----

/** Gives a tag this by a name, in the place of what's there. */
function editFor(
  tag: Tag,
  name: string,
  value: string | undefined,
  attributes: Mark["attributes"],
): Edit {
  const there = tag.find(name, attributes);
  if (!there) {
    // It comes from somewhere else.
    if (value === undefined) throw new Unclear("It isn't there.");
    return tag.put([`${name}="${value}"`]);
  }
  const { text } = there;
  if (!text) throw new Unclear("It's worked out there.");
  // The page would have it, so something keeps it from getting there.
  if (text.value === value) throw new Unclear("It's there.");
  if (value === undefined) return takeOut(tag.file, there);
  return { start: text.start, end: text.end, text: `"${value}"` };
}

function putMark(project: Project, mark: Mark, plan: Plan) {
  const { attributes, through } = mark;
  const wanted: [name: string, value: string | undefined][] = [];
  if (mark.name !== undefined)
    wanted.push(["data-sound", mark.name ?? undefined]);
  if (mark.hover)
    wanted.push([
      "data-hover-sound",
      mark.hover === "none" ? undefined : mark.hover,
    ]);
  const tagsOf = readerFor(mark);
  const tag = tagAt(project, tagsOf, mark, mark.tag);
  if (!tag.isWithin(mark.within)) throw new Unclear("It's another one.");
  const words = tag.words();
  if (words && !isSaid(words, mark.text))
    throw new Unclear("It says something else.");
  if (mark.only) {
    // One of a list, or of something used in several places, is a guess.
    if (tag.isRepeated()) throw new Unclear("There can be more of it.");
    if (!words) throw new Unclear("Its words come from somewhere else.");
  }
  if (/^[A-Z]/.test(mark.tag)) {
    // A component has to hand it on to its element.
    if (!through) throw new Unclear("No way to tell what it does.");
    const inner = tagAt(project, tagsOf, through);
    if (
      !inner.isWithin(mark.tag) ||
      !inner.isElement(through.tag, attributes) ||
      !inner.isHandedOn(wanted.map(([name]) => name))
    )
      throw new Unclear("It may not be handed on.");
  } else if (!tag.isElement(mark.tag, attributes) || !fits(tag, attributes))
    throw new Unclear("It isn't the one.");
  const edits = wanted.map(([name, value]) =>
    editFor(tag, name, value, attributes),
  );
  plan.edit(tag.file, edits, tag.check);
}

// ---- All of it ----

/** Why something wasn't written, or the error itself if it's another one. */
export function reasonFor(error: unknown, root: string) {
  const why: Reason | undefined =
    error instanceof Broken
      ? "broken"
      : error instanceof Unclear
        ? "unclear"
        : error instanceof Different
          ? "different"
          : error instanceof Locked
            ? "locked"
            : undefined;
  if (!why) throw error;
  return {
    why,
    ...(error instanceof Broken && { file: relative(root, error.file) }),
  };
}

/** An answer, with the files that are different for it. */
export type Answer = SaveAnswer & { files: string[] };

/** Saves what it can, and says what's left. */
export function save(
  root: string,
  request: SaveRequest,
  aliases?: Aliases,
): Answer {
  const project = new Project(realpathSync(root), aliases);
  const plan = new Plan();
  const answer: Answer = {
    changes: false,
    wrote: false,
    marks: [],
    files: [],
  };
  const whyOf = (error: unknown) => reasonFor(error, project.root);
  const left: string[] = [];
  for (const mark of request.marks)
    try {
      putMark(project, mark, plan);
      answer.marks.push(mark.key);
    } catch (error) {
      Object.assign(answer, whyOf(error));
      left.push(mark.key);
    }
  try {
    const next = savedChanges(request, left);
    putChanges(project, { ...request, next }, plan);
    answer.changes = true;
    answer.files = plan.carryOut().map((path) => relative(project.root, path));
    answer.wrote = answer.files.length > 0;
  } catch (error) {
    return {
      changes: false,
      wrote: false,
      marks: [],
      files: [],
      ...whyOf(error),
    };
  }
  return answer;
}

// ---- What may be asked ----

const isName = (name: unknown): name is string =>
  typeof name === "string" && /^[\w$-]{1,60}$/.test(name);

/** Where a file is, as an app or the library has it. */
const isFile = (path: unknown) =>
  typeof path === "string" &&
  path.length < 200 &&
  /^(https?:\/\/[\w.:[\]-]+)?(\/[\w-][\w.-]*)+$/.test(path);

/** Only names, numbers, plain words and yes or no, a few levels deep. */
function areValues(value: unknown, depth = 0): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return true;
  if (typeof value === "string") return /^[\w -]{0,60}$/.test(value);
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return (
    depth < 4 &&
    Object.entries(value).every(
      ([key, value]) =>
        isName(key) &&
        key !== "__proto__" &&
        // Which file a sound is, where no other sound has it.
        ((key === "real" && isFile(value)) || areValues(value, depth + 1)),
    )
  );
}

const isTagName = (tag: unknown) =>
  typeof tag === "string" && /^[A-Za-z][\w-]{0,80}$/.test(tag);

const isPlace = (place: unknown): place is string =>
  typeof place === "string" && PLACE.test(place) && !place.includes("..");

const isMade = ({
  made,
  code,
  column,
}: {
  made?: unknown;
  code?: unknown;
  column?: unknown;
}) =>
  (made === undefined || typeof made === "number") &&
  (column === undefined || (Number.isInteger(column) && Number(column) > 0)) &&
  (code === undefined || (typeof code === "string" && code.length < 20));

/** The request, if that's all it is. */
export function asked(from: unknown): SaveRequest | undefined {
  const { given, next, marks, hover, preset } = (from ??
    {}) as Partial<SaveRequest>;
  const isObject = (value: unknown) => typeof value === "object" && !!value;
  if (
    !isObject(given) ||
    !isObject(next) ||
    !areValues(given) ||
    !areValues(next) ||
    !Array.isArray(marks) ||
    marks.length > 200 ||
    (preset !== undefined && !isPreset(preset)) ||
    (hover !== undefined && (!isHover(hover?.given) || !isHover(hover.next)))
  )
    return undefined;
  const isRight = marks.every(
    (mark: Partial<Mark> | null) =>
      isName(mark?.key) &&
      (mark.name === undefined
        ? mark.hover !== undefined
        : mark.name === null || isName(mark.name)) &&
      (mark.hover === undefined || /^(on|off|none)$/.test(mark.hover)) &&
      isPlace(mark.place) &&
      isMade(mark) &&
      isTagName(mark.tag) &&
      (mark.within === undefined || typeof mark.within === "string") &&
      (mark.through === undefined ||
        (isPlace(mark.through?.place) &&
          isMade(mark.through) &&
          isTagName(mark.through.tag))) &&
      typeof mark.text === "string" &&
      !!mark.attributes &&
      typeof mark.attributes === "object",
  );
  return isRight
    ? {
        given: given!,
        next: next!,
        marks,
        ...(hover && { hover: { given: hover.given, next: hover.next } }),
        ...(preset && { preset }),
      }
    : undefined;
}
