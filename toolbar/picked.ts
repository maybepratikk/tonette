import {
  changedOnly,
  nameFor,
  type Part,
  type Parts,
} from "@/lib/studio/parts";
import { about, soundNames } from "@/lib/sound/about";
import { soundIds, type SoundId } from "@/lib/sound/sounds";
import type { Options } from "../package/types/vanilla";
import { ANY, givenTo, hoverSaid } from "../runtime/listen";
import { NONE } from "../runtime/sounds";
import {
  allOf,
  aloneOf,
  callOf,
  cap,
  everything,
  isPart,
  likeIt,
  partOf,
  playsItself,
  settle,
  short,
  shown,
  textAlone,
  toldOf,
  usualOf,
  withAttribute,
  wordFor,
} from "./find";
import type { Heard } from "./heard";
import { originOf, type Origin } from "./origin";

// What someone can change of an element they picked: the sounds it plays, by
// itself and from its code, and for each everything like it or only this one.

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
  const together = usual && about[usual]?.control;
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
