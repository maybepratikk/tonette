import { aloneOf, isPart, isPressed, meant, textAlone } from "./find";
import { functionsIn, originOf, propsOf, steady } from "./origin";
import { givenTo, ANY, OURS } from "../runtime/listen";
import { isKnown, isMuted, NONE, onPlay } from "../runtime/sounds";
import type { Where } from "@/lib/studio/parts";

// Which sounds an app's code plays for a button. Only the code knows that a
// copy worked, so nothing on the button says it: this links each `play` to the
// press that led to it, also when that comes later, and remembers it. When it
// could be for more than one, it's for none. The code can say it as well, with
// data-plays="success failure". All of it is part of the panel, so only there
// during development.

/** Sounds something ends with. Others can come while nobody did anything. */
const ENDS =
  "success failure error warning accept achievement complete copy delete undo add send like rate unlock check stop shutter drop";
const isEnd = (name: string) => ENDS.split(" ").includes(name);

/** How long after a press a sound can still be for it, in ms. */
const LONG = 60_000;
const SILENCED = 8000;
const SOON = 5000;
/** How long something stays open after it seemed to be done, in ms. */
const DONE = 1000;

interface Press {
  control: Element;
  time: number;
  /** The words on it then: they often change to say that it worked. */
  text: string;
  /** What it played by itself. */
  own?: string;
  /** When its code last played something, and whether that was the end. */
  answered?: number;
  ended?: boolean;
}

/** What's known of one place in the code. */
interface Memory {
  /** Where the element is written, as the browser sees that file. */
  site?: string;
  component?: string;
  where: Where;
  /** What data-plays said then. Once that's another, the code is too. */
  said: string | null;
  names: string[];
  /** Heard once, where that could be by chance. */
  maybe?: string[];
  /** Whether it plays the sound for a press as well. */
  own?: boolean;
  /** What the panel has instead of a name, to know it in the code by. */
  now?: Record<string, string>;
}

const KEY = "tonette-heard";
/** The oldest are dropped, so it never takes the room of what's changed. */
const MOST = 80;

let memories: Memory[] | undefined;
const all = () => {
  try {
    memories ??= JSON.parse(localStorage.getItem(KEY) ?? "[]") as Memory[];
  } catch {}
  return (memories ??= []);
};
function save() {
  memories = all().slice(-MOST);
  try {
    localStorage.setItem(KEY, JSON.stringify(memories));
  } catch {}
}

const saidBy = (element: Element) => element.getAttribute("data-plays");
/** The names in data-plays, or null without one. */
export const declared = (element: Element) =>
  saidBy(element)?.split(/\s+/).filter(isKnown) ?? null;

function memoryOf(element: Element) {
  const { site, component } = originOf(element);
  const at = steady(site);
  const said = saidBy(element);
  const mine = all().filter((memory) => memory.said === said);
  return (
    // The same place in the code does the same, like the rows of a list.
    (at &&
      mine.find((one) => one.site === at && one.component === component)) ||
    mine.find(({ where }) => isPart(element, where))
  );
}

let presses: Press[] = [];
/** What opened the window to choose a file, by the field it's for. */
const openedBy = new WeakMap<Element, Element>();
/** When something was last pressed that has said nothing since. */
const quiet = new WeakMap<Element, number>();
let last: Element | null = null;
let news = false;

/** The one the last sound was for. */
export const lastHeard = () => last;
/** Whether that was the first time from there. */
export const wasNew = () => news;

export interface Heard {
  /** What its code plays, as far as that's known. */
  names: string[];
  /** Whether that comes instead of the sound for the press. */
  instead: boolean;
  /** It's silent by itself, and nobody has heard what its code does yet. */
  unsure: boolean;
  /** It was pressed since, and nothing came. */
  tried: boolean;
}

