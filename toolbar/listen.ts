import type { Hover } from "@/lib/changes";
import { down, up, type SoundId } from "@/lib/sounds";
import {
  getReady,
  getReadyNow,
  isKnown,
  NONE,
  play as playSound,
  playHover,
  type PlayOptions,
} from "./sounds";

// Works out what someone just did in an app, from the element they pressed and
// what changed right after, and plays one sound for it. What changes without a
// press, a click or a key stays silent.

export interface Options {
  /** Plain links sound like buttons. Off unless asked for. */
  links?: boolean;
  /** Typing in a field sounds. Off unless asked for. */
  typing?: boolean;
  /** Pointing at a button or a link sounds. Off unless asked for. */
  hover?: Hover;
}

export const KINDS = {
  toggle: "[role=switch], input[type=checkbox][switch]",
  check: "input[type=checkbox], [role=checkbox], [role=menuitemcheckbox]",
  choice:
    "input[type=radio], [role=radio], [role=tab], [role=menuitemradio], [role=treeitem]",
  option: "[role=option]",
  slider: "input[type=range], [role=slider]",
  native: "select",
  button:
    "button, summary, [role=button], [role=menuitem], [role=combobox]:not(input), input[type=button], input[type=submit], input[type=reset], input[type=image]",
  link: "a[href], [role=link]",
};
export type Kind = keyof typeof KINDS;
export const ANY = Object.values(KINDS).join(", ");
export const FIELD =
  "textarea, [contenteditable]:not([contenteditable=false]), input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=image], [type=file], [type=color])";

/** What opens over the page. A tooltip or a notification isn't an answer. */
const LAYERS =
  "[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox], [popover]:not([popover=manual], [role=tooltip])";
/** On its way out, as the common component libraries say it. */
const LEAVING =
  "[data-state=closed], [data-closed], [data-ending-style], [data-exiting], [aria-hidden=true], [aria-hidden=true] *, [inert], [inert] *";
/** Not the app: the panel, and the development tools of Next.js. */
export const OURS = "[data-tonette], nextjs-portal";

/** How long after a press something can still be its result, in ms. */
const AFTER = 150;
/** While a slider moves, it ticks at most this often, in ms. */
const TICK = 70;

interface Action {
  time: number;
  control: Element | null;
  /** What it's given. It may be gone by the time that plays. */
  named: string | null;
  /** Whether the control was on, selected or open. */
  was: boolean | null;
  layers: Set<Element>;
  /** What else changed, and whether it's on now. */
  changed: Map<Element, boolean>;
  clicked: boolean;
  escaped: boolean;
  /** Its one sound has played, or it isn't getting one. */
  done: boolean;
}

let action: Action | null = null;

/** Undefined for what only has a sound because the code gives it one. */
export const kindOf = (control: Element) =>
  (Object.keys(KINDS) as Kind[]).find((kind) => control.matches(KINDS[kind]));

/** The sound a control makes by itself, by what it is. */
export function usualKind(
  element: Element,
  { links, typing }: Options = {},
): SoundId | null {
  const kind = kindOf(element);
  if (kind === "toggle" || kind === "check") return kind;
  if (kind === "choice" || kind === "option" || kind === "native")
    return "select";
  if (kind === "slider") return "tick";
  if (kind === "link") return links ? "tap" : null;
  if (typing && !kind && element.matches(FIELD)) return "type";
  if (kind !== "button") return null;
  if (element.hasAttribute("aria-pressed")) return "toggle";
  const popup = element.getAttribute("aria-haspopup") ?? "false";
  if (popup !== "false") return popup === "dialog" ? "dialog" : "open";
  if (element.matches("summary, [aria-expanded]")) return "expand";
  return "tap";
}

/** The sound an element is given, whatever it would play by itself. */
export const givenTo = (element: Element) => element.getAttribute("data-sound");
let nameOf = givenTo;

