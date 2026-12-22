"use client";

import { useSyncExternalStore } from "react";
import { managers, type Manager } from "./install";
import { play, type PlayOptions, type Sound } from "./engine";
import type { Sounds } from "./match";
import { controls } from "./controls";
import { designSound, startingDesign } from "./design";
import { pack, same, unpack, type Match, type Saved, type Work } from "./saved";
import {
  applyEdits,
  applyMix,
  flat,
  mixControls,
  setFrom,
  withValues,
  type Mix,
} from "./set";
import { originals, soundIds, soundNames, type SoundId } from "./sounds";

/** The work on the other side of one change. */
interface Step extends Work {
  /** The change, as in "Undo Tap pitch". */
  label: string;
  /** What the panel shows for it. Left out, it stays where it is. */
  about?: SoundId | "all";
  /** Whether the checker made it. */
  fix?: boolean;
}

interface State extends Work {
  /** Every sound of the set, before the edits to single ones. */
  set: Sounds;
  /** What plays: the set with those edits. */
  sounds: Sounds;
  /** The changes undo goes back through, the latest one last. */
  past: Step[];
  /** The changes redo brings back, the next one last. */
  future: Step[];
  /** Whether the panel has all sounds, or only one. */
  all: boolean;
  /** That one, and with all sounds the last one played. */
  active: SoundId;
  /** The package manager the install command is written for. */
  manager: Manager;
}

// The name it had at first, so what people saved then still loads.
const STORAGE_KEY = "ui-sounds";
const HISTORY_KEY = "ui-sounds-history";
// How many changes can be undone.
const STEPS = 100;
let initial: State = {
  base: originals,
  mix: flat,
  edits: {},
  set: originals,
  sounds: originals,
  all: true,
  active: "tap",
  manager: "npm",
  past: [],
  future: [],
};

let lastSet = {
  base: originals as Sounds,
  mix: flat,
  set: originals as Sounds,
};
/** Works out the sounds, and the set only when that's what changed. */
function derive(work: Work): Pick<State, "set" | "sounds"> {
  const { base, mix, edits } = work;
  if (lastSet.base !== base || lastSet.mix !== mix)
    lastSet = { base, mix, set: applyMix(base, mix) };
  const { set } = lastSet;
  return { set, sounds: applyEdits(set, edits) };
}

type SavedStep = Saved & Omit<Step, keyof Work>;

const packStep = ({ label, about, fix, ...work }: Step): SavedStep => ({
  ...pack(work),
  label,
  about,
  fix,
});

const unpackStep = (saved: SavedStep): Step => ({
  ...unpack(saved),
  label: saved.label,
  about: saved.about,
  fix: saved.fix,
});

function loadHistory(): Pick<State, "past" | "future"> {
  try {
    const { past, future } = JSON.parse(localStorage.getItem(HISTORY_KEY)!);
    return { past: past.map(unpackStep), future: future.map(unpackStep) };
  } catch {
    // None yet, or nothing readable. The sounds are saved apart from it.
    return { past: [], future: [] };
  }
}

let state: State | null = null;
const listeners = new Set<() => void>();

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    const work = unpack(saved);
    return {
      ...work,
      ...derive(work),
      // Saved before there was a choice: matched sounds were all of them.
      all: saved.all ?? saved.matched !== false,
      active: soundIds.includes(saved.active) ? saved.active : initial.active,
      ...loadHistory(),
      manager: managers.includes(saved.manager)
        ? saved.manager
        : initial.manager,
    };
  } catch {
    // Storage is blocked or holds something unreadable: start fresh.
    return initial;
  }
}

const get = () => (state ??= load());

let saving: ReturnType<typeof setTimeout> | undefined;
let savedPast: Step[] | undefined;
function set(next: Partial<State>) {
  state = { ...get(), ...next };
  listeners.forEach((listener) => listener());
  // Dragging a slider changes the state many times a second.
  clearTimeout(saving);
  saving = setTimeout(() => {
    try {
      const { all, active, manager } = get();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...pack(get()), all, active, manager }),
      );
    } catch {}
    const { past, future } = get();
    if (past === savedPast) return;
    savedPast = past;
    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({
          past: past.map(packStep),
          future: future.map(packStep),
        }),
      );
    } catch {
      // No room for it all: rather none than one that no longer fits.
      try {
        localStorage.removeItem(HISTORY_KEY);
      } catch {}
    }
  }, 200);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStudio() {
  return useSyncExternalStore(subscribe, get, () => initial);
}