export function heardFrom(element: Element, codes: string[]): Heard {
  const memory = memoryOf(element);
  const names = [
    ...new Set([
      ...(declared(element) ?? []),
      ...(memory?.names ?? []).map((name) => {
        const now = memory!.now?.[name];
        return now && codes.includes(now) ? now : name;
      }),
    ]),
  ].filter((name) => name !== NONE && isKnown(name));
  const time = quiet.get(element);
  return {
    names,
    instead: names.length > 0 && memory?.own === false,
    unsure:
      givenTo(element) === NONE && !names.length && saidBy(element) === null,
    tried: time !== undefined && performance.now() - time > 2500,
  };
}

/** Remembers what the panel has instead, by the name it'll have in the code. */
export function expect(where: Where, name: string) {
  const { path, text, index } = where.only!;
  const memory = all().find(({ names, where: { only } }) => {
    const isIt = only!.path === path && only!.text === text;
    return isIt && only!.index === index && names.includes(where.call!);
  });
  if (!memory || memory.now?.[where.call!] === name) return;
  memory.now = { ...memory.now, [where.call!]: name };
  save();
}

function remember({ control, text, own }: Press, name: string, sure: boolean) {
  let memory = memoryOf(control);
  if (memory?.names.includes(name)) {
    if (own && !memory.own) {
      memory.own = true;
      save();
    }
    return;
  }
  if (!memory) {
    const { site, component } = originOf(control);
    const where = aloneOf(control);
    where.only!.text = text;
    memory = {
      site: steady(site),
      component,
      where,
      said: saidBy(control),
      names: [],
    };
    all().push(memory);
  }
  if (own) memory.own = true;
  if (!sure && !memory.maybe?.includes(name))
    memory.maybe = [...(memory.maybe ?? []), name];
  else {
    if (!isMuted()) memory.own ??= false;
    memory.maybe = memory.maybe?.filter((other) => other !== name);
    // The code has the panel's by now, so the one before is gone.
    const now = memory.now ?? {};
    const old = Object.keys(now).find((key) => now[key] === name);
    memory.names = [...memory.names.filter((other) => other !== old), name];
  }
  save();
}

// ---- Which press it was ----

const HANDLERS = [
  "onClick",
  "onPointerDown",
  "onPointerUp",
  "onMouseDown",
  "onChange",
  "onSubmit",
  "action",
  "formAction",
];

/** What the functions are called that a press sets off. */
function handlersOf(control: Element) {
  const names = new Set<string>();
  for (const element of [control, control.closest("form")]) {
    const props = element && propsOf(element);
    for (const key of HANDLERS) {
      for (const handler of functionsIn(props?.[key])) {
        // Written on the spot, it's only called after where it goes.
        const name = handler.name.replace(/^bound /, "");
        if (name && name !== key && name !== "play") names.add(name);
      }
    }
  }
  return names;
}