/** Has the panel say it, for what isn't in the code yet. */
export function setNames(names?: (element: Element) => string | null) {
  nameOf = names ?? givenTo;
}

/** Plays what a control is given, or else the sound for what happened. */
function play(id: SoundId, control: Element | null, options?: PlayOptions) {
  const name =
    control && (control === action?.control ? action.named : nameOf(control));
  playSound(name && isKnown(name) ? name : id, options, control);
}

const isOff = (control: Element) =>
  control.matches(":disabled, [aria-disabled=true]");

function controlAt(element: Element | null) {
  const near =
    element?.closest(ANY) ?? element?.closest("label")?.control ?? null;
  let control = near?.matches(ANY) ? near : null;
  // Anything can be given a sound. What's inside it still has its own.
  if (!element?.closest(FIELD))
    for (let el = element; el && el !== control; el = el.parentElement)
      if (nameOf(el) !== null) {
        if (!control || !el.contains(control)) control = el;
        break;
      }
  return control && !isOff(control) ? control : null;
}

/** Whether something is on, selected or open. Null if it can't be. */
function isOn(element: Element) {
  if (
    element instanceof HTMLInputElement &&
    /^(checkbox|radio)$/.test(element.type)
  )
    return element.checked;
  if (element.matches("summary"))
    return element.closest("details")?.open ?? null;
  for (const name of ["checked", "pressed", "selected", "expanded"]) {
    const value = element.getAttribute(`aria-${name}`);
    if (value !== null) return value !== "false";
  }
  return null;
}

const openLayers = () =>
  new Set(
    [...document.querySelectorAll(LAYERS)].filter(
      (layer) =>
        !layer.matches(LEAVING) &&
        (!layer.hasAttribute("popover") || layer.matches(":popover-open")) &&
        layer.checkVisibility({ visibilityProperty: true }),
    ),
  );

/** Whether a layer takes over the page, instead of hanging off a button. */
function isDialog(layer: Element) {
  if (!layer.matches("dialog, [role=dialog], [role=alertdialog]")) return false;
  if (layer.matches(":modal, [aria-modal=true], [role=alertdialog]"))
    return true;
  // Libraries place popovers from script, on them or on what's around them.
  for (let el: Element | null = layer, i = 0; el && i < 3; i++) {
    const { position, transform, top, inset } = (el as HTMLElement).style;
    if (position && (transform || top || inset)) return false;
    el = el.parentElement;
  }
  return !layer.hasAttribute("popover");
}

/** The sound for what happened, once there's enough to tell. */
function answer(
  action: Action,
  { links }: Options,
): [SoundId, boolean?] | null {
  const { control, was, layers, changed, clicked, escaped } = action;
  const kind = control && kindOf(control);
  const now = openLayers();
  const opened = [...now].filter((layer) => !layers.has(layer));
  const closed = [...layers].filter((layer) => !now.has(layer));

  if (opened.some(isDialog)) return ["dialog"];

  const on = control && isOn(control);
  const flipped = was !== null && on !== was;
  // An app that waits to change it gets the sound of what was asked for.
  const next = flipped ? on : !was;
  if (kind === "toggle" || kind === "check") {
    if (clicked || flipped) return [kind, !next];
  } else if (kind === "choice") {
    if (flipped && on) return ["select"];
    // Pressing what's already chosen does nothing.
    if (clicked && !was && !closed.length) return ["select"];
  } else if (kind === "option") {
    if (clicked || closed.length) return ["select"];
  } else if (
    kind === "button" &&
    control!.hasAttribute("aria-pressed") &&
    (clicked || flipped)
  )
    return ["toggle", !next];

  if (closed.some(isDialog)) return ["dialog", true];
  // A press on an item of a menu is the item's, not the menu going away.
  const item = control?.matches("[role^=menuitem]");
  if (opened.length) return ["open"];
  if (closed.length && !item) return ["open", true];

  if (kind === "button" && flipped && !item) return ["expand", !on];
  if (!control)
    for (const [element, isOnNow] of changed) {
      // From the keyboard, a tab or a radio is chosen as it gets the focus.
      if (element.matches(KINDS.choice)) {
        if (isOnNow) return ["select"];
      } else if (element.hasAttribute("aria-expanded"))
        return ["expand", !isOnNow];
    }

  // An app may take a moment to show it: a picture to load, an animation to
  // run first. What the button says it opens, or Escape, tells it already.
  if (escaped && [...layers].some(isDialog)) return ["dialog", true];
  if (clicked && kind === "button" && !item) {
    const popup = control!.getAttribute("aria-haspopup") ?? "false";
    if (popup !== "false") return [popup === "dialog" ? popup : "open", !!was];
    if (control!.hasAttribute("aria-expanded")) return ["expand", !!was];
  }

  if (clicked && kind === "button") return ["tap"];
  const plain = clicked && control && (!kind || kind === "link");
  if (plain && (links || nameOf(control))) return ["tap"];
  return null;
}

