"use client";

import { useSyncExternalStore } from "react";
import {
  isFile,
  play as playSound,
  type PlayOptions,
  type Sound,
} from "../sound/engine";
import { prepare } from "../sound/struck/real";
import type { Sounds } from "../sound/match";
import { controls } from "../sound/controls";
import { designSound, startingDesign } from "../matching/design";
import {
  applyLinks,
  applyOwn,
  asItCame,
  attach,
  change as changeLinked,
  changeAlone,
  detach,
  putBack,
  settle,
  type Family,
  type Links,
} from "../sound/family";
import { hoverFrom } from "./changes";
import {
  aboutOf,
  makeHistory,
  type About,
  type Kept,
  type Made,
  type Step,
  type Steps,
} from "./history";
import {
  hasOwn,
  difference,
  howItDiffers,
  isChanged,
  isUnsaid,
  partSound,
  plain,
  type Part,
  type Parts,
} from "./parts";
import {
  pack,
  same,
  unpack,
  workOf,
  type Match,
  type Saved,
  type Work,
} from "./saved";
import {
  applyMix,
  flat,
  mixControls,
  setFrom,
  withValues,
  type Mix,
} from "../sound/set";
import { soundNames } from "../sound/about";
import { originals, soundIds, type SoundId } from "../sound/sounds";

interface State extends Kept {
  /** Whether the panel has all sounds, or only one. */
  all: boolean;
  /** That one, and with all sounds the last one played. */
  active: SoundId;
  /** Or the part of an app it's on. In `parts` once something is changed. */
  picked?: { key: string; part: Part };
  /** Whether that one was picked on the page, so nothing moves along with it. */
  alone?: boolean;
}

// The name it had at first, so what people saved then still loads.
const STORAGE_KEY = "ui-sounds";
const HISTORY_KEY = "ui-sounds-history";

let initial: State = {
  base: originals,
  mix: flat,
  links: asItCame,
  edits: {},
  detached: {},
  own: originals,
  set: originals,
  sounds: originals,
  all: true,
  active: "tap",
  past: [],
  future: [],
};

let lastOwn: { base: Sounds; mix: Mix; own: Sounds } | undefined;
let lastSet: { own: Sounds; links: Links; set: Sounds } | undefined;
/** Works out the sounds, and only the parts that changed. */
function derive(work: Work): Made {
  const { base, mix, links } = work;
  if (lastOwn?.base !== base || lastOwn.mix !== mix)
    lastOwn = { base, mix, own: applyMix(base, mix) };
  const { own } = lastOwn;
  if (lastSet?.own !== own || lastSet.links !== links)
    lastSet = { own, links, set: applyLinks(own, links) };
  const { set } = lastSet;
  return { own, set, sounds: applyOwn(set, work) };
}

type SavedStep = Saved & About;

const packStep = (step: Step): SavedStep => ({
  ...pack(step),
  ...aboutOf(step),
});

const unpackStep = (saved: SavedStep): Step => ({
  ...unpack(saved),
  ...aboutOf(saved),
});

function loadHistory(): Steps {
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
    };
  } catch {
    // Storage is blocked or holds something unreadable: start fresh.
    return initial;
  }
}

const get = () => (state ??= load());
export { get as read, subscribe as onChange };

let saving: ReturnType<typeof setTimeout> | undefined;
let savedPast: Step[] | undefined;
function save() {
  clearTimeout(saving);
  saving = undefined;
  try {
    const { all, active } = get();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...pack(get()), all, active }),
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
}

function set(next: Partial<State>) {
  state = { ...get(), ...next };
  listeners.forEach((listener) => listener());
  // Dragging a slider changes the state many times a second.
  clearTimeout(saving);
  saving = setTimeout(save, 200);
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

const history = makeHistory<State>();

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    ({ timeStamp }) => history.pressDown(timeStamp),
    true,
  );
  for (const end of ["pointerup", "pointercancel"])
    window.addEventListener(end, history.letGo, true);
}

/**
 * Takes over what another tab has saved. Anything done here saves all of it
 * again, so this tab would put its older work back over that.
 */