/** What the functions are called that asked for this sound. */
const callers = () =>
  [
    ...(new Error().stack ?? "").matchAll(
      /^(?:\s*at (?:async )?(?:[\w$]+\.)*([\w$]+) \(|(?:async\*)?([\w$]+)@)/gm,
    ),
  ].map(([, chrome, others]) => chrome ?? others);

const PRESSED =
  /^((dbl)?click|(pointer|mouse)(down|up)|key(down|up)|touch(start|end)|submit)$/;
// What a page can still be told because of a press. Any other event, like a
// message from the server, came by itself.
const FOLLOWS =
  /^(change|input|load|loadend|error|abort|readystatechange|success|complete|finish|transitionend|animationend|toggle|close)$/;

const isFile = (element: unknown): element is HTMLInputElement =>
  element instanceof HTMLInputElement && element.type === "file";

const submitterOf = ({ submitter, target }: SubmitEvent) =>
  submitter ??
  (target as Element).querySelector(
    "button:not([type=button], [type=reset]), input[type=submit]",
  );

/** The press a sound is for, and whether that's certain. */
function pressFor(name: string): { press: Press; sure: boolean } | null {
  const { event } = window;
  if (event && PRESSED.test(event.type)) {
    const press = presses.at(-1);
    const target =
      event.type === "submit"
        ? submitterOf(event as SubmitEvent)
        : event.composedPath()[0];
    return press &&
      target instanceof Node &&
      (press.control.contains(target) ||
        (press.control as HTMLInputElement).labels?.[0]?.contains(target))
      ? { press, sure: true }
      : null;
  }
  // React draws what's new from a message to itself.
  const isOwn = event?.target instanceof MessagePort;
  if (event && !isOwn && !FOLLOWS.test(event.type)) return null;

  const now = performance.now();
  const open = presses.map((press) => {
    const { control, time, own, answered, ended } = press;
    const knows =
      !!declared(control)?.includes(name) ||
      !!memoryOf(control)?.names.includes(name);
    const silenced = givenTo(control) === NONE;
    const since = now - Math.max(time, answered ?? 0);
    return {
      press,
      knows,
      silenced,
      since,
      over: !!ended && since > DONE,
      // Turning a switch or opening a menu is mostly all there is to it.
      isWhole: !silenced && !knows && !!own && own !== "tap",
    };
  });
  const asked = callers();
  const named = open.filter(
    ({ press, since }) =>
      since < LONG &&
      [...handlersOf(press.control)].some((name) => asked.includes(name)),
  );
  if (named.length === 1) return { press: named[0].press, sure: true };

  const can = open.filter(
    ({ knows, silenced, since }) =>
      since < (knows ? LONG : silenced ? SILENCED : SOON),
  );
  const waiting = can.filter(({ over, isWhole }) => !over && !isWhole);
  const [one, ...more] = waiting.length ? waiting : can;
  if (!one || more.length) return null;
  return {
    press: one.press,
    sure: one.knows || one.silenced || isEnd(name),
  };
}

/** The element whose press led to this sound, or null when that isn't clear. */
export function leadsTo(name: string) {
  last = null;
  if (!isKnown(name) || name === NONE) return null;
  const found = pressFor(name);
  if (!found) return null;
  const { press, sure } = found;
  news = !memoryOf(press.control)?.names.includes(name);
  press.answered = performance.now();
  press.ended = isEnd(name);
  quiet.delete(press.control);
  remember(press, name, sure);
  return (last = press.control);
}

function add(control: Element) {
  const time = performance.now();
  presses = presses.filter(
    (press) => press.control !== control && time - press.time < LONG,
  );
  presses.push({ control, time, text: textAlone(control) });
  quiet.set(control, time);
}

/** Starts watching what's pressed. Gives a function that stops it. */
export function watch() {
  const stop = new AbortController();
  const early = { capture: true, passive: true, signal: stop.signal };
  const targetOf = (event: Event) => {
    const [first] = event.composedPath();
    const element = first instanceof Element ? first : null;
    return element?.closest(OURS) || (event.target as Element).closest?.(OURS)
      ? null
      : element;
  };
  const onPress = (event: Event) => {
    const target = targetOf(event);
    if (!target) return;
    if (isFile(target)) {
      const opener = presses.at(-1);
      if (!event.isTrusted && opener) openedBy.set(target, opener.control);
      return;
    }
    // The app's own scripts press things too.
    const recent = presses.at(-1);
    if (!event.isTrusted && !(recent && performance.now() - recent.time < 50))
      return;
    const control = meant(target);
    if (
      control &&
      (control.matches(ANY) ||
        control.hasAttribute("data-sound") ||
        control.hasAttribute("data-plays") ||
        isPressed(control))
    )
      add(control);
  };
  window.addEventListener("pointerdown", onPress, early);
  window.addEventListener("click", onPress, early);
  window.addEventListener(
    "submit",
    (event) => {
      const button = submitterOf(event as SubmitEvent);
      if (button && presses.at(-1)?.control !== button) add(button);
    },
    early,
  );
  window.addEventListener(
    "change",
    (event) => {
      const target = targetOf(event);
      // Choosing the file may have taken a while.
      if (isFile(target)) add(openedBy.get(target) ?? target);
    },
    early,
  );
  const off = onPlay((name, by) => {
    const press = by && presses.findLast(({ control }) => control === by);
    if (!press) return;
    press.own = name;
    const memory = memoryOf(press.control);
    if (memory && !memory.own) {
      memory.own = true;
      save();
    }
  });
  return () => {
    stop.abort();
    off();
    presses = [];
  };
}