const STATES = [
  "open",
  "data-state",
  "data-closed",
  "data-ending-style",
  "data-exiting",
  "aria-hidden",
  "aria-checked",
  "aria-pressed",
  "aria-selected",
  "aria-expanded",
  "aria-valuenow",
];

/** The app plays a sound of its own for what's happening, so that's the one. */
export function claim() {
  if (action) action.done = true;
}

/** What's being pressed, for a page that plays its sounds itself. */
export const pressed = () => (window.event && action?.control) ?? null;

/** What an event is about. Null when it isn't the app's. */
function targetOf(event: Event) {
  const [first] = event.composedPath();
  if (!(first instanceof Node)) return null;
  const element = first instanceof Element ? first : first.parentElement;
  return (event.target as Element).closest?.(OURS) ? null : element;
}

// ---- Pointing ----

/** What sounds when it's pointed at, unless someone says otherwise. */
const POINTED = `${KINDS.button}, ${KINDS.link}, ${KINDS.option}, [role=tab], [role^=menuitem]`;
/** How long the mouse is on something that it doesn't only pass, in ms. */
const STAYS = 45;

/** Whether it does by itself, with this as the sound it's given. */
export const hoversItself = (control: Element, given: string | null) =>
  control.matches(POINTED) &&
  kindOf(control) !== "toggle" &&
  // One that's silent, unless only its press is.
  (given !== NONE || control.hasAttribute("data-plays"));

/** What an element says about it, on or off. */
export const HOVER = "data-hover-sound";
export function hoverSaid(control: Element) {
  const said = control.getAttribute(HOVER);
  return said === null ? undefined : !/^(off|none|false)$/.test(said);
}

/** The same without that, going by the sound it plays. */
export function hoversAs(control: Element, hover: Hover, given: string | null) {
  const name = given ?? usualKind(control, { links: linked });
  const said = typeof hover === "object" && name !== null && name !== NONE;
  return (said ? hover[name] : undefined) ?? hoversItself(control, given);
}

/** Whether something can sound when it's pointed at: a control, as a mouse finds it. */
export const canHover = (element: Element) => controlAt(element) === element;

const soundsOnHover = (control: Element) =>
  panels
    ? panels(control)
    : (hoverSaid(control) ?? hoversAs(control, apps, givenTo(control)));

