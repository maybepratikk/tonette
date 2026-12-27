import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconChevronDownMedium,
  IconChevronLeftMedium,
  IconSquareCursor,
} from "@/components/icons";
import { Segmented } from "@/components/segmented";
import { SoundMenu } from "@/components/panel/sound-menu";
import { SwitchTrack } from "@/components/switch";
import {
  changedOnly,
  hasOwn,
  isChanged,
  isOutcome,
  nameInCode,
  partSound,
  plain,
  type Part,
  type Parts,
} from "@/lib/studio/parts";
import { about, soundGroups, soundNames } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";
import {
  hearFirst,
  keepUp,
  learn,
  partsBefore,
  pick,
  playInstead,
  playsNow,
  preview,
  read,
  select,
  turnHoverOf,
  turnHoverOn,
  useStudio,
} from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import {
  allOf,
  partOf,
  playsItself,
  shown,
  textAlone,
  withAttribute,
} from "./find";
import type { Heard } from "./heard";
import { isFine, type Missing } from "./missing";
import { canHover, givenTo, hoversItself, setNames } from "../runtime/listen";
import type { Options } from "../package/types/vanilla";
import { Outlines } from "./outlines";
import { pickedFrom, type Picked, type Plays, type Scope } from "./picked";
import { Picker } from "./picker";
import { lookingFor, placeOf } from "./place";
import { hovers, without } from "./pointing";
import { NONE, playHover, setPanelSounds } from "../runtime/sounds";
import { sourceOf } from "./source";
import { mayDo, suiting } from "./suggest";

// Select: click a thing, choose its sound. The toolbar has it in people's apps
// and the site's own panel on its page.

const LOOK = 500;
export const gently = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
const NO_PARTS: Parts = {};

const unlessSame = (all: Element[], next: Element[]) =>
  all.length === next.length && all.every((one, i) => one === next[i])
    ? all
    : next;

/** Has the page play what the panel has, as long as the panel is there. */
export function usePlaying(known: Parts, given?: unknown) {
  const { sounds } = useStudio();
  useEffect(() => {
    const own = Object.entries(known).map(([key, part]) => [
      key,
      partSound(sounds, part),
    ]);
    setPanelSounds({ ...sounds, ...Object.fromEntries(own) });
    // One that only differs on hover plays what it would without that.
    const changed = changedOnly(known);
    setNames((element) => {
      const key = partOf(element, changed);
      if (!key || playsItself(element)) return givenTo(element);
      const part = known[key];
      if (nameInCode(key, part) === null) return null;
      // Its code has it by now, for when it's known to have worked.
      const said = element.getAttribute("data-plays")?.split(/\s+/);
      if (isOutcome(part) && said?.includes(hasOwn(part) ? key : part.from!))
        return givenTo(element);
      return part.from === null ? NONE : key;
    });
  }, [sounds, known, given]);
  useEffect(
    () => () => {
      setNames();
      setPanelSounds();
    },
    [],
  );
}