// One drag is one change, however many values it goes through. So is a run of
// key presses on the same control, and a double-click.
const PAUSE = 800;
const DOUBLE = 400;
let press = 0;
let pressedAt = -DOUBLE;
let pressed = false;
let last: {
  control: string;
  press: number;
  time: number;
  /** Everything as it was when the drag began. */
  start: State;
} | null = null;

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    ({ timeStamp }) => {
      if (timeStamp - pressedAt > DOUBLE) press++;
      pressedAt = timeStamp;
      pressed = true;
    },
    true,
  );
  for (const end of ["pointerup", "pointercancel"])
    window.addEventListener(end, () => (pressed = false), true);
}

const workOf = ({ base, mix, edits, match }: Work): Work => ({
  base,
  mix,
  edits,
  match,
});

const sameSet = (a: Work, b: Work) =>
  same([a.base, a.mix, a.match], [b.base, b.mix, b.match]);

/**
 * Every change to the sounds goes through here, so all of them can be undone.
 * `control` is what's being dragged, for changes that come in a stream.
 */
function change(
  part: Partial<Work>,
  { control, ...step }: Omit<Step, keyof Work> & { control?: string },
) {
  const now = get();
  const time = performance.now();
  const next: Work = { ...workOf(now), ...part };
  const start =
    last?.control === control &&
    last?.press === press &&
    (pressed || time - last.time < PAUSE)
      ? last.start
      : null;

  const made = derive(next);

  if (start && sameSet(start, next) && same(start.sounds, made.sounds)) {
    // Dragged back to where it started: nothing happened.
    last = null;
    const { set: before, sounds, past, future } = start;
    return set({ ...workOf(start), set: before, sounds, past, future });
  }
  if (!start && sameSet(now, next) && same(now.edits, next.edits)) return;
  last = control ? { control, press, time, start: start ?? now } : null;
  set({
    ...next,
    ...made,
    ...(!start && {
      past: [...now.past, { ...workOf(now), ...step }].slice(-STEPS),
      future: [],
    }),
  });
}

function step(from: "past" | "future", to: "past" | "future") {
  const now = get();
  const taken = now[from].at(-1);
  if (!taken) return;
  const { label, about, fix } = taken;
  const work = workOf(taken);
  last = null;
  set({
    ...work,
    ...derive(work),
    // The panel shows what changed.
    all: about ? about === "all" : now.all,
    active: about && about !== "all" ? about : now.active,
    [from]: now[from].slice(0, -1),
    [to]: [...now[to], { ...workOf(now), label, about, fix }],
  });
  return label;
}

/** Takes back the last change. Gives its name, if there was one. */
export const undo = () => step("past", "future");

/** Brings back the last change undone. Gives its name, if there was one. */
export const redo = () => step("future", "past");

// The sound playing from the panel. The next one cuts it short, so dragging a
// slider on a long sound doesn't pile up copies of it.
let stopPreview = () => {};
const previewListeners = new Set<(sound: Sound) => void>();

export function preview() {
  const { sounds, active } = get();
  stopPreview();
  stopPreview = play(sounds[active]);
  previewListeners.forEach((listener) => listener(sounds[active]));
}

/** Calls back each time the panel plays its sound. */
export function onPreview(listener: (sound: Sound) => void) {
  previewListeners.add(listener);
  return () => {
    previewListeners.delete(listener);
  };
}

// While a slider moves, the sound plays again at most this often, in ms.
const PREVIEW_GAP = 130;
let lastPreview = 0;
let nextPreview: ReturnType<typeof setTimeout> | undefined;

function previewSoon() {
  clearTimeout(nextPreview);
  const wait = lastPreview + PREVIEW_GAP - performance.now();
  nextPreview = setTimeout(
    () => {
      lastPreview = performance.now();
      preview();
    },
    Math.max(wait, 0),
  );
}

/** Changes the panel's sound, and no other, and plays the result. */
export function edit(values: Partial<Sound>) {
  const { set, edits, active } = get();
  const [key] = Object.keys(values) as (keyof Sound)[];
  const { name, label } = controls.get(key)!;
  change(
    {
      edits: {
        ...edits,
        [active]: withValues(set[active], edits[active], values),
      },
    },
    {
      label: `${soundNames[active]} ${(name ?? label).toLowerCase()}`,
      about: active,
      control: `${active} ${key}`,
    },
  );
  previewSoon();
}

