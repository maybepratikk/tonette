import { useSyncExternalStore } from "react";
import type { Sound } from "@/lib/engine";
import { originals, type SoundId } from "@/lib/sounds";
import { play as playSound } from "../../toolbar/sounds";

/** One sound of an example: one of the 44, with a few settings changed. */
export interface Voice {
  id: string;
  name: string;
  from: SoundId;
  start: Partial<Sound>;
}

export interface Example {
  id: string;
  title: string;
  about: string;
  voices: readonly Voice[];
}

export const examples = [
  {
    id: "cds",
    title: "CDs",
    about: "Flick through the crate, then take one out and play it.",
    voices: [
      {
        id: "flick",
        name: "Flick",
        from: "tick",
        start: { material: "plastic", pitch: 620, decay: 45 },
      },
      {
        id: "open",
        name: "Open",
        from: "drop",
        start: { material: "plastic", pitch: 340, clicks: 2 },
      },
      {
        id: "spin",
        name: "Spin",
        from: "refresh",
        start: { pitch: 140, attack: 300, decay: 1200 },
      },
    ],
  },
  {
    id: "balls",
    title: "Three balls",
    about: "Wood, glass and steel. Pick one up and let it go, or throw it.",
    voices: [
      {
        id: "wood",
        name: "Wood",
        from: "drop",
        start: { material: "wood", pitch: 230, decay: 150 },
      },
      {
        id: "glass",
        name: "Glass",
        from: "tap",
        start: { material: "glass", pitch: 1650, decay: 420 },
      },
      {
        id: "steel",
        name: "Steel",
        from: "tap",
        start: { material: "metal", pitch: 940, decay: 700 },
      },
    ],
  },
  {
    id: "bricks",
    title: "Bricks",
    about: "Pick up a brick, move it over the studs and press it down.",
    voices: [
      {
        id: "pick",
        name: "Pick up",
        from: "lift",
        start: { material: "plastic", pitch: 520, vary: 60 },
      },
      {
        id: "move",
        name: "Move",
        from: "tick",
        start: { tone: 0.2, volume: 0.7, vary: 80 },
      },
      {
        id: "snap",
        name: "Snap",
        from: "drop",
        start: { material: "plastic", pitch: 410, vary: 90 },
      },
    ],
  },
  {
    id: "keyboard",
    title: "Keyboard",
    about: "Type on your own and it types along, or press the keys here.",
    voices: [
      {
        id: "key",
        name: "Key",
        from: "type",
        start: { material: "plastic", pitch: 260, vary: 40 },
      },
      {
        id: "space",
        name: "Space",
        from: "type",
        start: {
          material: "plastic",
          pitch: 130,
          clickTone: 1200,
          volume: 0.7,
        },
      },
      {
        id: "enter",
        name: "Enter",
        from: "type",
        start: { material: "plastic", pitch: 185, clicks: 2, volume: 0.65 },
      },
    ],
  },
  {
    id: "cards",
    title: "Cards",
    about: "Run along the hand, turn one over, or press the deck to shuffle.",
    voices: [
      {
        id: "fan",
        name: "Fan",
        from: "tick",
        start: { volume: 0.7, tone: 0.3, clickTone: 2600 },
      },
      {
        id: "flip",
        name: "Flip",
        from: "swipe",
        start: { clickTone: 2700, clickLength: 55 },
      },
      {
        id: "deal",
        name: "Deal",
        from: "swipe",
        start: { swell: 0.35, clickTone: 1700, clickLength: 90 },
      },
      {
        id: "shuffle",
        name: "Shuffle",
        from: "type",
        start: { tone: 0.12, clickTone: 1900, volume: 0.35 },
      },
    ],
  },
  {
    id: "safe",
    title: "Safe",
    about:
      "Turn the dial the way the arrow points until it clunks. Three times, and it opens.",
    voices: [
      {
        id: "tick",
        name: "Tick",
        from: "tick",
        start: { material: "metal", pitch: 1900, decay: 26 },
      },
      {
        id: "clunk",
        name: "Clunk",
        from: "drop",
        start: { material: "metal", pitch: 210, decay: 240 },
      },
      {
        id: "open",
        name: "Open",
        from: "unlock",
        start: { material: "metal", pitch: 160, decay: 520 },
      },
    ],
  },
  {
    id: "cradle",
    title: "Newton’s cradle",
    about: "Pull a ball aside and let it go. Two or three work as well.",
    voices: [
      {
        id: "clack",
        name: "Clack",
        from: "tap",
        start: { material: "metal", pitch: 2100, decay: 130 },
      },
      {
        id: "pull",
        name: "Pull",
        from: "lift",
        start: { pitch: 420, volume: 0.25 },
      },
    ],
  },
  {
    id: "glasses",
    title: "Water glasses",
    about:
      "Drag the water up or down to tune a glass. Tap one, or run along them.",
    voices: [
      {
        id: "ring",
        name: "Ring",
        from: "rate",
        start: { material: "glass", pitch: 523, decay: 900 },
      },
      {
        id: "pour",
        name: "Pour",
        from: "digit",
        start: { pitch: 380, bend: -7, volume: 0.3 },
      },
    ],
  },
  {
    id: "marble",
    title: "Marble run",
    about: "Start the marble, then move the bars to change its tune.",
    voices: [
      {
        id: "bar",
        name: "Bar",
        from: "step",
        start: { material: "wood", pitch: 262, decay: 260 },
      },
      {
        id: "cup",
        name: "Bowl",
        from: "drop",
        start: { material: "wood", pitch: 150, clicks: 3, volume: 0.5 },
      },
    ],
  },
  {
    id: "camera",
    title: "Instant camera",
    about: "Take a photo, and watch it come out and develop.",
    voices: [
      {
        id: "shutter",
        name: "Shutter",
        from: "shutter",
        start: { material: "metal", pitch: 340, gap: 55 },
      },
      {
        id: "motor",
        name: "Motor",
        from: "refresh",
        start: { wave: "sawtooth", pitch: 92, hold: 400, decay: 600 },
      },
      {
        id: "photo",
        name: "Photo",
        from: "swipe",
        start: { swell: 0.4, clickTone: 1500, clickLength: 120 },
      },
    ],
  },
] as const satisfies readonly Example[];

