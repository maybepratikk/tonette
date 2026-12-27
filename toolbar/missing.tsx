import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { Swap } from "@/components/swap";
import { nameFor, type Part, type Parts, type Where } from "@/lib/studio/parts";
import { soundNames } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";
import { partsBefore } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { copy } from "./copy";
import {
  allOf,
  aloneOf,
  describe,
  everything,
  partOf,
  shown,
  textAlone,
  usualKind,
  wordFor,
} from "./find";
import type { Heard } from "./heard";
import { IconChevronDownMedium } from "./icons";
import { ANY, FIELD, givenTo, OURS } from "../runtime/listen";
import { promptForMissing } from "./prompt";
import { functionsIn, originOf, propsOf, steady } from "./origin";
import { gently, ROW } from "./selection";
import { onPlay } from "../runtime/sounds";
import { sourceOf } from "./source";

// The parts of an app that have no fitting sound yet: a button that says it
// deletes but only taps, and what can be pressed and says nothing at all. Words
// are only a hint, so it lists what's hard to read in another way, and forgets
// what someone says is fine, or what turned out to open something first.

/** What a button does that starts with these. In between they often don't. */
const SAYS: [SoundId, RegExp][] = [
  ["copy", /^cop(y|ied)\b/i],
  ["delete", /^(delete|remove|(move )?to trash)\b/i],
  ["success", /^save\b(?! +\S*\d)/i],
  ["send", /^send\b/i],
  ["add", /^add to\b/i],
  ["undo", /^(undo|restore)\b/i],
  ["like", /^(like|favou?rite)\b/i],
  ["refresh", /^(refresh|reload)\b/i],
];
/** It asks for something first, as most apps say it. */
const ASKS = /(…|\.\.\.)$/;

const LOOK = 1500;
/** More than this at once is for an agent. */
const MOST = 8;
/** And more than this is only more of the same. */
const ENOUGH = 50;

export interface Missing {
  id: string;
  /** What's on it. */
  name: string;
  /** The one that would fit. */
  sound: SoundId;
  key: string;
  elements: Element[];
  /** What the panel has it as. That takes a look at the whole page. */
  part: () => Part;
  /** The file and line it's written at, once they're known. */
  source?: string;
}

const NOTHING: Missing[] = [];

/** Once it's open, as before that there's no knowing how tall it is. */
const OPENED = 270;

/** Scrolls the panel to all of something, or as far as its top stays there. */
function showAll(element: HTMLElement) {
  let pane = element.parentElement;
  while (pane && !/auto|scroll/.test(getComputedStyle(pane).overflowY))
    pane = pane.parentElement;
  if (!pane) return;
  const { top, bottom } = pane.getBoundingClientRect();
  const it = element.getBoundingClientRect();
  const by = Math.min(it.bottom - bottom, it.top - top);
  if (by > 0) pane.scrollBy({ top: by, behavior: gently() });
}

const KEY = "tonette-fine";
let fine: string[] | undefined;
const allFine = () => {
  try {
    fine ??= JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
  } catch {}
  return (fine ??= []);
};

const wordsOn = (element: Element) =>
  textAlone(element) || (element.getAttribute("title") ?? "");

/** What it's known by, also once its code is on another line. */
function idOf(element: Element) {
  const { owner = "", component } = originOf(element);
  return `${owner} ${component ?? element.localName} ${wordsOn(element)}`;
}

/** Someone says it's only a press, or its press opened something. */
export function isFine(element: Element) {
  const id = idOf(element);
  if (allFine().includes(id)) return;
  fine = [...allFine(), id].slice(-200);
  try {
    localStorage.setItem(KEY, JSON.stringify(fine));
  } catch {}
}

/** The sound that would fit, if that's as good as certain. */
function fitting(element: Element): SoundId | undefined {
  const words = wordsOn(element);
  if (element.matches(ANY)) {
    if (usualKind(element) !== "tap" || ASKS.test(words)) return undefined;
    return SAYS.find(([, says]) => says.test(words))?.[0];
  }
  // Made to be pressed, but nothing on it says so.
  const isPressed =
    functionsIn(propsOf(element)?.onClick).length > 0 &&
    getComputedStyle(element).cursor === "pointer" &&
    !element.closest(`${ANY}, ${FIELD}, label`) &&
    !element.querySelector(`${ANY}, ${FIELD}`);
  if (!isPressed || !words) return undefined;
  return SAYS.find(([, says]) => says.test(words))?.[0] ?? "tap";
}

export function findMissing(
  parts: Parts,
  heard: (element: Element) => Heard,
): Missing[] {
  const found = new Map<Element, SoundId>();
  // They come in the order of the page, so only the last one can be around it.
  let last: Element | undefined;
  for (const element of everything()) {
    if (last?.contains(element)) continue;
    const sound = fitting(element);
    if (!sound || element.closest("[data-sound], [data-plays]")) continue;
    if (
      element.matches(":disabled, [aria-disabled=true]") ||
      allFine().includes(idOf(element)) ||
      partOf(element, parts) ||
      heard(element).names.length ||
      !shown([element]).length
    )
      continue;
    found.set(element, sound);
    last = element;
  }

  // The rows of a list are made in one place, and do the same.
  const together = new Map<string | Element, Element[]>();
  for (const [element, sound] of found) {
    const site = steady(originOf(element).site);
    const place = site ? `${sound} ${site}` : element;
    const there = together.get(place);
    if (there) there.push(element);
    else together.set(place, [element]);
  }

  const taken = { ...partsBefore(), ...parts };
  const missing: Missing[] = [];
  for (const like of together.values()) {
    const [first] = like;
    const origin = originOf(first);
    const was = usualKind(first);
    const where: Where = {
      ...describe(first, origin, { by: "source" }, was),
      count: like.length,
    };
    // Unless something else is made there too.
    const isList = like.length > 1 && allOf(where).length === like.length;
    for (const element of isList ? [first] : like) {
      if (missing.length === ENOUGH) return missing;
      const words = wordsOn(element);
      const few = (count: number) => words.split(" ").slice(0, count).join(" ");
      const key = nameFor(few(2), origin.component ?? wordFor(element), taken);
      const part: Part = {
        label: few(2),
        from: was,
        before: { from: was },
      };
      taken[key] = part;
      const elements = isList ? like : [element];
      missing.push({
        // With the name, as others can have the same words.
        id: `${key} ${idOf(element)} ${elements.length}`,
        name: isList ? few(3) : words,
        sound: found.get(element)!,
        key,
        elements,
        part() {
          const { source } = this;
          const it = isList ? where : aloneOf(element, was);
          return { ...part, where: { ...it, source, asks: true } };
        },
      });
    }
  }
  return missing;
}