function takeOver({ key, newValue }: StorageEvent) {
  // Not read yet, or about to be saved from here.
  if (!state || !newValue || saving !== undefined) return;
  if (key === STORAGE_KEY)
    try {
      const work = workOf(unpack(JSON.parse(newValue)));
      if (same(work, workOf(state))) return;
      state = { ...state, ...work, ...derive(work) };
    } catch {
      return;
    }
  else if (key === HISTORY_KEY) {
    state = { ...state, ...loadHistory() };
    savedPast = state.past;
  } else return;
  history.end();
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", takeOver);
  // Reloaded or closed right after a change.
  window.addEventListener("pagehide", () => {
    if (saving !== undefined) save();
  });
}

/**
 * Every change to the sounds goes through here, so all of them can be undone.
 * `control` is what's being dragged, for changes that come in a stream.
 */
function change(part: Partial<Work>, what: About & { control?: string }) {
  const now = get();
  const time = performance.now();
  const next: Work = { ...workOf(now), ...part };
  const made = history.change(now, { ...next, ...derive(next) }, what, time);
  if (made) set(made);
}

function step(from: keyof Steps, to: keyof Steps) {
  const now = get();
  const taken = history.step(now, from, to);
  if (!taken) return;
  const { work, steps } = taken;
  const { label, about, part } = taken.about;
  const shown = part && (work.parts?.[part] ?? now.parts?.[part]);
  set({
    ...work,
    ...derive(work),
    // The panel shows what changed.
    all: about ? about === "all" : now.all && !shown,
    active: about && about !== "all" ? about : now.active,
    alone: about && about === now.active && !now.all ? now.alone : undefined,
    picked: shown
      ? { key: part, part: plain(shown) }
      : about
        ? undefined
        : now.picked,
    ...steps,
  });
  return label;
}

/**
 * The parts that undo and redo know, besides one that's still selected. A new
 * one with the name of one of those would take its place there.
 */
export function partsBefore(but?: string): Parts {
  const { past, future } = get();
  const all = Object.assign({}, ...[...past, ...future].map((s) => s.parts));
  if (but) delete all[but];
  return all;
}

/** Takes back the last change. Gives its name, if there was one. */
export const undo = () => step("past", "future");

/** Brings back the last change undone. Gives its name, if there was one. */
export const redo = () => step("future", "past");

// Any of them can be one of something real here.
prepare();

/** What the sounds here go through. */
interface Player {
  play: typeof playSound;
  /** Says that what someone just did has its sound. */
  claim: () => void;
}
let player: Player = { play: playSound, claim: () => {} };

/** For a page that plays sounds of its own around these, and can be muted. */
export function playWith(next: Player) {
  player = next;
}

/** Which part it is that's being pressed, for a page that has them. */
let pressedPart: () => string | undefined = () => undefined;

export function setPressedPart(tell: typeof pressedPart) {
  pressedPart = tell;
}

const play: typeof playSound = (sound, options) => player.play(sound, options);

/** Plays a sound that isn't one of the set. */
export function playOther(sound: Sound) {
  player.claim();
  play(sound);
}

// The sound playing from the panel. The next one cuts it short, so dragging a
// slider on a long sound doesn't pile up copies of it.
let stopPreview = () => {};
let stopTogether = () => {};
const previewListeners = new Set<(sound: Sound) => void>();