export type ExampleId = (typeof examples)[number]["id"];
type VoiceOf<E extends ExampleId> = Extract<
  (typeof examples)[number],
  { id: E }
>["voices"][number]["id"];

export const exampleOf = (id: ExampleId): Example =>
  examples.find((example) => example.id === id)!;

type Edits = { [example: string]: { [voice: string]: Partial<Sound> } };

interface State {
  /** What's been changed, apart for each example. */
  edits: Edits;
  /** The example the panel is about. */
  example: ExampleId;
  /** The sound each example shows. */
  shown: { [example: string]: string };
}

const KEY = "tonette-playground";
const first: State = { edits: {}, example: examples[0].id, shown: {} };
let state = first;
let loaded = false;
const listeners = new Set<() => void>();

/** What was saved, as far as it still makes sense. */
function load() {
  loaded = true;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    const edits: Edits = {};
    for (const { id, voices } of examples as readonly Example[])
      for (const { id: voice } of voices) {
        const own = (saved as Edits)?.[id]?.[voice];
        if (own && typeof own === "object")
          edits[id] = {
            ...edits[id],
            [voice]: Object.fromEntries(
              Object.entries(own).filter(
                ([key, value]) =>
                  key in originals.tap &&
                  typeof value === typeof originals.tap[key as keyof Sound],
              ),
            ),
          };
      }
    state = { ...state, edits };
  } catch {}
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  if (next.edits)
    try {
      localStorage.setItem(KEY, JSON.stringify(next.edits));
    } catch {}
  listeners.forEach((listener) => listener());
}

export const read = () => {
  if (!loaded) load();
  return state;
};

export const usePlayground = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read,
    () => first,
  );

const voiceOf = (example: ExampleId, voice: string) => {
  const { voices } = exampleOf(example);
  return voices.find(({ id }) => id === voice) ?? voices[0];
};