/** Looks now and then, as long as someone can see it. */
export function useMissing(
  on: boolean,
  parts: Parts,
  heard: (element: Element) => Heard,
) {
  // Nothing until it has looked.
  const [all, setAll] = useState<Missing[]>();
  // One that opens something keeps the sound for that.
  useEffect(
    () =>
      onPlay((name, by) => {
        if (by && (name === "dialog" || name === "open") && !by.closest(OURS))
          if (givenTo(by) === null && usualKind(by) === "tap") isFine(by);
      }),
    [],
  );
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      const started = performance.now();
      const next = document.hidden ? undefined : findMissing(parts, heard);
      // On a page with very much on it, less often.
      const took = performance.now() - started;
      timer = setTimeout(look, Math.max(LOOK, took * 40));
      if (!next) return;
      setAll((now) =>
        now?.length === next.length &&
        now.every(
          ({ id, elements }, i) =>
            id === next[i].id && elements[0] === next[i].elements[0],
        )
          ? now
          : next,
      );
    };
    // Once the panel has opened.
    timer = setTimeout(look, 300);
    return () => clearTimeout(timer);
  }, [on, parts, heard]);
  return all;
}

/** One row that says how many, and the list in it. */
export function MissingSounds({
  all: found,
  open,
  onToggle,
  onPoint,
  onFix,
}: {
  all: Missing[] | undefined;
  open: boolean;
  onToggle: () => void;
  /** Which one to show on the page. */
  onPoint: (one?: Missing) => void;
  onFix: (one: Missing) => void;
}) {
  const [copied, setCopied] = useState(false);
  const all = found ?? NOTHING;
  // Still there while it closes.
  const [kept, setKept] = useState(all);
  if (all.length && all !== kept) setKept(all);
  const isNone = !all.length;
  const whole = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // The files take a moment to look up, and copying can't wait for that.
  useEffect(() => {
    if (!open) return;
    for (const one of all) {
      const { siteAt, site, file } = originOf(one.elements[0]);
      void sourceOf(siteAt ?? site ?? file).then((source) => {
        one.source = source;
      });
    }
  }, [open, all]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const more = kept.length - MOST;
  return (
    // Always there, so that nothing moves once it has looked.
    <div ref={whole}>
      <button
        type="button"
        disabled={isNone}
        aria-expanded={open && !isNone}
        title="Parts of this page whose sound doesn’t say what they do, or that have none"
        onClick={() => {
          onToggle();
          if (!open)
            setTimeout(() => whole.current && showAll(whole.current), OPENED);
        }}
        className={cn(ROW, "enabled:hover:bg-control-hover")}
      >
        Missing sounds
        <span className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
          {isNone ? (
            <span className="pr-1">{found && "None"}</span>
          ) : (
            <>
              {all.length}
              {all.length === ENOUGH && "+"}
              <IconChevronDownMedium
                size={18}
                className={cn(
                  "transition-[rotate] duration-200 ease-out",
                  open && "rotate-180",
                )}
              />
            </>
          )}
        </span>
      </button>
      <Collapse open={open && !isNone}>
        <div
          ref={list}
          onPointerLeave={() => onPoint()}
          className="flex flex-col gap-1.5 pt-1.5"
        >
          {kept.slice(0, MOST).map((one) => {
            const { id, name, sound, elements } = one;
            return (
              <button
                key={id}
                type="button"
                title={`Give it ${soundNames[sound]}`}
                onPointerEnter={() => onPoint(one)}
                onFocus={() => onPoint(one)}
                onBlur={() => onPoint()}
                onClick={() => onFix(one)}
                className={cn(ROW, "gap-3 pr-3.5 hover:bg-control-hover")}
              >
                <span className="min-w-0 truncate">
                  {name}
                  {elements.length > 1 && (
                    <span className="text-muted-foreground tabular-nums">
                      {" "}
                      × {elements.length}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {soundNames[sound]}
                </span>
              </button>
            );
          })}
          <div className="flex h-8 items-center justify-between pl-3.5 text-xs text-muted-foreground pointer-coarse:h-10">
            <span>
              {more > 0 &&
                `And ${more}${kept.length === ENOUGH ? "+" : ""} more`}
            </span>
            <button
              type="button"
              title="For your coding agent, with all of them"
              onClick={async () => {
                const root = list.current!.getRootNode() as ShadowRoot;
                setCopied(
                  await copy(
                    promptForMissing(
                      all.map((one) => ({ ...one, part: one.part() })),
                    ),
                    root,
                  ),
                );
              }}
              className={buttonClass(
                "icon",
                "w-auto px-3.5 text-xs text-foreground pointer-coarse:w-auto",
              )}
            >
              <Swap swapped={copied} to="Copied">
                Copy prompt
              </Swap>
            </button>
          </div>
        </div>
      </Collapse>
    </div>
  );
}
