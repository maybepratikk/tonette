import { useEffect, useMemo, useState } from "react";
import type { Given } from "@/lib/studio/changes";
import { changedOnly, type Parts } from "@/lib/studio/parts";
import { same } from "@/lib/studio/saved";
import { soundIds, type SoundId } from "@/lib/sound/sounds";
import { starting, useStudio } from "@/lib/studio/store";
import { allOf, everything, shown, usualOf } from "./find";
import { declared } from "./heard";
import type { Options } from "../package/types/vanilla";
import { ANY, FIELD, givenTo } from "../runtime/listen";
import { NONE, onPlay } from "../runtime/sounds";

// Which sounds this app uses, so the panel lists those and not all 44. A sound
// is in use when something on the page has it, when the app has played it, or
// when its code or an edit is about it. What other pages use is remembered.

const KEY = "tonette-used";
/** How many days of work something stays listed after it was last seen. */
const KEEP = 10;
const NO_PARTS: Parts = {};
const LOOK = 1000;
const SELDOM = 4000;

interface Seen {
  /** The last day it was open, and how many of those there were. */
  day: string;
  days: number;
  /** On which of them each sound was last seen. */
  on: Partial<Record<string, number>>;
}

const isSound = (name: string | null | undefined): name is SoundId =>
  soundIds.includes(name as SoundId);

/** The names a preset has besides those. */
let more: string[] = [];
const isNamed = (name: string | null | undefined): name is string =>
  isSound(name) || more.includes(name!);

let seen: Seen | undefined;
/** What was seen before, by the days someone worked here, so a break is none. */
function memory() {
  if (!seen) {
    try {
      seen = JSON.parse(localStorage.getItem(KEY) ?? "null") as Seen;
    } catch {}
    seen ??= { day: "", days: 0, on: {} };
  }
  const day = new Date().toDateString();
  if (seen.day !== day) seen = { ...seen, day, days: seen.days + 1 };
  return seen;
}

/** Gives true when one of them is new. */
function remember(ids: Iterable<string>) {
  const now = memory();
  const fresh = [...ids].filter((id) => now.on[id] !== now.days);
  if (!fresh.length) return false;
  for (const id of fresh) now.on[id] = now.days;
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {}
  return true;
}

const remembered = () => {
  const { days, on } = memory();
  return [...soundIds, ...more].filter(
    (id) => days - (on[id] ?? -Infinity) < KEEP,
  );
};

/** What the page has, and how many of each can be seen. */
function onPage(options: Options, parts: Parts, counting: boolean) {
  const counts = new Map<string, number>();
  // What was picked and changed plays something else by now.
  const own = new Map(
    Object.values(changedOnly(parts)).flatMap(({ where, from }) =>
      where && !where.call
        ? allOf(where).map((element) => [element, [from]] as const)
        : [],
    ),
  );
  const all = everything(`${ANY}, ${FIELD}, [data-sound], [data-plays]`);
  for (const element of all) {
    const given = givenTo(element);
    const usual =
      own.has(element) || given === NONE
        ? null
        : given
          ? given
          : usualOf(element, options);
    const names = [
      usual,
      ...(own.get(element) ?? []),
      ...(declared(element) ?? []),
    ].filter(isNamed);
    const one = counting && names.length && shown([element]).length;
    for (const id of new Set(names))
      counts.set(id, (counts.get(id) ?? 0) + (one || 0));
  }
  // It's there before anything opens it.
  if (!counts.has("dialog") && everything("dialog").length)
    counts.set("dialog", 0);
  return counts;
}

export interface InUse {
  /** By name, with those that a preset of the library has besides ours. */
  ids: string[];
  /** How many there are on this page. */
  counts: Partial<Record<string, number>>;
  /** Everything the preset has besides ours. */
  more: string[];
}

export function useInUse(given: Given, options: Options, open: boolean): InUse {
  const { edits, detached, parts = NO_PARTS } = useStudio();
  const [found, setFound] = useState<Omit<InUse, "more">>({
    ids: [],
    counts: {},
  });

  useEffect(() => {
    more = Object.keys(given.under ?? {});
    const look = () => {
      if (document.hidden) return;
      const here = onPage(options, parts, open);
      remember(here.keys());
      const next = { ids: remembered(), counts: Object.fromEntries(here) };
      setFound((now) => (same(now, next) ? now : next));
    };
    // Not while the app is still being drawn.
    const soon = setTimeout(look, open ? 0 : 300);
    const timer = setInterval(look, open ? LOOK : SELDOM);
    const off = onPlay((name) => {
      if (isNamed(name) && remember([name]))
        setFound((now) => ({ ...now, ids: remembered() }));
    });
    return () => {
      clearTimeout(soon);
      clearInterval(timer);
      off();
    };
  }, [options, parts, open, given.under]);

  return useMemo(() => {
    const start = starting();
    // One with every sound in it says nothing about which are used.
    const { sounds = {}, under = {}, changes = {} } = given;
    const extra = Object.keys(under);
    const ofApp = soundIds.every((id) => id in sounds) ? {} : sounds;
    const isEdited = (id: SoundId) =>
      !same([edits[id], detached[id]], [start.edits[id], start.detached[id]]);
    return {
      more: extra,
      counts: found.counts,
      ids: [
        ...soundIds.filter(
          (id) =>
            found.ids.includes(id) ||
            Object.hasOwn(changes, id) ||
            Object.hasOwn(ofApp, id) ||
            isEdited(id),
        ),
        ...extra.filter(
          (name) =>
            found.ids.includes(name) ||
            Object.hasOwn(changes, name) ||
            !same(parts[name], start.parts?.[name]),
        ),
      ],
    };
  }, [found, given, edits, detached, parts]);
}