function hover() {
  let over: Element | null = null;
  let soon: ReturnType<typeof setTimeout>;
  let at = "";
  const place = ({ screenX, screenY }: MouseEvent) => `${screenX} ${screenY}`;
  const stop = new AbortController();
  const early = { capture: true, passive: true, signal: stop.signal };

  const onPointerOver = (event: PointerEvent) => {
    const target = targetOf(event);
    const control = target && controlAt(target);
    if (control === over) return;
    over = control;
    clearTimeout(soon);
    // When the mouse is where it was, the page moved under it.
    if (!control || event.pointerType !== "mouse" || place(event) === at)
      return;
    // Nor while something is dragged.
    if (event.buttons || !soundsOnHover(control)) return;
    soon = setTimeout(playHover, STAYS);
  };
  window.addEventListener("pointerover", onPointerOver, early);
  window.addEventListener("pointermove", (event) => (at = place(event)), early);
  window.addEventListener(
    "pointerout",
    ({ relatedTarget }) => {
      // Out of the window.
      if (relatedTarget) return;
      over = null;
      clearTimeout(soon);
    },
    early,
  );
  window.addEventListener(
    "pointerdown",
    () => {
      clearTimeout(soon);
      getReady();
    },
    early,
  );
  return () => {
    stop.abort();
    clearTimeout(soon);
  };
}

// What the app asks for, and what the panel has instead while it's there.
let apps: Hover = false;
let linked: boolean | undefined;
let panels: false | ((control: Element) => boolean) | undefined;
let stopHover: (() => void) | undefined;
function updateHover() {
  if (!!(panels ?? apps) === !!stopHover) return;
  if (stopHover) stopHover();
  stopHover = stopHover ? undefined : hover();
}

/**
 * Has pointing sound at what this says, or not at all, whatever the app asks
 * for. Without it that's what goes.
 */
export function setPanelHover(what?: typeof panels) {
  panels = what;
  updateHover();
}