/** The sound of an example the panel shows. */
export const shownIn = ({ shown }: State, example: ExampleId) =>
  voiceOf(example, shown[example] ?? "");

// The same settings give the same object, so what draws them can tell.
const made = new Map<Voice, { edits?: Partial<Sound>; sound: Sound }>();

/** What a sound is before anything is changed. */
export const startOf = (voice: Voice): Sound => ({
  ...originals[voice.from],
  ...voice.start,
});

export function soundOf(example: ExampleId, voice: Voice, from = read()) {
  const edits = from.edits[example]?.[voice.id];
  const before = made.get(voice);
  if (before && before.edits === edits) return before.sound;
  const sound = { ...startOf(voice), ...edits };
  made.set(voice, { edits, sound });
  return sound;
}

/** Everything that differs from the sound it comes from, for the code. */
export function differs(voice: Voice, sound: Sound): Partial<Sound> {
  const from = originals[voice.from];
  return Object.fromEntries(
    Object.entries(sound).filter(
      ([key, value]) => from[key as keyof Sound] !== value,
    ),
  );
}

export const turnTo = (example: ExampleId) => {
  if (read().example !== example) set({ example });
};

export function show(example: ExampleId, voice: string) {
  const now = read();
  if (now.example === example && now.shown[example] === voice) return;
  set({ example, shown: { ...now.shown, [example]: voice } });
}

type Heard = (example: ExampleId, voice: string) => void;
const heard = new Set<Heard>();

/** Calls back with every sound that plays, and which example's it is. */
export function onHeard(listener: Heard) {
  heard.add(listener);
  return () => {
    heard.delete(listener);
  };
}

const openers = new Set<() => void>();

/** Calls back when something on the page asks for the panel. */
export function onOpenPanel(listener: () => void) {
  openers.add(listener);
  return () => {
    openers.delete(listener);
  };
}

export const openPanel = () => openers.forEach((opener) => opener());

export interface How {
  /** Semitones higher. */
  up?: number;
  /** How hard, 0 to 1. */
  force?: number;
  /** Where it is, from left (-1) to right (1). */
  at?: number;
}

/** Plays one of an example's sounds, as it is in the panel now. */
export function sound<E extends ExampleId>(
  example: E,
  voice: VoiceOf<E>,
  { up = 0, force = 1, at = 0 }: How = {},
) {
  const now = soundOf(example, voiceOf(example, voice));
  heard.forEach((listener) => listener(example, voice));
  // Panned less than it moves, as nobody sits that close to it.
  const pan = Math.max(-1, Math.min(1, now.pan + at * 0.7));
  return playSound({ ...now, pan }, { transpose: up, gain: force });
}

let again: ReturnType<typeof setTimeout> | undefined;
let waiting = false;

/** Plays what the panel shows. A dragged slider gets the first and the last. */
export function hear() {
  if (again) {
    waiting = true;
    return;
  }
  const { example } = read();
  sound(example, shownIn(read(), example).id as VoiceOf<ExampleId>);
  again = setTimeout(() => {
    again = undefined;
    if (waiting) {
      waiting = false;
      hear();
    }
  }, 90);
}

/** Changes one setting of the sound in the panel, and plays it. */
export function edit(key: keyof Sound, value: Sound[keyof Sound] | undefined) {
  const now = read();
  const { example, edits } = now;
  const voice = shownIn(now, example);
  const rest = { ...edits[example]?.[voice.id] };
  delete rest[key];
  const same = value === undefined || value === startOf(voice)[key];
  const own = { ...edits[example] };
  if (same && !Object.keys(rest).length) delete own[voice.id];
  else own[voice.id] = same ? rest : { ...rest, [key]: value };
  set({ edits: { ...edits, [example]: own } });
  hear();
}

export const isEdited = ({ edits }: State, example: ExampleId) =>
  Object.keys(edits[example] ?? {}).length > 0;

/** Puts all of an example's sounds back. */
export function reset(example: ExampleId) {
  const edits = { ...read().edits };
  delete edits[example];
  set({ edits });
  hear();
}
