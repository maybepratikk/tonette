import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createRoot, type Root } from "react-dom/client";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { HistoryKeys } from "@/components/panel/history";
import { useMorph } from "@/components/panel/morph";
import { PanelHead } from "@/components/panel/panel-head";
import { AllSounds, Setting } from "@/components/panel/panel-settings";
import {
  Groups,
  groupsFor,
  groupsWithout,
  More,
  onItsOwn,
} from "@/components/panel/setting-parts";
import { SwitchTrack } from "@/components/switch";
import shellStyles from "@/components/panel/panel.module.css";
import {
  hoverFrom,
  type Given,
  type Hover as Hovering,
} from "@/lib/studio/changes";
import { isReal, type Sound } from "@/lib/sound/engine";
import {
  changedOnly,
  isOutcome,
  nameInCode,
  plain,
  type Part,
} from "@/lib/studio/parts";
import { withPreset } from "@/lib/sound/files";
import { same } from "@/lib/studio/saved";
import { packageName, homeUrl } from "@/lib/site/site";
import { originals, type SoundId } from "@/lib/sound/sounds";
import {
  adopt,
  current,
  forget,
  hear,
  pick,
  learn,
  reword,
  savedAs,
  select,
  startFrom,
  starting,
  turnHover,
  useStudio,
  read,
} from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { useDrag } from "./drag";
import {
  justSaved,
  justUpdated,
  savingNow,
  whatItCan,
  type Can,
} from "./helper";
import { arrived, inPanel, ownOf, withPicked } from "./changes";
import { callOf, partOf } from "./find";
import { expect, heardFrom, lastHeard, leadsTo, wasNew, watch } from "./heard";
import { IconVolumeFull, IconVolumeOff } from "./icons";
import { useInUse } from "./in-use";
import { Keep } from "./keep";
import { MissingSounds, useMissing, type Missing } from "./missing";
import { useNewest } from "./newest";
import { Outlines } from "./outlines";
import { hovers } from "./pointing";
import { allFound } from "./place";
import { inCode, isDone, promptFor, toMark } from "./prompt";
import { saveAll, type Saved } from "./save";
import type { Options } from "../package/types/vanilla";
import { setPanelHover } from "../runtime/listen";
import { ROW, usePlaying, useSelection } from "./selection";
import styles from "./panel.module.css";
import {
  isMuted,
  NONE,
  onSettings,
  onPlay,
  playHover,
  setInstead,
  setMuted,
} from "../runtime/sounds";
import { Update } from "./update";

/** The most the page takes to have what was saved. */
const ARRIVED = 6000;

/** All of the panel's CSS. The build puts it here. */
declare const PANEL_CSS: string;

/** The settings that say most about a sound, by what it's made of. */
const mainOf = (sound: Sound): (keyof Sound)[] =>
  isReal(sound)
    ? ["pitch", "decay", "volume", "strike", "room"]
    : sound.tone > 0
      ? ["pitch", "decay", "volume", "click", "room"]
      : ["clickTone", "clickLength", "volume", "click", "room"];

function OneSound({ settled }: { settled: boolean }) {
  const { sound } = current(useStudio());
  const [more, setMore] = useState(false);
  const keys = mainOf(sound);
  return (
    <div>
      <div className="flex flex-col gap-1.5">
        {keys.map((key) => (
          <Setting key={key} control={onItsOwn(key)} settled={settled} />
        ))}
      </div>
      <More open={more} onToggle={() => setMore(!more)} className="mt-1.5">
        {/* Something real has no use for some of the groups. */}
        <Groups of={groupsFor(sound, groupsWithout(keys))}>
          {(control) => (
            <Setting key={control.key} control={control} settled={settled} />
          )}
        </Groups>
      </More>
    </div>
  );
}

/** One switch, as it's one sound. */
function Hover({ on }: { on: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      title="A very quiet sound as you point at buttons, links, tabs and menu items"
      onClick={() => {
        turnHover(!on);
        if (!on) playHover();
      }}
      className={cn(ROW, "group/switch shrink-0 hover:bg-control-hover")}
    >
      Hover sounds
      <SwitchTrack on={on} />
    </button>
  );
}