export function preview() {
  const { sound, silent } = current(get());
  player.claim();
  stopTogether();
  stopPreview();
  if (silent) return;
  stopPreview = play(sound);
  previewListeners.forEach((listener) => listener(sound));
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
  player.claim();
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

const wordFor = (key: keyof Sound) => {
  const { name, label } = controls.get(key)!;
  return (name ?? label).toLowerCase();
};

/** What the panel has: a sound, or a part of an app with one of its own. */
export function current(studio: State) {
  const { own, set, sounds, edits, detached, active, picked, parts } = studio;
  if (!picked)
    return {
      name: soundNames[active],
      sound: sounds[active],
      set: set[active],
      own: own[active],
      edits: edits[active],
      detached: detached[active],
      changed: !!(edits[active] ?? detached[active]),
      silent: sounds[active].volume === 0,
    };
  const part = parts?.[picked.key] ?? picked.part;
  const from = sounds[part.from ?? "tap"];
  return {
    name: part.label,
    sound: partSound(sounds, part),
    set: from,
    own: from,
    edits: part.edits,
    detached: part.detached,
    changed: !same(parts?.[picked.key], initial.parts?.[picked.key]),
    silent: part.from === null,
  };
}

/** Changes the part of an app that the panel is on. */
export function changePart(to: Partial<Part>, label: string, control?: string) {
  const { picked, parts } = get();
  if (!picked) return;
  const { key } = picked;
  change(
    { parts: { ...parts, [key]: { ...picked.part, ...parts?.[key], ...to } } },
    { label, part: key, control },
  );
}

/** One setting of that part. Undefined puts it back. */
function changePartSetting(key: keyof Sound, to?: Sound[keyof Sound]) {
  const { set, edits, detached, name } = current(get());
  const value = to ?? set[key];
  changePart(
    detached && key in detached
      ? { detached: { ...detached, [key]: value } }
      : { edits: withValues(set, edits, { [key]: value }) },
    `${name} ${wordFor(key)}`,
    `part ${get().picked!.key} ${key}`,
  );
  previewSoon();
}

/** Changes one setting of the panel's sound, as `make` does it. */
function changeSetting(
  key: keyof Sound,
  make: (from: State, id: SoundId) => Family,
) {
  const now = get();
  const { active } = now;
  const control = `${active} ${key}`;
  // From where the drag began, so nothing is lost on the way to an end.
  const { links, edits, detached } = make(
    history.startOf(control, performance.now()) ?? now,
    active,
  );
  change(
    { links, edits, detached },
    {
      label: `${soundNames[active]} ${wordFor(key)}`,
      about: active,
      control,
    },
  );
  previewSoon();
}

/**
 * Changes a setting of the panel's sound, and with it every sound it's linked
 * to, and plays the result.
 */
export const edit = (key: keyof Sound, value: Sound[keyof Sound]) =>
  get().picked
    ? changePartSetting(key, value)
    : changeSetting(key, (from, id) =>
        get().alone
          ? changeAlone(from.set, from.sounds, from, { [id]: { [key]: value } })
          : changeLinked(from.own, from, id, key, value),
      );

/** Puts a setting of the panel's sound back, see `putBack`. */
export const resetSetting = (key: keyof Sound) =>
  get().picked
    ? changePartSetting(key)
    : changeSetting(key, (from, id) =>
        get().alone && from.edits[id]?.[key] === undefined
          ? changeAlone(from.set, from.sounds, from, {
              [id]: { [key]: from.set[id][key] },
            })
          : putBack(from.own, from, id, key),
      );

function togglePartLink(key: keyof Sound) {
  const now = get();
  const { name, sound, set, edits, detached } = current(now);
  const linked = !(detached && key in detached);
  const rest = { ...detached };
  delete rest[key];
  changePart(
    linked
      ? {
          edits: withValues(set, edits, { [key]: set[key] }),
          detached: { ...detached, [key]: sound[key] },
        }
      : {
          edits: withValues(
            set,
            edits,
            settle(now.set, sound, now.links, now.mix, key),
          ),
          detached: Object.keys(rest).length ? rest : undefined,
        },
    `${linked ? "detaching" : "linking"} ${name} ${wordFor(key)}`,
  );
  if (current(get()).sound[key] !== sound[key]) previewSoon();
}

/** Detaches a setting of the panel's sound from the rest, or links it again. */
export function toggleLink(key: keyof Sound) {
  const now = get();
  if (now.picked) return togglePartLink(key);
  const { set, sounds, mix, active, detached: own } = now;
  const linked = !(own[active] && key in own[active]);
  const { edits, detached } = linked
    ? detach(now, active, key, sounds[active][key])
    : attach(set, sounds[active], now, mix, active, key);
  change(
    { edits, detached },
    {
      label: `${linked ? "detaching" : "linking"} ${soundNames[active]} ${wordFor(key)}`,
      about: active,
    },
  );
  // It may have moved to the nearest note or beat.
  if (get().sounds[active][key] !== sounds[active][key]) previewSoon();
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

/** Has pointing at something sound in an app, or not. */
export const turnHover = (on: boolean) =>
  change({ hover: on || undefined }, { label: "hover sounds", about: "all" });

/** The same for a kind of thing, by the sound it plays. Undefined is as usual. */
export function turnHoverOf(name: string, to: boolean | undefined) {
  const pointing = { ...get().pointing };
  if (to === undefined) delete pointing[name];
  else pointing[name] = to;
  const isSound = name in soundNames;
  change(
    { pointing: Object.keys(pointing).length ? pointing : undefined },
    {
      label: `${isSound ? soundNames[name as SoundId] : (get().parts?.[name]?.label ?? name)} hover sound`,
      ...(isSound ? { about: name as SoundId } : { part: name }),
    },
  );
}

/** And for a part of the app. */
export function turnHoverOn(key: string, part: Part, to: boolean | undefined) {
  const parts = { ...get().parts };
  const next = { ...part, ...parts[key], hover: to };
  parts[key] = next;
  // Back to how it was, there's nothing to say about it.
  if (to === undefined && !isChanged(next) && !initial.parts?.[key])
    delete parts[key];
  change(
    { parts: Object.keys(parts).length ? parts : undefined },
    { label: `${part.label} hover sound`, part: key },
  );
}

/**
 * Has a part that only differs on hover play what the others like it do by
 * now. Not a change.
 */
export function keepUp(key: string, like: Part) {
  const { parts } = get();
  const part = parts?.[key];
  if (!part || isChanged(part)) return;
  const { from, edits, detached } = like;
  set({
    parts: {
      ...parts,
      [key]: {
        ...part,
        from,
        edits,
        detached,
        before: { from, edits, detached },
      },
    },
  });
}

/**
 * How single sounds differ, for another preset. One that plays another's file
 * plays that one's in the new preset, as the files of this one have no place
 * there. So does one that plays another just as it is, once there are files.
 */
function ownIn(base: Sounds): Pick<State, "edits" | "detached"> {
  const { set, sounds, edits, detached } = get();
  const own = { edits: { ...edits }, detached: { ...detached } };
  for (const id of soundIds) {
    const sound = sounds[id];
    if (!edits[id] && !detached[id]) continue;
    const like = isFile(sound)
      ? sound.real !== set[id].real &&
        soundIds.find((other) => set[other].real === sound.real)
      : isFile(base[id]) &&
        soundIds.find((other) => other !== id && same(sounds[other], sound));
    // A file of someone's own stays.
    if (!like) continue;
    const more = difference(isFile(sound) ? set[like] : sounds[like], sound);
    delete more.real;
    const kept = isFile(base[like])
      ? more
      : "volume" in more && { volume: more.volume };
    const next = howItDiffers(base[id], { ...base[like], ...kept });
    own.edits[id] = next.edits;
    own.detached[id] = next.detached;
  }
  return own;
}

/**
 * Starts the set again from a preset. How single sounds differ stays. `parts`
 * are the ones an app has, when some play a file of that preset.
 */
export function applyPreset(base: Sounds, name: string, parts = get().parts) {
  change(
    {
      base,
      mix: flat,
      links: asItCame,
      match: undefined,
      parts,
      ...ownIn(base),
    },
    { label: `${name} preset`, about: "all" },
  );
  previewSoon();
}

/** The parts with the files they have in the code, whatever was picked since. */
export function ownFiles() {
  const { parts } = get();
  return (
    parts &&
    Object.fromEntries(
      Object.entries(parts).map(([name, part]) => {
        const { real } = initial.parts?.[name]?.detached ?? {};
        return [
          name,
          isFile({ real }) && isFile(part.detached ?? {})
            ? { ...part, detached: { ...part.detached, real } }
            : part,
        ];
      }),
    )
  );
}

/**
 * Starts the set again from a design that was read, and plays how it says
 * "done". How single sounds differ stays.
 */
export function applyMatch(match: Match) {
  const design = { ...startingDesign, ...match.found };
  const base = setFrom(designSound(design));
  change(
    {
      base,
      mix: flat,
      links: asItCame,
      match,
      ...ownIn(base),
    },
    { label: match.site ? `${match.site} match` : "match" },
  );
  player.claim();
  playAfter("success");
}

/** Whether undo would take back the match the sounds have now. */
export const undoesMatch = ({ match, past }: State) =>
  !!match && past.length > 0 && !same(past.at(-1)!.match, match);

/** Makes the checker's changes, to the sounds it names and no others. */
export function applyFix(changed: Partial<Sounds>, label: string) {
  const now = get();
  const ids = Object.keys(changed) as SoundId[];
  const { edits, detached } = changeAlone(now.set, now.sounds, now, changed);
  change(
    { edits, detached },
    { label, about: ids.length === 1 ? ids[0] : undefined, fix: true },
  );
  return get().sounds;
}

/**
 * Opens a sound in the panel, or all of them. Picked on the page, it's changed
 * alone: someone who points at a button means the buttons.
 */
export function select(what: SoundId | "all", alone?: boolean) {
  if (what === "all") set({ all: true, picked: undefined, alone: undefined });
  else set({ all: false, active: what, picked: undefined, alone });
}

/** Opens a part of an app in the panel. It has no sound of its own yet. */
export function pick(key: string, part: Part) {
  set({ all: false, picked: { key, part }, alone: undefined });
}

/** What was found out about a part since it was picked. Not a change. */
export function learn(key: string, where: Partial<Part["where"]>) {
  const { picked, parts } = get();
  const knowing = (part: Part): Part =>
    part.where ? { ...part, where: { ...part.where, ...where } } : part;
  set({
    ...(picked?.key === key && {
      picked: { key, part: knowing(picked.part) },
    }),
    ...(parts?.[key] && { parts: { ...parts, [key]: knowing(parts[key]) } }),
  });
}

/** Drops a part that the code has by now. Not a change. */
export function forget(key: string) {
  const rest = { ...get().parts };
  delete rest[key];
  set({ parts: Object.keys(rest).length ? rest : undefined });
}

/**
 * Leaves a part to the code, which has it by now. Not a change, and undo still
 * goes back to what it played before, though its element says something else.
 */
export function adopt(key: string) {
  const { parts, past, future, picked } = get();
  const part = parts?.[key];
  if (!part?.where) return;
  const { where } = part;
  const own = hasOwn(part);
  const said = own ? key : (part.from ?? "none");
  const now: Part["where"] = {
    ...where,
    was: part.from,
    named: own || undefined,
    handed: false,
    ...(where.attribute?.[0] === "data-sound" && {
      attribute: ["data-sound", said],
    }),
  };
  const later = (step: Step): Step => {
    const there = step.parts?.[key] ?? plain(part);
    const before =
      part.hover === undefined || there.hover !== undefined
        ? there
        : { ...there, hover: !part.hover };
    // By its name in the code, or by where it is if it has none there, also
    // once it's taken out again.
    return {
      ...step,
      parts: {
        ...step.parts,
        [key]:
          own && isUnsaid(before)
            ? { ...before, where: now }
            : own
              ? { ...before, where: undefined }
              : { ...before, before: { from: part.from }, where: now },
      },
    };
  };
  const rest = { ...parts };
  delete rest[key];
  if (own)
    rest[key] = initial.parts?.[key] ?? {
      ...part,
      where: undefined,
      hover: undefined,
    };
  set({
    parts: Object.keys(rest).length ? rest : undefined,
    past: past.map(later),
    future: future.map(later),
    // What's selected plays that now, with nothing changed about it.
    ...(picked?.key === key &&
      !own && {
        picked: {
          key,
          part: {
            label: part.label,
            from: part.from,
            before: { from: part.from },
            where: now,
          },
        },
      }),
  });
}

/** Whether it's on something picked on the page, which is changed alone. */
export const isPicked = ({ picked, alone }: State) => !!(picked || alone);

/** Which sound the panel's one is by now, if it's one just as it is. */
export function playsNow(studio: State): SoundId | null | undefined {
  const { active, picked, parts, sounds } = studio;
  if (picked) return (parts?.[picked.key] ?? picked.part).from;
  if (sounds[active].volume === 0) return null;
  if (!studio.edits[active] && !studio.detached[active]) return active;
  return soundIds.find(
    (id) => id !== active && same(sounds[id], sounds[active]),
  );
}

/** Has what's picked play this sound, just as it is. Null is none. */
export function playInstead(from: SoundId | null) {
  const { picked, active, edits, detached, set, sounds } = get();
  const label = (name: string) =>
    `${name} playing ${from ? soundNames[from] : "nothing"}`;
  if (picked)
    changePart(
      { from, edits: undefined, detached: undefined },
      label(current(get()).name),
    );
  else {
    const to =
      from === active
        ? set[active]
        : from
          ? sounds[from]
          : { ...sounds[active], volume: 0 };
    const own = howItDiffers(set[active], to);
    change(
      {
        edits: { ...edits, [active]: own.edits },
        detached: { ...detached, [active]: own.detached },
      },
      { label: label(soundNames[active]), about: active },
    );
  }
  preview();
}

/** Plays one while it's only pointed at. Null stops it. */
export function hearFirst(what: SoundId | Sound | null) {
  player.claim();
  stopTogether();
  stopPreview();
  if (what)
    stopPreview = play(typeof what === "string" ? get().sounds[what] : what);
}

/**
 * Starts from what an app's code has instead of the originals. What's saved in
 * this browser stays, unless the code has changed since: then that wins, and
 * undo brings the rest back.
 */
export function startFrom(work: Work, changed: boolean) {
  savedAs(work);
  let saved = false;
  try {
    saved = localStorage.getItem(STORAGE_KEY) !== null;
  } catch {}
  if (!saved) return set(initial);
  if (
    changed &&
    !same(
      [get().sounds, get().parts, hoverFrom(get())],
      [initial.sounds, initial.parts, hoverFrom(initial)],
    )
  )
    change(workOf(initial), { label: "sounds from your code", about: "all" });
}

/** Takes this as what the code has. What's in the panel stays as it is. */
export function savedAs(work: Work) {
  initial = { ...initial, ...workOf(work), ...derive(work) };
}

/**
 * Has all of it said in other words, also what undo and redo go back to. Not a
 * change, as it's the same to anyone who hears it.
 */
export function reword(say: <T extends Work>(work: T) => T) {
  const now = get();
  const work = say(workOf(now));
  const past = now.past.map(say);
  const future = now.future.map(say);
  const isSame =
    past.every((step, i) => step === now.past[i]) &&
    future.every((step, i) => step === now.future[i]) &&
    same(work, workOf(now));
  if (!isSame) set({ ...work, ...derive(work), past, future });
}

/** What the app's code has, and what "Reset" goes back to. */
export const starting = (): Work & Pick<State, "sounds"> => initial;

/** Makes this the sound that changes to all of them are heard on. */
export const hear = (id: SoundId) => set({ active: id });

/** Puts the panel's sound back in line with the set, all of it linked. */
export function resetSound() {
  const { edits, detached, active, picked, parts } = get();
  if (picked) {
    const { key } = picked;
    const { name } = current(get());
    const rest = { ...parts };
    delete rest[key];
    const before = initial.parts?.[key];
    if (before) rest[key] = before;
    change(
      { parts: Object.keys(rest).length ? rest : undefined },
      { label: `${name} reset`, part: key },
    );
    return previewSoon();
  }
  change(
    {
      edits: { ...edits, [active]: undefined },
      detached: { ...detached, [active]: undefined },
    },
    { label: `${soundNames[active]} reset`, about: active },
  );
  previewSoon();
}

/** Puts the set back to how it started. How single sounds differ stays. */
export function resetSet() {
  change(
    {
      base: initial.base,
      mix: initial.mix,
      links: initial.links,
      match: undefined,
      parts: ownFiles(),
      ...ownIn(initial.base),
    },
    { label: "reset of all sounds", about: "all" },
  );
  previewSoon();
}

/** Puts every sound back in line with the set, all of them linked. */
export function clearEdits() {
  change(
    { edits: {}, detached: {} },
    { label: "clearing edits", about: "all" },
  );
  previewSoon();
}

/**
 * For sounds that play a while after the press: the panel stays on whatever
 * is being edited by then.
 */
export function playAfter(id: SoundId, options?: PlayOptions) {
  play(get().sounds[id], options);
}

// A few that follow each other in a real interface: something opens, you pick
// and switch, it saves, it's done.
const TOGETHER: SoundId[] = ["open", "select", "toggle", "check", "success"];

/** Plays those one after another, on the set's own beat. */
export function playTogether() {
  player.claim();
  stopPreview();
  stopTogether();
  const { sounds, set } = get();
  // Check's two notes are two beats apart, so this is every eight.
  const every = set.check.gap * 4;
  const playing: (() => void)[] = [];
  const timers = TOGETHER.map((id, i) =>
    setTimeout(() => playing.push(play(sounds[id])), i * every),
  );
  stopTogether = () => {
    timers.forEach(clearTimeout);
    playing.forEach((stop) => stop());
  };
}

/** What the examples call: plays their sound and opens it in the panel. */
export function trigger(id: SoundId, options?: PlayOptions) {
  const { sounds, active, all, picked, parts = {} } = get();
  player.claim();
  const key = pressedPart();
  const part = key && (parts[key] ?? (picked?.key === key && picked.part));
  // Someone gave this one another sound.
  if (key && part) {
    if (picked?.key !== key) pick(key, plain(part));
    if (part.from) play(partSound(sounds, part), options);
    return;
  }
  if (active !== id || all || picked) select(id);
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