/** What's selected, and what the panel shows for it. */
export function useSelection({
  open,
  options,
  show,
  covers,
  heard,
}: {
  /** Whether the panel is. */
  open: boolean;
  /** What makes a sound besides the usual. */
  options: Options;
  show: (open: boolean) => void;
  /** Whether the panel is over most of the page. */
  covers: () => boolean;
  /** What an element's code plays, where someone listens for that. */
  heard?: (element: Element) => Heard;
}) {
  const studio = useStudio();
  const { all, active, alone, picked: on } = studio;
  const parts = studio.parts ?? NO_PARTS;
  const { hover, pointing } = studio;
  // With the one it's on, which may not have changed yet.
  const known = useMemo(
    () => (on ? { [on.key]: on.part, ...parts } : parts),
    [on, parts],
  );

  const [picking, setPicking] = useState(false);
  const [taken, setTaken] = useState<Picked | null>(null);
  const [showing, setShowing] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const isIt = ({ key, sound }: Scope) =>
    on ? key === on.key : !all && alone && sound === active;
  // Of the sounds it plays, the one the panel is on.
  const playing = taken?.plays.find(({ scopes }) => scopes.some(isIt));
  const scope = playing?.scopes.find(isIt);
  const part: Part | undefined = on && known[on.key];
  const isOn = !!(scope || part);

  const take = (scope: Scope, from: Plays) => {
    // One of them starts out as they all are by now.
    const whole = from.scopes.find(({ id }) => id === "all")?.key;
    const now = whole && parts[whole];
    if (scope.id === "only" && now && isChanged(now)) keepUp(scope.key!, now);
    if (scope.id === "only" && now && !(scope.key! in parts)) {
      const { from, edits, detached } = now;
      Object.assign(scope.part!, { from, edits, detached });
      scope.part!.before = { from, edits, detached };
    }
    if (scope.key) pick(scope.key, plain(scope.part!));
    else select(scope.sound!, true);
    setShowing(true);
  };

  const begin = (plays: Plays) =>
    take(
      plays.scopes.find(({ id }) => id === plays.first)!,
      plays,
    );

  /** Finds out where these are in the code, as it's now. */
  const locate = (scopes: Pick<Scope, "key" | "part" | "elements">[]) => {
    for (const { key, part, elements } of new Set(scopes)) {
      if (!part?.where) continue;
      lookingFor(
        placeOf(part.where, elements()).then((at) => {
          Object.assign(part.where!, { at });
          learn(key!, { at });
        }),
      );
    }
  };
  /** The same for all that was found of what was selected. */
  const locateAll = (found: Picked) => {
    locate(found.plays.flatMap(({ scopes }) => scopes).concat(found.scopes));
    // The files it's in take a moment to look up.
    void Promise.all([
      sourceOf(found.origin.insideAt ?? found.origin.inside),
      sourceOf(found.origin.siteAt ?? found.origin.site ?? found.origin.file),
    ]).then(([inside, used]) => {
      const scopes = found.plays.flatMap(({ scopes }) => scopes);
      for (const { id, key, part } of new Set([...scopes, ...found.scopes])) {
        if (!part?.where) continue;
        const where =
          id === "all" && inside
            ? { source: inside, used }
            : { source: used, used: undefined };
        Object.assign(part.where, where);
        learn(key!, where);
      }
    });
  };

  // What's on the page of it, looked for again now and then. When none of it
  // is there any more, there's nothing to be on.
  const [elements, setElements] = useState<Element[]>([]);
  const [count, setCount] = useState(0);
  const [here, setHere] = useState<string[]>([]);
  const everyOne = playing?.scopes.find(({ id }) => id === "all");
  useEffect(() => {
    const where = part?.where;
    const find = scope
      ? scope.elements
      : where
        ? () => allOf(where)
        : on && (() => withAttribute(on.key));
    const others = Object.entries(parts).filter(([, { where }]) => where);
    if (!find && !others.length) return;
    let missed = 0;
    const look = () => {
      if (document.hidden) return;
      // More may be known of it since.
      if (taken?.heard && scope && taken.element.isConnected) {
        const now = heard!(taken.element);
        if (JSON.stringify(now) !== JSON.stringify(taken.heard)) {
          const next = pickedFrom(
            taken.element,
            parts,
            options,
            now,
            partsBefore(on?.key),
          );
          setTaken(next);
          if (!next.plays.some(({ scopes }) => scopes.some(isIt)))
            begin(next.plays[next.first]);
          // It's a new one, that Save knows no place of yet.
          locateAll(next);
          return;
        }
      }
      if (find) {
        const next = shown(find());
        missed = next.length ? 0 : missed + 1;
        // A page can take a moment to draw the next thing.
        if (missed > 1 && (scope || where)) {
          setTaken(null);
          select("all");
          return;
        }
        setElements((now) => unlessSame(now, next));
        setCount(
          !scope || !everyOne || scope === everyOne
            ? next.length
            : shown(everyOne.elements()).length,
        );
      }
      const there = others
        .filter(([, { where }]) => shown(allOf(where!)).length)
        .map(([key]) => key);
      setHere((now) => (now.join() === there.join() ? now : there));
    };
    look();
    const timer = setInterval(look, LOOK);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, everyOne, on?.key, parts, taken]);

  // ---- Picking ----

  const row = useRef<HTMLDivElement>(null);
  const cancel = useCallback(() => {
    setPicking(false);
    if (!open) show(true);
  }, [open, show]);
  const start = () => {
    if (picking) return setPicking(false);
    setPicking(true);
    setShowing(false);
    if (covers()) show(false);
  };
  const onPick = (element: Element, keyboard: boolean) => {
    cancel();
    setAdjusting(false);
    const found = pickedFrom(
      element,
      parts,
      options,
      heard?.(element),
      partsBefore(),
    );
    setTaken(found);
    // Clear of the panel, where that's a sheet over most of the page.
    const { top, bottom } = element.getBoundingClientRect();
    if (covers() && bottom > innerHeight * 0.3)
      window.scrollBy({
        top: top - 72,
        behavior: gently(),
      });
    begin(found.plays[found.first]);
    if (keyboard)
      setTimeout(() => row.current?.querySelector("button")?.focus(), 50);
    locateAll(found);
  };
  /** Gives one that has no fitting sound the one that would. */
  const fix = (one: Missing) => {
    const { key, sound, source, elements } = one;
    const [element] = elements;
    setAdjusting(false);
    setTaken(null);
    if (elements.length === 1) {
      const found = pickedFrom(
        element,
        parts,
        options,
        heard?.(element),
        partsBefore(),
      );
      const [plays] = found.plays;
      setTaken(found);
      take(
        plays.scopes.find(({ id }) => id === "only")!,
        plays,
      );
    } else pick(key, one.part());
    setShowing(true);
    playInstead(sound);
    const { picked } = read();
    if (picked) {
      if (source) learn(picked.key, { source });
      locate([{ ...picked, elements: () => elements }]);
    }
    const { top, bottom } = element.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight)
      element.scrollIntoView({ block: "center", behavior: gently() });
  };
  // Back on the page, the outlines are only in the way.
  useEffect(() => {
    if (!showing) return;
    const hide = (event: PointerEvent) => {
      const inPanel = event
        .composedPath()
        .some((el) => el instanceof Element && el.matches("[data-menu-room]"));
      if (!inPanel) setShowing(false);
    };
    window.addEventListener("pointerdown", hide, true);
    return () => window.removeEventListener("pointerdown", hide, true);
  }, [showing]);

  /**
   * The app has played this, or a control its usual. Gives true when it's the
   * selected one's, so the panel stays with it.
   */
  const follow = (name: string, element: Element | null | undefined) => {
    if (!taken || !scope || !element || element !== taken.element) return false;
    const now = pickedFrom(
      element,
      parts,
      options,
      heard?.(element),
      partsBefore(on?.key),
    );
    const isName = ({ key, sound }: Scope) => (key ?? sound) === name;
    const next = now.plays.find(({ scopes }) => scopes.some(isName));
    // The press sounds first, and what comes after it is what counts.
    if (!next?.call) return !!playing?.call;
    setTaken(now);
    take(next.scopes.find(isName)!, next);
    return true;
  };

  // Pointing at it sounds once, whatever its press and its code play.
  const pointedAt = playing?.call
    ? taken!.scopes.find(({ id }) => id === "only")
    : (scope ?? (part?.where?.call ? undefined : on));
  const plays = playsNow(studio);
  const unsure = !!scope && plays === null && !!taken?.heard?.unsure;
  const adjusted = part ? hasOwn(part) : plays === undefined;
  const asks = taken && scope ? taken.asks : !!part?.where?.asks;
  /** What someone says it does. */
  const answer = (sound: SoundId) => {
    const only = playing?.scopes.find(({ id }) => id === "only");
    // Buttons that say other things do other things. The rows of a list, made
    // in one place, all do the same.
    const differ =
      !!scope?.sound ||
      (scope?.part?.where?.by !== "source" &&
        new Set(elements.map(textAlone)).size > 1);
    if (only && scope !== only && plays === "tap" && sound !== "tap" && differ)
      take(only, playing!);
    // Asked and answered, so it isn't missing one.
    if (sound === "tap") elements.forEach(isFine);
    playInstead(sound);
  };
  return {
    known,
    follow,
    fix,
    /** Whether it's only known to be silent until its code plays something. */
    unsure: unsure && !taken!.heard!.tried,
    /** What it's called on the page. */
    name: isOn ? (scope ? scope.name : part!.label) : undefined,
    /** The ones to pick from the list: those that are here or in the code. */
    listed: Object.fromEntries(
      Object.entries(known)
        .filter(
          ([key, { where }]) => !where || key === on?.key || here.includes(key),
        )
        .map(([key, { label }]) => [key, label]),
    ),
    picking,
    /** Goes behind the panel. */
    overlay: (
      <>
        {picking && <Picker onPick={onPick} onCancel={cancel} />}
        {showing && open && !picking && isOn && (
          <Outlines elements={elements} />
        )}
      </>
    ),
    button: (
      <button
        type="button"
        aria-pressed={picking}
        title="Click something on the page to choose its sound"
        onClick={start}
        className={buttonClass(
          "quiet",
          cn("h-9", picking && "bg-fill hover:bg-fill"),
        )}
      >
        <IconSquareCursor size={18} />
        Select
      </button>
    ),
    adjusting: adjusting && plays !== null,
    rows: isOn && (
      <div
        key={on?.key ?? active}
        ref={row}
        onPointerOver={() => setShowing(true)}
        className="flex flex-col gap-1.5 p-3"
      >
        <button
          type="button"
          onClick={() => {
            setTaken(null);
            select("all");
          }}
          className={buttonClass(
            "icon",
            "-mt-1 h-7 w-auto self-start pr-3 pl-1.5 text-xs pointer-coarse:h-9 pointer-coarse:w-auto",
          )}
        >
          <IconChevronLeftMedium size={18} />
          All sounds
        </button>
        {playing && taken!.plays.length > 1 && (
          <Which
            all={taken!.plays}
            value={playing}
            onChange={(next) => {
              begin(next);
              preview();
            }}
          />
        )}
        {scope &&
          (count > 1 || playing!.call) &&
          playing!.scopes.length > 1 && (
            <Segmented
              label="Which ones"
              options={[
                {
                  value: "all",
                  label: playing!.call ? "Everywhere" : `All ${count}`,
                },
                { value: "only", label: "Just this one" },
              ]}
              value={scope.id}
              onChange={(id) =>
                take(
                  playing!.scopes.find((one) => one.id === id)!,
                  playing!,
                )
              }
            />
          )}
        <SoundRow
          does={asks}
          onAnswer={answer}
          unsure={unsure && !taken!.heard!.tried}
          plays={plays}
          from={part ? part.from : (plays ?? active)}
          adjusted={adjusted}
          suits={
            asks
              ? mayDo(taken ? textOn(taken.element) : part!.where!.text)
              : suiting(
                  taken?.word ?? part?.where?.kind,
                  active,
                  on,
                  playing ? playing.call : part?.where?.call,
                )
          }
        />
        {hover && pointedAt && (
          <HoverRow
            element={taken?.element.isConnected ? taken.element : elements[0]}
            of={pointedAt}
            parts={parts}
            pointing={pointing}
          />
        )}
        <Row
          label="Adjust"
          open={adjusting && plays !== null}
          disabled={plays === null}
          onClick={(row) => {
            setAdjusting(!adjusting);
            // In a short window there'd be almost nothing of them to see.
            const scroller = row.closest(".overflow-y-auto")!;
            if (!adjusting && scroller.clientHeight < 280)
              setTimeout(() => {
                const by =
                  row.getBoundingClientRect().top -
                  scroller.getBoundingClientRect().top;
                scroller.scrollBy({ top: by - 6, behavior: "smooth" });
              }, 220);
          }}
        />
        {unsure && (
          <p
            role="status"
            className="px-3.5 pt-1 text-xs text-pretty text-muted-foreground"
          >
            {taken!.heard!.tried
              ? "Nothing played when you pressed it."
              : "Its code may play a sound. Press it once to see which."}
          </p>
        )}
      </div>
    ),
  };
}

