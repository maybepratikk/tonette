import {
  isAwake,
  isFile,
  isReal,
  play as playSound,
  rouse,
  wake,
  type Sound,
} from "@/lib/sound/engine";
import { animate } from "@/lib/sound/motion";
import { originals } from "@/lib/sound/sounds";
import type { PlayOptions, SoundSet } from "../package/types/vanilla";

// What plays in someone's app. The panel hears about it from here, so that
// nothing of the panel is needed when it isn't there.

/** Loads what plays real things, which only an app that has some needs. */
function getReal(some: (Partial<Sound> | undefined)[]) {
  if (typeof window === "undefined") return;
  const real = some.filter((sound) => sound && isReal(sound));
  const files = real.filter((sound) => isFile(sound!));
  if (files.length)
    void import("@/lib/sound/files").then(({ prepare }) => prepare(files));
  if (real.length > files.length)
    void import("@/lib/sound/struck/real").then(({ prepare }) =>
      prepare(real.filter((sound) => !isFile(sound!))),
    );
}

let sounds: SoundSet = originals;
// What the app has, and what the panel has instead while it's there.
let apps: SoundSet | undefined;
let panels: SoundSet | undefined;

/** The name for no sound at all. */
export const NONE = "none";

/** Whether there's a sound with this name. */
export const isKnown = (name: string) =>
  name === NONE || !!(Object.hasOwn(sounds, name) && sounds[name]);

/** Plays these from now on, and the originals for what they leave out. */
export function setSounds(set?: SoundSet) {
  apps = set;
  sounds = { ...originals, ...(panels ?? apps) };
  getReal(Object.values(sounds));
}

/** Plays the panel's from now on, whatever the app has, or stops doing so. */
export function setPanelSounds(set?: SoundSet) {
  panels = set;
  setSounds(apps);
}

let coming: Promise<unknown> | undefined;

/** Has what plays before the app's sounds are here wait for them. */
export function waitFor(them: Promise<unknown>) {
  const now = them
    .catch(() => {})
    .then(() => {
      if (coming === now) coming = undefined;
    });
  coming = now;
}

const MUTED = "tonette-muted";
const VOLUME = "tonette-volume";
const settingListeners = new Set<() => void>();
// Until the page is left, where the browser won't keep it.
let mutedHere = false;
let volumeHere = 1;

/** Whether this browser asked for silence. */
export function isMuted() {
  try {
    if (localStorage.getItem(MUTED) !== null) return true;
  } catch {}
  return mutedHere;
}

/** Mutes the app in this browser until it's turned back on. */
export function setMuted(muted: boolean) {
  try {
    if (muted) localStorage.setItem(MUTED, "");
    else localStorage.removeItem(MUTED);
    mutedHere = false;
  } catch {
    mutedHere = muted;
  }
  settingListeners.forEach((listener) => listener());
}

/** How loud this browser wants the app, from 0 to 1. */
export function getVolume() {
  try {
    const kept = localStorage.getItem(VOLUME);
    if (kept !== null) return between(Number(kept));
  } catch {}
  return volumeHere;
}

const between = (volume: number) =>
  // Anything that isn't a number is as if nobody had said.
  Number.isNaN(volume) ? 1 : Math.min(Math.max(volume, 0), 1);

/** Turns the app down in this browser. 1 is as loud as it was made. */
export function setVolume(volume: number) {
  const next = between(volume);
  try {
    if (next < 1) localStorage.setItem(VOLUME, String(next));
    else localStorage.removeItem(VOLUME);
    volumeHere = 1;
  } catch {
    volumeHere = next;
  }
  settingListeners.forEach((listener) => listener());
}

/** Halfway has to sound like half, and ears take more than half off for that. */
const level = () => getVolume() ** 2;

/** Calls back when it's muted, unmuted, or louder or quieter, in another tab too. */
export function onSettings(listener: () => void) {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === MUTED || key === VOLUME || key === null) listener();
  };
  settingListeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    settingListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

type PlayListener = (name: string, by?: Element | null) => void;
const playListeners = new Set<PlayListener>();

/** Calls back with the name of each sound the app plays, and what for. */
export function onPlay(listener: PlayListener) {
  playListeners.add(listener);
  return () => {
    playListeners.delete(listener);
  };
}

/** The same for a press that's done, as phones don't start audio before. */
export function getReadyNow() {
  if (!isMuted()) wake();
}

/** Gets ready to play, once the page has shown what's pressed. */
export function getReady() {
  if (!isMuted()) requestAnimationFrame(() => setTimeout(wake));
}

/** How loud pointing at something is, beside Tick. */
const POINTING = 0.5;
/** How late it can still be for what someone does now, in ms. */
const LATE = 500;

/**
 * Plays the one sound for pointing at something: the app's own Tick, only just
 * there, or what it calls hover. Nothing is told about it, as nothing happened.
 */
export function playHover() {
  const loud = level();
  if (isMuted() || !loud) return;
  if (!isAwake()) {
    // The only press so far can have been in the panel. A browser that waits
    // for the next one would play it with that, so then it's left out.
    const asked = performance.now();
    void rouse()?.then(() => {
      if (isAwake() && performance.now() - asked < LATE) playHover();
    });
    return;
  }
  if (sounds.hover) playSound(sounds.hover, { gain: loud });
  else playSound(sounds.tick!, { gain: loud * POINTING });
}

let instead = (name: string) => name;

/** Has the panel say what the app's own `play` plays, for what's changed there. */
export function setInstead(tell: typeof instead = (name) => name) {
  instead = tell;
}

const told = new Set<string>();
/** Says once that a name has no sound, as silence could be anything. */
function unknown(name: string) {
  if (!told.has(name))
    console.warn(`Tonette: there’s no sound called “${name}”.`);
  told.add(name);
}

/** Plays a sound by name, or one made from settings. */
export function play(
  sound: string | Partial<Sound>,
  { on, ...options }: PlayOptions = {},
  by?: Element | null,
) {
  if (coming) {
    // In the press itself, or a phone won't start.
    getReadyNow();
    const asked = performance.now();
    let stop: (() => void) | undefined = () => {};
    void coming.then(() => {
      if (stop && performance.now() - asked < LATE)
        stop = play(sound, { on, ...options }, by);
    });
    return () => {
      stop?.();
      stop = undefined;
    };
  }
  // The library has one for tabs besides the one for the rest.
  if (
    sound === "select" &&
    by?.matches("[role=tab]") &&
    isFile(sounds.select!) &&
    sounds.tab
  )
    sound = "tab";
  // Without what it's for, it's the app's own code that asks.
  if (by === undefined && typeof sound === "string") sound = instead(sound);
  const loud = level();
  if (isMuted() || !loud) return () => {};
  const settings = typeof sound === "string" ? sounds[sound] : sound;
  if (!settings) {
    if (process.env.NODE_ENV !== "production") unknown(sound as string);
    return () => {};
  }
  // One made from settings isn't in any set.
  if (typeof sound !== "string") getReal([settings]);
  if (on) animate(on, settings);
  if (typeof sound === "string")
    playListeners.forEach((listener) => listener(sound as string, by));
  return playSound(settings, { ...options, gain: (options.gain ?? 1) * loud });
}
