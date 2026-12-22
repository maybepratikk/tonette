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
import { HistoryKeys } from "@/components/history";
import { useMorph } from "@/components/morph";
import { PanelHead } from "@/components/panel-head";
import { AllSounds, Group, Setting } from "@/components/panel-settings";
import shellStyles from "@/components/panel.module.css";
import { controls, groups, type Control } from "@/lib/controls";
import { defaults, type Sound } from "@/lib/engine";
import { partFrom, partSound, plain, type Parts } from "@/lib/parts";
import { packageName } from "@/lib/site";
import { originals, soundIds, type SoundId } from "@/lib/sounds";
import {
  current,
  forget,
  hear,
  learn,
  pick,
  select,
  startFrom,
  startingParts,
  startingSounds,
  useStudio,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import { CopyPrompt } from "./copy-prompt";
import { useDrag } from "./drag";
import {
  allOf,
  partOf,
  pickedFrom,
  shown,
  withAttribute,
  type Picked,
  type Scope,
} from "./find";
import {
  IconChevronDownSmall,
  IconSelect,
  IconVolumeFull,
  IconVolumeOff,
} from "./icons";
import { givenTo, setNames } from "./listen";
import { Outlines } from "./outlines";
import { PickedPart } from "./picked";
import { Picker } from "./picker";
import { inCode, isDone, promptFor } from "./prompt";
import { sourceOf } from "./source";
import styles from "./panel.module.css";
import {
  NONE,
  isMuted,
  onMuted,
  onPlay,
  setMuted,
  setSounds,
  type SoundSet,
} from "./sounds";

/** All of the panel's CSS. The build puts it here. */
declare const PANEL_CSS: string;

/** The settings that say most about a sound: its body, or only its click. */
const mainOf = (sound: Sound): (keyof Sound)[] =>
  sound.tone > 0
    ? ["pitch", "decay", "volume", "click", "room"]
    : ["clickTone", "clickLength", "volume", "click", "room"];

/** A setting on its own, so its label can't lean on its group's name. */
function main(key: keyof Sound): Control {
  const control = controls.get(key)!;
  return { ...control, label: control.name ?? control.label };
}

function OneSound({ settled }: { settled: boolean }) {
  const { sound } = current(useStudio());
  const [more, setMore] = useState(false);
  const keys = mainOf(sound);
  return (
    <div>
      <div className="flex flex-col gap-1.5">
        {keys.map((key) => (
          <Setting key={key} control={main(key)} settled={settled} />
        ))}
      </div>
      <button
        type="button"
        aria-expanded={more}
        onClick={() => setMore(!more)}
        className={buttonClass(
          "icon",
          "mt-1.5 w-auto px-3.5 text-xs pointer-coarse:w-auto",
        )}
      >
        More
        <IconChevronDownSmall
          size={16}
          className={cn(
            "-mr-1 transition-[rotate] duration-200 ease-out",
            more && "rotate-180",
          )}
        />
      </button>
      <Collapse open={more}>
        <div className="flex flex-col gap-5 pt-3">
          {groups.map(({ id, name, controls }) => (
            <Group key={id} name={name}>
              {controls
                .filter(({ key }) => !keys.includes(key))
                .map((control) => (
                  <Setting
                    key={control.key}
                    control={control}
                    settled={settled}
                  />
                ))}
            </Group>
          ))}
        </div>
      </Collapse>
    </div>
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

const NO_PARTS: Parts = {};

/** What's on the page of these, looked for again now and then. */
function useElements(find: (() => Element[]) | undefined) {
  const [elements, setElements] = useState<Element[]>([]);
  useEffect(() => {
    if (!find) return;
    const look = () => {
      const next = shown(find());
      setElements((now) =>
        now.length === next.length && now.every((one, i) => one === next[i])
          ? now
          : next,
      );
    };
    look();
    const timer = setInterval(look, 500);
    return () => clearInterval(timer);
  }, [find]);
  return elements;
}

function Toolbar({ given, links }: { given?: SoundSet; links: boolean }) {
  const studio = useStudio();
  const { sounds, all, active, detached, picked: on } = studio;
  const parts = studio.parts ?? NO_PARTS;
  const muted = useSyncExternalStore(onMuted, isMuted);
  const [open, setOpen] = useState(false);
  const { shell, name, lead, moving, move } = useMorph();
  const { dragging, placed, onPointerDown, onClickCapture, onDoubleClick } =
    useDrag(shell, open);
  // How many sounds the app has played, for checking it from outside.
  const [played, setPlayed] = useState(0);

  // With the one it's on, which may not have changed yet.
  const known = useMemo(
    () => (on ? { [on.key]: on.part, ...parts } : parts),
    [on, parts],
  );
  // The app plays what the panel has.
  useEffect(() => {
    const own = Object.entries(known).map(([key, part]) => [
      key,
      partSound(sounds, part),
    ]);
    setSounds({ ...sounds, ...Object.fromEntries(own) });
    setNames((element) => {
      const key = partOf(element, known);
      if (!key) return givenTo(element);
      return known[key].from === null ? NONE : key;
    });
  }, [sounds, known, given]);
  useEffect(() => () => setNames(), []);

  // It follows the app: what you press is what you can change.
  useEffect(
    () =>
      onPlay((name, by) => {
        const key = (by && partOf(by, known)) ?? name;
        const part = Object.hasOwn(known, key) ? known[key] : undefined;
        const id = part ? (part.from ?? "tap") : (name as SoundId);
        if (open && all) hear(id);
        else if (part) pick(key, plain(part));
        else select(id);
        setPlayed((count) => count + 1);
      }),
    [open, all, known],
  );

  const toggle = useCallback(() => {
    move();
    setOpen((open) => !open);
  }, [move]);

  // Picking something in the app.
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [showing, setShowing] = useState(false);
  const scope = picked?.scopes.find(({ key, sound }) =>
    on ? key === on.key : !all && sound === active,
  );
  const part = on && known[on.key];
  const find = useMemo(() => {
    if (!open) return undefined;
    if (scope) return scope.elements;
    if (!on) return undefined;
    const { where } = on.part;
    return where ? () => allOf(where) : () => withAttribute(on.key);
  }, [open, scope, on]);
  const elements = useElements(find);

  const take = (scope: Scope) => {
    if (scope.key) pick(scope.key, plain(scope.part!));
    else select(scope.sound!);
    setShowing(true);
  };
  const cancel = useCallback(() => {
    setPicking(false);
    if (!open) toggle();
  }, [open, toggle]);
  const onPick = (element: Element) => {
    cancel();
    const found = pickedFrom(element, parts, links);
    setPicked(found);
    take(found.scopes.find(({ id }) => id === found.first)!);
    // The files it's in take a moment to look up.
    void Promise.all([
      sourceOf(found.origin.inside),
      sourceOf(found.origin.site),
    ]).then(([inside, used]) => {
      for (const { id, key, part } of found.scopes) {
        if (!part?.where) continue;
        const where =
          id === "alike" && inside
            ? { source: inside, used }
            : { source: used, used: undefined };
        Object.assign(part.where, where);
        learn(key!, where);
      }
    });
  };
  // Back in the app, the outlines are only in the way.
  useEffect(() => {
    if (!showing) return;
    const hide = (event: PointerEvent) => {
      if (event.target !== host) setShowing(false);
    };
    window.addEventListener("pointerdown", hide, true);
    return () => window.removeEventListener("pointerdown", hide, true);
  }, [showing]);

  // Whether the code has it all depends on the page too, so it looks again
  // when someone comes back to the panel.
  const [done, setDone] = useState(true);
  const check = useCallback(() => {
    for (const key of inCode(parts)) forget(key);
    setDone(
      isDone({
        before: startingSounds(),
        partsBefore: startingParts(),
        now: sounds,
        parts,
      }),
    );
  }, [sounds, parts]);
  useEffect(() => {
    // Not on every step of a slider.
    const soon = setTimeout(check, 100);
    return () => clearTimeout(soon);
  }, [check, open, given]);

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
    return () => observer.disconnect();
  }, [shell, all]);

  return (
    <>
      {picking && <Picker onPick={onPick} onCancel={cancel} />}
      {showing && open && !picking && <Outlines elements={elements} />}
      <aside
        ref={shell}
        aria-label="Sounds"
        data-open={open || undefined}
        data-moving={(moving && !dragging) || undefined}
        data-dragging={dragging || undefined}
        data-played={played}
        onClickCapture={onClickCapture}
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
            className={cn(shellStyles.content, "flex flex-col")}
          >
            {/* What it's dragged by. */}
            <div
              onPointerDown={onPointerDown}
              onDoubleClick={onDoubleClick}
              className="cursor-grab touch-none select-none"
            >
              <PanelHead open={open} onToggle={toggle} name={name} lead={lead}>
                {muted ? (
                  <IconVolumeOff size={16} />
                ) : (
                  <IconVolumeFull size={16} />
                )}
              </PanelHead>
            </div>

            <div
              key={all ? "all" : "one"}
              className={cn(
                shellStyles.fade,
                "min-h-0 flex-1 quiet-scrollbar overflow-y-auto overscroll-contain border-t",
              )}
            >
              <div ref={settings} className="flex flex-col gap-5 p-3">
                {!all && (scope || part) && (
                  <PickedPart
                    key={on?.key}
                    name={
                      scope?.id === "kind" ? scope.name : current(studio).name
                    }
                    count={elements.length}
                    scopes={picked?.scopes ?? []}
                    scope={scope}
                    onScope={take}
                    part={part}
                    onPoint={() => setShowing(true)}
                  />
                )}
                {all ? (
                  <AllSounds settled={open} />
                ) : (
                  part?.from !== null && <OneSound settled={open} />
                )}
              </div>
            </div>

            <div className={cn(shellStyles.fade, "border-t p-3")}>
              <CopyPrompt
                empty={done}
                text={() =>
                  promptFor({
                    before: startingSounds(),
                    partsBefore: startingParts(),
                    now: sounds,
                    parts,
                    detached,
                    given,
                  })
                }
              >
                <button
                  type="button"
                  aria-pressed={picking}
                  title="Pick something in the app to change its sound"
                  onClick={() => {
                    if (picking) return setPicking(false);
                    setPicking(true);
                    setShowing(false);
                    // On a phone the panel is over most of it.
                    if (innerWidth < 640) toggle();
                  }}
                  className={buttonClass(
                    "quiet",
                    cn("h-9", picking && "bg-fill hover:bg-fill"),
                  )}
                >
                  <IconSelect size={16} />
                  Select
                </button>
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
                    <IconVolumeOff size={16} />
                  ) : (
                    <IconVolumeFull size={16} />
                  )}
                </button>
              </CopyPrompt>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

// The app's sounds when they were last seen, to tell when they've changed.
const CODE = "tonette-code";

function start(given?: SoundSet) {
  const now = JSON.stringify(given ?? {});
  let changed = false;
  try {
    changed = (localStorage.getItem(CODE) ?? "{}") !== now;
    localStorage.setItem(CODE, now);
  } catch {}
  const sounds = { ...originals };
  for (const id of soundIds)
    if (given?.[id]) sounds[id] = { ...defaults, ...given[id] };
  const own = Object.entries(given ?? {}).filter(
    ([name, sound]) => sound && !(name in originals),
  );
  const parts = own.map(([name, sound]) => [
    name,
    partFrom(name, { ...defaults, ...sound }, sounds),
  ]);
  startFrom(
    sounds,
    changed,
    parts.length ? Object.fromEntries(parts) : undefined,
  );
}

// Presses in the panel are none of the app's business: they'd close its
// dialogs, take its shortcuts or be counted as clicks.
const EVENTS =
  "pointerdown pointerup pointermove mousedown mouseup click dblclick contextmenu touchstart touchmove touchend wheel keydown keyup keypress focusin focusout input change copy cut paste";

let root: Root | undefined;
let host: HTMLElement | undefined;
let leaving: ReturnType<typeof setTimeout> | undefined;

/** Shows the panel over the app. Gives a function that takes it away. */
export function mount(given?: SoundSet, links = false) {
  clearTimeout(leaving);
  start(given);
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
  root.render(<Toolbar given={given} links={links} />);
  return () => {
    // Strict mode and new sounds take it away only to bring it right back.
    leaving = setTimeout(() => {
      root?.unmount();
      host?.remove();
      root = host = undefined;
    });
  };
}
