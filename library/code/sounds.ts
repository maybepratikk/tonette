import { isAwake, rouse, wake } from "@/lib/sound/engine";
import { loadFile, playPath } from "@/lib/sound/play-files";

// What the listener of the package plays through, with files in place of the
// package's own sounds. `build.mjs` puts it where `runtime/sounds.ts` is.

/** At the top of what people get: where the files are, and what's there. */
declare const folder: string;
declare const takes: Record<string, number>;

export type SoundId = string;
export interface PlayOptions {
  /** The other way: off, back, closed. */
  lower?: boolean;
}

/** The name for no sound at all. */
export const NONE = "none";

/** What the listener hears, as the names of the files: this way, and back. */
const HEARD: Record<string, [string, string?]> = {
  tap: ["click"],
  toggle: ["toggle-on", "toggle-off"],
  check: ["check", "uncheck"],
  open: ["open", "close"],
  expand: ["expand", "collapse"],
  dialog: ["dialog", "close"],
  type: ["key", "backspace"],
  tick: ["slide"],
};

/** What plays when an app doesn't have one of them. */
const INSTEAD: Record<string, string> = {
  "toggle-on": "click",
  "toggle-off": "toggle-on",
  check: "toggle-on",
  uncheck: "toggle-off",
  select: "click",
  tab: "select",
  open: "click",
  close: "open",
  expand: "open",
  collapse: "close",
  dialog: "open",
  backspace: "key",
};

const isThere = (name: string) => Object.hasOwn(takes, name);
function nearest(name: string | undefined): string | undefined {
  while (name && !isThere(name)) name = INSTEAD[name];
  return name;
}

export const up = (): PlayOptions => ({});
export const down = (): PlayOptions => ({ lower: true });
export const isKnown = (name: string) =>
  name === NONE || isThere(name) || Object.hasOwn(HEARD, name);

const MUTED = "tonette-muted";
const VOLUME = "tonette-volume";
// Until the page is left, where the browser won't keep it.
let mutedHere = false;
let volumeHere = 1;

export function isMuted(): boolean {
  try {
    if (localStorage.getItem(MUTED) !== null) return true;
  } catch {}
  return mutedHere;
}

export function setMuted(muted: boolean): void {
  try {
    if (muted) localStorage.setItem(MUTED, "");
    else localStorage.removeItem(MUTED);
    mutedHere = false;
  } catch {
    mutedHere = muted;
  }
}

export function getVolume(): number {
  try {
    const kept = Number(localStorage.getItem(VOLUME) ?? NaN);
    if (!Number.isNaN(kept)) return kept;
  } catch {}
  return volumeHere;
}

export function setVolume(volume: number): void {
  volumeHere = Math.min(Math.max(volume, 0), 1);
  try {
    localStorage.setItem(VOLUME, String(volumeHere));
  } catch {}
}

/** Gets ready to play, once the page has shown what's pressed. */
export function getReady() {
  if (!isMuted()) requestAnimationFrame(() => setTimeout(wake));
}

/** The same for a press that's done, as phones don't start audio before. */
export function getReadyNow() {
  if (!isMuted()) wake();
}

const pathOf = (name: string, take: number) =>
  `${folder}/${name}${take > 1 ? `-${take}` : ""}.mp3`;

const said = new Set<string>();
/** Says once what keeps a sound from being heard, as silence says nothing. */
function warn(what: string) {
  if (said.has(what)) return;
  said.add(what);
  console.warn(`Tonette: ${what}`);
}
const load = (path: string) =>
  loadFile(path).catch(() =>
    warn(
      `${path} can't be loaded. \`folder\` in tonette.js says where to look.`,
    ),
  );

/** Loads the first take of each, so that it plays at once. */
export function prepare(names: string[]) {
  for (const name of names) if (isThere(name)) load(pathOf(name, 1));
}

const played: Record<string, number> = {};

export function play(
  name: string,
  { lower = false }: PlayOptions = {},
  by?: Element | null,
): () => void {
  const [there, back] = HEARD[name] ?? [name];
  const isTab = name === "select" && by?.matches("[role=tab]");
  const found = nearest(isTab ? "tab" : lower && back ? back : there);
  // Halfway has to sound like half, and ears take more than half off for that.
  const loud = getVolume() ** 2;
  if (!found && name !== NONE && !Object.hasOwn(HEARD, name))
    warn(`there's no sound called “${name}” here.`);
  if (!found || !loud || isMuted()) return () => {};
  // It's never quite the same twice, as with real things.
  const time = (played[found] = (played[found] ?? 0) + 1);
  const next = (time % takes[found]) + 1;
  if (next > 1) load(pathOf(found, next));
  return playPath(pathOf(found, ((time - 1) % takes[found]) + 1), loud);
}

/** How late it can still be for what someone points at now, in ms. */
const LATE = 500;

/** The one sound for pointing at something, only just there. */
export function playHover() {
  if (isMuted() || !isThere("hover")) return;
  if (isAwake()) {
    play("hover");
    return;
  }
  const asked = performance.now();
  void rouse()?.then(() => {
    if (isAwake() && performance.now() - asked < LATE) play("hover");
  });
}