export const ROW =
  "flex h-9 w-full items-center justify-between rounded-full bg-control pr-2.5 pl-3.5 text-xs text-foreground inner-ring transition-[background-color,color] duration-150 ease-out pointer-coarse:h-11";

function Row({
  label,
  open,
  disabled,
  onClick,
}: {
  label: string;
  open: boolean;
  disabled: boolean;
  onClick: (row: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      // Not `disabled`, which would drop the focus.
      aria-disabled={disabled}
      onClick={(e) => !disabled && onClick(e.currentTarget)}
      className={cn(
        ROW,
        disabled ? "cursor-default text-label" : "hover:bg-control-hover",
      )}
    >
      {label}
      <IconChevronDownMedium
        size={18}
        className={cn(
          "transition-[rotate] duration-200 ease-out",
          !disabled && "text-muted-foreground",
          open && "rotate-180",
        )}
      />
    </button>
  );
}

/** Whether pointing at it sounds, for all of them or only this one. */
function HoverRow({
  element,
  of: { key, part, sound },
  parts,
  pointing,
}: {
  /** One of them. */
  element: Element | undefined;
  of: Pick<Scope, "key" | "part" | "sound">;
  parts: Parts;
  pointing: { [name: string]: boolean } | undefined;
}) {
  // What the code calls it, for a kind of thing or a sound of the app's own.
  const name = sound ?? (part?.where ? undefined : key);
  const [on, usual] = useMemo(() => {
    if (!element || !canHover(element)) return [];
    if (name !== undefined) {
      const usual = hoversItself(element, sound ? null : name);
      return [pointing?.[name] ?? usual, usual];
    }
    // All of them don't go by one that differs.
    const rest = Object.fromEntries(
      Object.entries(without(parts, key!)).filter(
        ([, { where }]) => part!.where!.only || !where?.only,
      ),
    );
    const usual = hovers(element, rest, pointing);
    return [parts[key!]?.hover ?? usual, usual];
  }, [element, name, sound, key, part, parts, pointing]);
  if (on === undefined) return null;
  const turn = () => {
    const to = !on === usual ? undefined : !on;
    if (name !== undefined) turnHoverOf(name, to);
    else turnHoverOn(key!, plain(part!), to);
    if (!on) playHover();
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      title="A very quiet sound as you point at it"
      onClick={turn}
      className={cn(ROW, "group/switch shrink-0 hover:bg-control-hover")}
    >
      Hover sound
      <SwitchTrack on={on} />
    </button>
  );
}

/** Which of its sounds, for something that plays more than one. */
function Which({
  all,
  value,
  onChange,
}: {
  all: Plays[];
  value: Plays;
  onChange: (next: Plays) => void;
}) {
  const names = all.map(({ name }) => name);
  const choose = (name: string) =>
    onChange(all.find((one) => one.name === name)!);
  // As wide as the longest, side by side, or in a list where that's too much.
  const longest = Math.max(...names.map(({ length }) => length));
  if ((longest + 2) * names.length <= 44)
    return (
      <Segmented
        label="Which sound"
        silent
        options={names.map((name) => ({ value: name, label: name }))}
        value={value.name}
        onChange={choose}
      />
    );
  return (
    <SoundMenu
      label="Which sound"
      value={value.name}
      over
      groups={[{ items: names }]}
      nameOf={(name) => name}
      onChange={choose}
      buttonClassName={cn(ROW, "hover:bg-control-hover")}
    >
      {({ open, instant }) => (
        <>
          When it plays
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {value.name}
            <IconChevronDownMedium
              size={18}
              className={cn(
                "transition-[rotate] ease-out",
                instant ? "duration-0" : "duration-180",
                open && "rotate-180",
              )}
            />
          </span>
        </>
      )}
    </SoundMenu>
  );
}

type Option = SoundId | "none" | "more";

/** What's on it, also when that's only an icon with a name. A box has more. */
const textOn = (element: Element) =>
  element.querySelector("button, a, input")
    ? ""
    : `${textAlone(element)} ${element.getAttribute("aria-label") ?? ""} ${element.getAttribute("title") ?? ""}`;

/**
 * The sound it plays, and the ones to choose from. For something new that's
 * what it does, as that says which sound it is.
 */
function SoundRow({
  does,
  onAnswer,
  unsure,
  plays,
  from,
  adjusted,
  suits,
}: {
  /** Whether to ask what it does. */
  does: boolean;
  /** For an answer to that. Any other sound is simply played instead. */
  onAnswer: (sound: SoundId) => void;
  /** Whether its code may play one that nobody has heard yet. */
  unsure: boolean;
  plays: SoundId | null | undefined;
  /** The one it starts from, when it's adjusted. */
  from: SoundId | null;
  adjusted: boolean;
  /** The ones that go well with what it is. */
  suits: SoundId[];
}) {
  // All of them only once they're asked for.
  const [all, setAll] = useState(false);
  const soon = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(soon.current), []);
  const value: Option = (plays === undefined ? from : plays) ?? "none";
  const few = suits.includes(value as SoundId) || value === "none";
  const nameOf = (choice: Option) => {
    if (choice === "none") return "Silent";
    if (choice === "more") return "More sounds";
    return (does && !all && about[choice].does) || soundNames[choice];
  };
  // It's silent because nobody has said yet what it does.
  const isNew = does && value === "none" && !adjusted;
  const name = isNew
    ? "Choose"
    : value !== "none" && does && about[value as SoundId].does
      ? about[value as SoundId].does!
      : nameOf(value);
  return (
    <SoundMenu<Option>
      label={does ? "What does it do?" : "Sound"}
      value={value}
      over
      groups={
        all
          ? [
              { items: ["none"] },
              ...soundGroups.map(({ title, sounds }) => ({
                title,
                items: sounds,
              })),
            ]
          : [
              {
                items: does
                  ? [
                      ...(few ? [] : [value]),
                      ...suits,
                      ...(isNew ? [] : ["none" as const]),
                    ]
                  : [
                      "none",
                      ...(few ? [] : [value]),
                      ...suits.slice(0, few ? 6 : 5),
                    ],
              },
              { items: ["more"], quiet: true },
            ]
      }
      nameOf={nameOf}
      onPoint={(choice) => {
        clearTimeout(soon.current);
        // Not each one on the way to another.
        soon.current = setTimeout(
          () =>
            hearFirst(
              !choice || choice in soundNames
                ? (choice as SoundId | null)
                : null,
            ),
          choice ? 90 : 0,
        );
      }}
      onClose={() => setAll(false)}
      onChange={(choice) => {
        clearTimeout(soon.current);
        if (choice === "more") {
          setAll(true);
          return true;
        }
        if (does && !all && about[choice as SoundId]?.does)
          onAnswer(choice as SoundId);
        else playInstead(choice === "none" ? null : choice);
      }}
      buttonClassName={cn(ROW, "hover:bg-control-hover")}
    >
      {({ open, instant }) => (
        <>
          {does ? "What does it do?" : "Sound"}
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {unsure ? "Not heard yet" : adjusted ? `${name}, adjusted` : name}
            <IconChevronDownMedium
              size={18}
              className={cn(
                "transition-[rotate] ease-out",
                instant ? "duration-0" : "duration-180",
                open && "rotate-180",
              )}
            />
          </span>
        </>
      )}
    </SoundMenu>
  );
}