/** Changes every sound, each in its own way, and plays the last one heard. */
export function editAll(key: keyof Mix, value: number) {
  const { label } = mixControls.find((control) => control.key === key)!;
  change(
    { mix: { ...get().mix, [key]: value } },
    {
      label: `${label.toLowerCase()} of all sounds`,
      about: "all",
      control: `all ${key}`,
    },
  );
  previewSoon();
}

/** Starts the set again from a preset. Edits to single sounds stay. */
export function applyPreset(base: Sounds, name: string) {
  change(
    { base, mix: flat, match: undefined },
    { label: `${name} preset`, about: "all" },
  );
  previewSoon();
}

/**
 * Starts the set again from a design that was read, and plays how it says
 * "done". Edits to single sounds stay.
 */
export function applyMatch(match: Match) {
  const design = { ...startingDesign, ...match.found };
  change(
    { base: setFrom(designSound(design)), mix: flat, match },
    { label: match.site ? `${match.site} match` : "match" },
  );
  playAfter("success");
}

/** Whether undo would take back the match the sounds have now. */
export const undoesMatch = ({ match, past }: State) =>
  !!match && past.length > 0 && !same(past.at(-1)!.match, match);

/** Makes the checker's changes, as edits to the sounds it names. */
export function applyFix(changed: Partial<Sounds>, label: string) {
  const { set, edits } = get();
  const ids = Object.keys(changed) as SoundId[];
  const next = { ...edits };
  for (const id of ids) next[id] = withValues(set[id], edits[id], changed[id]!);
  change(
    { edits: next },
    { label, about: ids.length === 1 ? ids[0] : undefined, fix: true },
  );
  return get().sounds;
}

/** Opens a sound in the panel, or all of them. */
export function select(what: SoundId | "all") {
  if (what === "all") set({ all: true });
  else set({ all: false, active: what });
}

export function setManager(manager: Manager) {
  set({ manager });
}

/**
 * Starts from an app's own sounds instead of the originals. What's saved in
 * this browser stays, unless the app's sounds have changed since: then they
 * win, and undo brings the rest back.
 */
export function startFrom(sounds: Sounds, changed: boolean) {
  initial = { ...initial, base: sounds, set: sounds, sounds };
  let saved = false;
  try {
    saved = localStorage.getItem(STORAGE_KEY) !== null;
  } catch {}
  if (!saved) return set(initial);
  if (changed && !same(get().sounds, sounds))
    change(
      { base: sounds, mix: flat, edits: {}, match: undefined },
      { label: "sounds from your code", about: "all" },
    );
}

/** What "Reset" goes back to. */
export const startingSounds = () => initial.base;

/** Makes this the sound that changes to all of them are heard on. */
export const hear = (id: SoundId) => set({ active: id });

/** Puts the panel's sound back in line with the set. */
export function resetSound() {
  const { edits, active } = get();
  change(
    { edits: { ...edits, [active]: undefined } },
    { label: `${soundNames[active]} reset`, about: active },
  );
  previewSoon();
}

/** Puts the set back to how it started. Edits to single sounds stay. */
export function resetSet() {
  change(
    { base: initial.base, mix: flat, match: undefined },
    { label: "reset of all sounds", about: "all" },
  );
  previewSoon();
}

/** Puts every edited sound back in line with the set. */
export function clearEdits() {
  change({ edits: {} }, { label: "clearing edits", about: "all" });
  previewSoon();
}

/**
 * For sounds that play a while after the press: the panel stays on whatever
 * is being edited by then.
 */
export function playAfter(id: SoundId, options?: PlayOptions) {
  play(get().sounds[id], options);
}

/** What the examples call: plays their sound and opens it in the panel. */
export function trigger(id: SoundId, options?: PlayOptions) {
  const { sounds, active, all } = get();
  if (active !== id || all) select(id);
  play(sounds[id], options);
}

const openListeners = new Set<() => void>();

/** Plays a sound and opens the panel on it, if it's closed. */
export function openEditor(id: SoundId) {
  trigger(id);
  openListeners.forEach((listener) => listener());
}

/** Calls back each time something asks for the panel. */
export function onOpenEditor(listener: () => void) {
  openListeners.add(listener);
  return () => {
    openListeners.delete(listener);
  };
}