/** What's at a point, with what's inside other tools' shadow roots. */
function at(
  x: number,
  y: number,
  root: Document | ShadowRoot = document,
): Element[] {
  const found: Element[] = [];
  for (const el of root.elementsFromPoint(x, y)) {
    if (el === host || el.getRootNode() !== root) continue;
    if (el.shadowRoot) found.push(...at(x, y, el.shadowRoot));
    found.push(el);
  }
  return found;
}

/** On a phone the panel is over most of the app. */
const covers = () => innerWidth < 640;

/** How much of the corner something small already has, from the edge. */
function taken() {
  const { innerWidth, innerHeight } = window;
  const x = innerWidth - 36;
  const y = innerHeight - 36;
  let most = 0;
  for (const found of at(x, y)) {
    // The part you can see: the box it floats in is often wider.
    let seen = 0;
    for (let el: Element | null = found; el; el = el.parentElement) {
      const { position, backgroundColor } = getComputedStyle(el);
      const { left, right, bottom, width, height } = el.getBoundingClientRect();
      const small = width < innerWidth / 3 && height < innerHeight / 3;
      const painted = !/^(transparent|.*[,/] ?0\))$/.test(backgroundColor);
      // A dialog is found by its backdrop, but isn't in the corner itself.
      const here = left <= x && right >= x && bottom >= y;
      if (small && painted && here) seen = Math.max(seen, innerWidth - left);
      if (position === "fixed") {
        most = Math.max(most, seen);
        break;
      }
    }
  }
  return Math.round(most);
}

// Asked once, as React may start a component more than once.
const isUpdated = justUpdated();
const isSaved = justSaved();