/** Starts listening to the whole page. Gives a function that stops it. */
export function listen(options: Options = {}) {
  let checking: ReturnType<typeof setTimeout>;
  let resting: ReturnType<typeof setTimeout>;
  let held = false;
  let repeated = false;
  let ticked = 0;
  let tickedAt: number | undefined;
  let tickedOn: Element | undefined;

  const observer = new MutationObserver((records) => {
    if (!action) return;
    for (const { type, target, attributeName } of records) {
      if (type !== "attributes" || !(target instanceof Element)) continue;
      if (attributeName === "aria-valuenow") {
        // Only the one being moved: others may just have appeared.
        const moved = target === action.control || target.matches(":focus");
        if (moved && target.matches(KINDS.slider)) tick(target);
      } else if (attributeName?.startsWith("aria-")) {
        const on = isOn(target);
        if (on !== null) action.changed.set(target, on);
      }
    }
    check();
  });

  const rest = () => {
    clearTimeout(resting);
    resting = setTimeout(() => observer.disconnect(), AFTER);
  };

  /** Looks once everything this event set off has happened. */
  const check = () => {
    clearTimeout(checking);
    checking = setTimeout(() => {
      if (!action || action.done) return;
      const [id, lower] = answer(action, options) ?? [];
      if (!id) return;
      action.done = true;
      observer.disconnect();
      play(id, action.control, lower ? down(id) : undefined);
    });
  };

  const begin = (control: Element | null, time: number, escaped = false) => {
    // The last one can't get its sound any more.
    clearTimeout(checking);
    action = {
      time,
      control,
      named: control && nameOf(control),
      was: control && isOn(control),
      layers: openLayers(),
      changed: new Map(),
      clicked: false,
      escaped,
      done: false,
    };
    observer.disconnect();
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: STATES,
    });
    if (!held) rest();
  };

  const tick = (slider: Element) => {
    if (action) action.done = true;
    const number = (name: string, fallback: number) =>
      Number(
        slider.getAttribute(`aria-value${name}`) ??
          slider.getAttribute(name) ??
          fallback,
      );
    const min = number("min", 0);
    const max = number("max", 100);
    const value =
      slider instanceof HTMLInputElement
        ? slider.valueAsNumber
        : number("now", min);
    const time = performance.now();
    if (slider === tickedOn && value === tickedAt) return;
    if (time - ticked < TICK) return;
    ticked = time;
    tickedAt = value;
    tickedOn = slider;
    // Higher towards the end.
    const at = max > min ? (value - min) / (max - min) : 0.5;
    play("tick", slider, up("tick", Math.round(at * 10) - 6));
  };

  const onPointerDown = (event: PointerEvent) => {
    const target = targetOf(event);
    if (!target || !event.isPrimary) return;
    held = true;
    repeated = false;
    clearTimeout(resting);
    const control = controlAt(target);
    begin(control, event.timeStamp);
    if (
      control &&
      (nameOf(control) !== NONE || control.hasAttribute("data-plays"))
    )
      getReady();
  };
  const onPointerEnd = (event: PointerEvent) => {
    held = false;
    // The page scrolled instead.
    if (event.type === "pointercancel") action = null;
    // Also for what its code plays later on, when Safari wouldn't start.
    else if (action?.control)
      if (event.pointerType === "mouse") getReady();
      else getReadyNow();
    rest();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key, repeat, metaKey, ctrlKey, timeStamp } = event;
    const target = targetOf(event);
    // Who gets around with Tab presses something next.
    if (target && key === "Tab" && !repeat) getReady();
    if (!target || /^(Tab|Shift|Meta|Control|Alt)$/.test(key)) return;
    repeated = repeat;
    // What's typed, and moving around in it.
    if (
      target.matches(FIELD) &&
      !/^(Enter|Escape)$/.test(key) &&
      !metaKey &&
      !ctrlKey
    )
      return;
    if (repeat) return rest();
    const presses = key === "Enter" || key === " ";
    // In a list that keeps the focus on its field, the option is elsewhere.
    const active = target.getAttribute("aria-activedescendant");
    begin(
      presses
        ? controlAt((active && document.getElementById(active)) || target)
        : null,
      timeStamp,
      key === "Escape",
    );
    check();
  };

  const onClick = (event: MouseEvent) => {
    const target = targetOf(event);
    if (!target || repeated) return;
    const { timeStamp, isTrusted } = event;
    const recent = action && timeStamp - action.time < 50;
    // A click made by script counts when it passes on a press or a key.
    if (!isTrusted && !recent) return;
    const control = controlAt(target);
    // From a screen reader there's only the click. A label gives two at once.
    if (!action || (action.clicked && !recent)) begin(control, timeStamp);
    const now = action!;
    if (now.control !== control || now.time === timeStamp) {
      now.control = control;
      now.named = control && nameOf(control);
      // The browser has already changed its own by now.
      now.was =
        control instanceof HTMLInputElement &&
        /^(checkbox|radio)$/.test(control.type)
          ? control.type === "checkbox" && !control.checked
          : control && isOn(control);
    }
    now.clicked = true;
    check();
    rest();
  };

  const onInput = (event: Event) => {
    const target = targetOf(event);
    if (!target) return;
    if (target.matches(KINDS.slider)) tick(target);
    else if (
      target.matches(FIELD) &&
      (options.typing || nameOf(target) !== null)
    ) {
      const { inputType } = event as InputEvent;
      const back = inputType?.startsWith("delete");
      play("type", target, back ? down("type") : undefined);
    }
  };
  const onChange = (event: Event) => {
    const target = targetOf(event);
    if (!target?.matches(KINDS.native) || !event.isTrusted) return;
    claim();
    play("select", target);
  };

  const stop = new AbortController();
  // Before the app hears of it, so what was there can be compared.
  const early = { capture: true, passive: true, signal: stop.signal };
  window.addEventListener("pointerdown", onPointerDown, early);
  window.addEventListener("pointerup", onPointerEnd, early);
  window.addEventListener("pointercancel", onPointerEnd, early);
  window.addEventListener("keydown", onKeyDown, early);
  window.addEventListener("keyup", () => (repeated = false), early);
  window.addEventListener("click", onClick, early);
  window.addEventListener("input", onInput, early);
  window.addEventListener("change", onChange, early);
  apps = options.hover ?? false;
  linked = options.links;
  updateHover();

  return () => {
    stop.abort();
    apps = false;
    updateHover();
    observer.disconnect();
    clearTimeout(checking);
    clearTimeout(resting);
    action = null;
  };
}