function Toolbar({ given, options }: { given: Given; options: Options }) {
  const studio = useStudio();
  const { all, active, alone } = studio;
  const muted = useSyncExternalStore(onSettings, isMuted);
  // Someone had it open when they pressed Update, before the page loaded again.
  const [updated, setUpdated] = useState(isUpdated);
  const [open, setOpen] = useState(updated || isSaved);
  const { shell, name, lead, moving, move } = useMorph();
  const { dragging, placed, onPointerDown, onClickCapture, onDoubleClick } =
    useDrag(shell, open);
  const own = useMemo(() => {
    const base = ownOf(given);
    return same(base, originals)
      ? undefined
      : { name: given.name ?? "Your own", base };
  }, [given]);
  const newest = useNewest(open);
  // How many sounds the app has played, for checking it from outside.
  const [played, setPlayed] = useState(0);

  const toggle = useCallback(() => {
    move();
    setOpen((open) => !open);
    setUpdated(false);
  }, [move]);
  const show = useCallback(
    (next: boolean) => {
      if (next !== open) toggle();
    },
    [open, toggle],
  );
  const heard = useCallback(
    (element: Element) =>
      heardFrom(element, Object.keys({ ...given.sounds, ...given.changes })),
    [given],
  );
  const selection = useSelection({ open, options, show, covers, heard });
  const { known, follow } = selection;
  const used = useInUse(given, options, open);
  usePlaying(known, given);
  const changed = useMemo(() => changedOnly(known), [known]);
  const missing = useMissing(open && all, changed, heard);
  const [pointed, setPointed] = useState<Missing>();
  // Still open for the next one.
  const [listing, setListing] = useState(false);
  const { hover, pointing, parts } = studio;
  useEffect(
    () =>
      setPanelHover(!!hover && ((one) => hovers(one, parts ?? {}, pointing))),
    [hover, pointing, parts],
  );
  useEffect(() => () => setPanelHover(), []);

  // The app's own `play` has what's changed for the one that was pressed.
  useEffect(() => watch(), []);
  useEffect(() => {
    for (const [key, part] of Object.entries(known))
      if (part.where?.call) expect(part.where, nameInCode(key, part)!);
    const tell = (name: string) => {
      const element = leadsTo(name);
      const key = element && callOf(element, name, known);
      if (key) return known[key].from === null ? NONE : key;
      // The code may have it by now, and then there's nothing left to change.
      const done =
        element &&
        wasNew() &&
        Object.keys(known).find((key) => {
          const { where } = known[key];
          return (
            where?.call &&
            nameInCode(key, known[key]) === name &&
            callOf(element, where.call, { [key]: known[key] })
          );
        });
      if (done) forget(done);
      // Someone said that it does this, and its code turns out to say so too.
      const said = element && partOf(element, known);
      if (
        said &&
        isOutcome(known[said]) &&
        nameInCode(said, known[said]) === name
      )
        forget(said);
      return name;
    };
    setInstead((name) => {
      const plays = tell(name);
      // Nothing sounds then, but what's selected still has it.
      if (isMuted()) follow(plays, lastHeard());
      return plays;
    });
    return () => setInstead();
  }, [known, follow]);

  // It follows the app: what you press is what you can change.
  useEffect(
    () =>
      onPlay((name, by) => {
        setPlayed((count) => count + 1);
        if (follow(name, by === undefined ? lastHeard() : by)) return;
        const key = (by && partOf(by, changed)) ?? name;
        const part = Object.hasOwn(known, key) ? known[key] : undefined;
        const id = part ? (part.from ?? "tap") : (name as SoundId);
        if (open && all) hear(id);
        else if (part) pick(key, plain(part));
        else if (!alone || id !== active) select(id);
      }),
    [open, all, active, alone, known, changed, follow],
  );

  // Whether the code has it all depends on the page too, so it looks again
  // when someone comes back to the panel.
  const [done, setDone] = useState(true);
  // Until the page has what was saved, it still shows what was there before.
  // Someone can go back to that by then, and it isn't in the code any more.
  const awaited = useRef(new Map<string, { part: Part; until: number }>());
  const check = useCallback(() => {
    for (const [key, { part, until }] of awaited.current) {
      const isThere = inCode({ [key]: part }, starting(), studio).length > 0;
      if (isThere || Date.now() > until) awaited.current.delete(key);
    }
    for (const key of inCode(studio.parts ?? {}, starting(), studio))
      if (!awaited.current.has(key)) adopt(key);
    setDone(isDone({ was: starting(), now: studio }));
  }, [studio]);
  useEffect(() => {
    // Not on every step of a slider.
    const soon = setTimeout(check, 100);
    return () => clearTimeout(soon);
  }, [check, open, given]);

  const [can, setCan] = useState<Can>({ saves: false });
  useEffect(() => {
    let gone = false;
    void whatItCan().then((can) => !gone && setCan(can));
    return () => {
      gone = true;
    };
    // It can have started again since.
  }, [open]);
  // One from before this can't put a preset in, but an agent can.
  const saves = useMemo(
    () =>
      can.saves &&
      (!!can.library ||
        !withPicked({ given, was: starting(), now: studio }).preset),
    [can, given, studio],
  );
  const [settling, setSettling] = useState(0);
  const save = async () => {
    await allFound();
    const now = read();
    savingNow(true);
    // The files of a preset can take a while.
    const still = setInterval(() => savingNow(true), 2000);
    const saved = await saveAll({ given, was: starting(), now });
    clearInterval(still);
    saveIn(saved, hoverFrom(saved.changes ? now : starting()));
    // It's certain that these are there, wherever they are on the page by now.
    for (const key of saved.marked) {
      const part = now.parts?.[key];
      if (!part?.where) continue;
      const handed = { ...part, where: { ...part.where, handed: true } };
      const until = Date.now() + ARRIVED - 500;
      awaited.current.set(key, { part: handed, until });
      if (read().parts?.[key] === part) adopt(key);
    }
    // The page won't load again for it.
    if (!saved.wrote) savingNow(false);
    setSettling((count) => count + 1);
    return saved;
  };
  // The app takes a moment to have what was saved.
  useEffect(() => {
    if (!settling) return;
    const every = setInterval(check, 250);
    const enough = setTimeout(() => {
      clearInterval(every);
      savingNow(false);
    }, ARRIVED);
    return () => {
      clearInterval(every);
      clearTimeout(enough);
    };
  }, [settling, check]);

  // Other tools float in the corner it starts in. They may still be loading.
  useEffect(() => {
    const aside = () =>
      shell.current!.style.setProperty("--aside", `${placed ? 0 : taken()}px`);
    aside();
    if (placed) return;
    const later = setTimeout(aside, 1200);
    return () => clearTimeout(later);
  }, [shell, open, placed]);

  // As tall as what's in it, up to the window.
  const content = useRef<HTMLDivElement>(null);
  const settings = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const view = all ? "all" : selection.rows ? "selection" : "one";
  useLayoutEffect(() => {
    const measure = () => {
      const rest =
        content.current!.offsetHeight -
        settings.current!.parentElement!.offsetHeight;
      const height = rest + settings.current!.offsetHeight + 2;
      shell.current!.style.setProperty("--tall", `${height}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(settings.current!);
    observer.observe(foot.current!);
    return () => observer.disconnect();
  }, [shell, view]);

  return (
    <>
      {selection.overlay}
      {pointed && open && all && <Outlines elements={pointed.elements} />}
      <aside
        ref={shell}
        aria-label="Sounds"
        data-open={open || undefined}
        data-moving={(moving && !dragging) || undefined}
        data-dragging={dragging || undefined}
        data-played={played}
        onClickCapture={onClickCapture}
        // Unless it was for a menu or a number in it.
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented || !open) return;
          event.preventDefault();
          toggle();
          // What had it goes away, and this opens it again.
          event.currentTarget
            .querySelector<HTMLElement>("button[data-sound=open]")
            ?.focus({ preventScroll: true });
        }}
        // React leaves out "enter" for what comes from the app, when that's
        // React too.
        onPointerOver={({ currentTarget, relatedTarget }) => {
          if (!currentTarget.contains(relatedTarget as Node | null)) check();
        }}
        className={cn(
          shellStyles.shell,
          styles.corner,
          "fixed font-sans text-foreground antialiased",
        )}
      >
        <HistoryKeys within={shell} />
        <div aria-hidden className={shellStyles.edge} />
        <div className={shellStyles.surface}>
          <div
            ref={content}
            data-menu-room=""
            className={cn(shellStyles.content, "flex flex-col")}
          >
            {/* What it's dragged by. */}
            <div
              onPointerDown={onPointerDown}
              onDoubleClick={onDoubleClick}
              className="cursor-grab touch-none select-none"
            >
              <PanelHead
                open={open}
                onToggle={toggle}
                name={name}
                lead={lead}
                selected={selection.name}
                unsure={selection.unsure}
                parts={selection.listed}
                used={used}
              >
                <span className="relative">
                  {muted ? (
                    <IconVolumeOff size={18} />
                  ) : (
                    <IconVolumeFull size={18} />
                  )}
                  {/* The closed button's word that there's an update. */}
                  {newest.isNews && (
                    <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary ring-2 ring-toast" />
                  )}
                </span>
              </PanelHead>
            </div>

            <div
              key={view}
              className={cn(
                shellStyles.fade,
                "min-h-0 flex-1 quiet-scrollbar overflow-y-auto overscroll-contain border-t",
              )}
            >
              <div ref={settings}>
                {view === "selection" ? (
                  <>
                    {selection.rows}
                    <Collapse open={selection.adjusting}>
                      <div className="p-3 pt-2">
                        <OneSound settled={open} />
                      </div>
                    </Collapse>
                  </>
                ) : (
                  <div className="flex flex-col gap-5 p-3">
                    {all ? (
                      <>
                        <AllSounds
                          settled={open}
                          own={own}
                          library={can.library ?? homeUrl}
                          sounds={(given.app ?? given).sounds}
                        />
                        <div className="-mt-3.5 flex flex-col gap-1.5">
                          <Hover on={!!studio.hover} />
                          <MissingSounds
                            all={missing}
                            open={listing}
                            onToggle={() => setListing(!listing)}
                            onPoint={setPointed}
                            onFix={(one) => {
                              setPointed(undefined);
                              selection.fix(one);
                            }}
                          />
                        </div>
                      </>
                    ) : (
                      <OneSound settled={open} />
                    )}
                  </div>
                )}
              </div>
            </div>

            <div ref={foot} className={cn(shellStyles.fade, "border-t p-3")}>
              <Update version={newest.version} updated={updated} />
              <Keep
                save={saves ? save : undefined}
                empty={done}
                at={`${studio.past.length} ${studio.future.length}`}
                justSaved={isSaved}
                text={() => {
                  const text = promptFor({
                    given,
                    was: starting(),
                    now: studio,
                  });
                  for (const { key } of toMark(studio))
                    learn(key, { handed: true });
                  return text;
                }}
              >
                {selection.button}
                <button
                  type="button"
                  aria-pressed={muted}
                  aria-label="Mute the app"
                  title={
                    muted ? "Turn the app’s sounds back on" : "Mute the app"
                  }
                  onClick={() => setMuted(!muted)}
                  className={buttonClass("quiet", "size-9 px-0")}
                >
                  {muted ? (
                    <IconVolumeOff size={18} />
                  ) : (
                    <IconVolumeFull size={18} />
                  )}
                </button>
              </Keep>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

// The app's sounds when they were last seen, to tell when they've changed.
const CODE = "tonette-code";

/** No changes and an empty list of them are the same. */
function spelledOut(given: string) {
  const it = JSON.parse(given);
  const [sounds, changes = {}, hover = false] = Array.isArray(it) ? it : [it];
  return [sounds, changes, hover];
}

/** Remembers what the code has, and gives whether that's something new. */
function remember({ sounds = {}, changes, hover }: Given) {
  // Only what there is, as an earlier version wrote it.
  const now = JSON.stringify(
    hover
      ? [sounds, changes ?? {}, hover]
      : changes
        ? [sounds, changes]
        : sounds,
  );
  try {
    const last = localStorage.getItem(CODE) ?? "{}";
    localStorage.setItem(CODE, now);
    // What's saved can be in another order than it was worked out in.
    return last !== now && !same(spelledOut(last), spelledOut(now));
  } catch {
    return false;
  }
}

/** Has a preset that was picked here be the app's own, if it has it by now. */
const settle = (given: Given) => reword(arrived(given));

/** Goes on from what's in the code now, with nothing in the panel changed. */
function saveIn({ came, changes = came?.changes }: Saved, hover: Hovering) {
  if (!changes) return;
  const { given: before, options } = shown!;
  const { app = before } = before;
  const preset = came?.preset ?? app.preset;
  const given = withPreset({ ...app, preset, changes, hover });
  settle(given);
  remember(given);
  savedAs(inPanel(given));
  show(given, options);
}

// Presses in the panel are none of the app's business: they'd close its
// dialogs, take its shortcuts or be counted as clicks.
const EVENTS =
  "pointerdown pointerup pointermove mousedown mouseup click dblclick contextmenu touchstart touchmove touchend wheel keydown keyup keypress focusin focusout input change copy cut paste";

let root: Root | undefined;
let shown: { given: Given; options: Options } | undefined;
let host: HTMLElement | undefined;
let leaving: ReturnType<typeof setTimeout> | undefined;

function show(given: Given, options: Options) {
  shown = { given, options };
  root?.render(<Toolbar given={given} options={options} />);
}

/** How long it can take to come back, as its files are asked for again. */
const BACK = 200;

/** Shows the panel over the app. Gives a function that takes it away. */
export function mount(app: Given, options: Options = {}) {
  clearTimeout(leaving);
  const given = withPreset(app);
  settle(given);
  startFrom(inPanel(given), remember(given));
  if (!root) {
    host = document.createElement(`${packageName}-panel`);
    host.dataset.tonette = "";
    // Nothing of the app's own styles comes in, and it lies above everything.
    host.style.cssText =
      "all: initial; position: fixed; z-index: 2147483000; color-scheme: dark";
    for (const type of EVENTS.split(" "))
      host.addEventListener(type, (event) => event.stopPropagation());
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = PANEL_CSS;
    const container = document.createElement("div");
    shadow.append(style, container);
    // Beside the body, which dialogs hide from screen readers and block.
    document.documentElement.append(host);
    root = createRoot(container);
  }
  show(given, options);
  return () => {
    // Strict mode and new sounds take it away only to bring it right back.
    leaving = setTimeout(() => {
      root?.unmount();
      host?.remove();
      root = host = undefined;
    }, BACK);
  };
}
