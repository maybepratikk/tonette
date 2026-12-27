import { useSyncExternalStore } from "react";
import type { Sound } from "@/lib/sound/engine";
import { originals, type SoundId } from "@/lib/sound/sounds";
import { prepare } from "@/lib/sound/struck/real";
import { claim } from "../../../runtime/listen";
import { play as playSound } from "../../../runtime/sounds";

// Most of these are of something real.
prepare();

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

// They're all in the same small room.
const near = { room: 0.1, roomSize: 0.2 };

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
        start: {
          volume: 0.5,
          material: "plastic",
          strike: 0.9,
          tone: 0.6,
          pitch: 900,
          click: 1,
          clickTone: 3800,
          clicks: 2,
          decay: 55,
          vary: 60,
          ...near,
        },
      },
      {
        id: "open",
        name: "Open",
        from: "tick",
        start: {
          volume: 0.6,
          material: "plastic",
          tone: 0.6,
          pitch: 560,
          click: 1,
          clickTone: 2900,
          clickLength: 7,
          clicks: 3,
          decay: 80,
          ...near,
        },
      },
      {
        id: "spin",
        name: "Spin",
        from: "refresh",
        start: {
          volume: 0.6,
          wave: "triangle",
          tone: 0.3,
          pitch: 190,
          bend: -14,
          bendTime: 400,
          click: 0.4,
          clickTone: 2600,
          clickLength: 400,
          attack: 300,
          decay: 1300,
        },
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
        from: "tick",
        start: {
          volume: 0.7,
          material: "wood",
          pitch: 460,
          click: 0.6,
          clickTone: 1500,
          clickLength: 7,
          decay: 150,
          ...near,
        },
      },
      {
        id: "glass",
        name: "Glass",
        from: "tick",
        start: {
          volume: 0.5,
          material: "glass",
          strike: 1,
          pitch: 1750,
          click: 0.6,
          clickTone: 6500,
          clickLength: 2,
          decay: 340,
          ...near,
        },
      },
      {
        id: "steel",
        name: "Steel",
        from: "tick",
        start: {
          volume: 0.6,
          material: "steel",
          strike: 1,
          pitch: 1400,
          click: 0.8,
          clickTone: 5600,
          clickLength: 3,
          decay: 420,
          ...near,
        },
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
        from: "tick",
        start: {
          volume: 0.5,
          material: "plastic",
          strike: 0.9,
          tone: 0.6,
          pitch: 1250,
          click: 1,
          clickTone: 4200,
          decay: 32,
          vary: 40,
          ...near,
        },
      },
      {
        id: "move",
        name: "Move",
        from: "tick",
        start: {
          volume: 0.45,
          material: "plastic",
          tone: 0.5,
          pitch: 1350,
          click: 0.6,
          clickLength: 2,
          decay: 16,
          vary: 120,
          ...near,
        },
      },
      {
        id: "snap",
        name: "Snap",
        from: "tick",
        start: {
          volume: 0.75,
          material: "plastic",
          strike: 0.85,
          tone: 0.6,
          pitch: 820,
          click: 1,
          clickTone: 3400,
          clickLength: 6,
          clicks: 2,
          decay: 60,
          vary: 40,
          ...near,
        },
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
        from: "tick",
        start: {
          volume: 0.65,
          material: "plastic",
          tone: 0.4,
          pitch: 310,
          click: 1,
          clickTone: 3200,
          clickLength: 7,
          clicks: 2,
          decay: 60,
          vary: 40,
          ...near,
        },
      },
      {
        id: "space",
        name: "Space",
        from: "tick",
        start: {
          volume: 0.7,
          material: "plastic",
          tone: 0.55,
          pitch: 165,
          click: 1,
          clickTone: 1700,
          clickLength: 14,
          clicks: 2,
          decay: 90,
          vary: 40,
          ...near,
        },
      },
      {
        id: "enter",
        name: "Enter",
        from: "tick",
        start: {
          volume: 0.65,
          material: "plastic",
          tone: 0.5,
          pitch: 225,
          click: 1,
          clickTone: 2400,
          clickLength: 10,
          clicks: 3,
          decay: 75,
          vary: 40,
          ...near,
        },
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
        start: {
          volume: 0.55,
          material: "wood",
          tone: 0.25,
          pitch: 520,
          click: 0.9,
          clickTone: 3200,
          clickLength: 6,
          clicks: 2,
          decay: 20,
          vary: 80,
          ...near,
        },
      },
      {
        id: "flip",
        name: "Flip",
        from: "swipe",
        start: {
          volume: 0.4,
          tone: 0,
          click: 0.8,
          clickTone: 3200,
          clickLength: 75,
          swell: 0.7,
          ...near,
        },
      },
      {
        id: "deal",
        name: "Deal",
        from: "swipe",
        start: {
          volume: 0.4,
          tone: 0,
          click: 0.8,
          clickTone: 2200,
          clickLength: 95,
          swell: 0.3,
          ...near,
        },
      },
      {
        id: "shuffle",
        name: "Shuffle",
        from: "tick",
        start: {
          volume: 0.5,
          tone: 0,
          click: 0.9,
          clickTone: 2800,
          clickLength: 7,
          vary: 200,
          ...near,
        },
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
        start: {
          volume: 0.55,
          material: "steel",
          strike: 1,
          tone: 0.6,
          pitch: 3000,
          click: 0.6,
          clickTone: 7000,
          clickLength: 2,
          decay: 36,
          ...near,
        },
      },
      {
        id: "clunk",
        name: "Clunk",
        from: "tick",
        start: {
          volume: 0.8,
          material: "steel",
          strike: 0.85,
          pitch: 260,
          click: 1,
          clickTone: 1100,
          clickLength: 22,
          clicks: 2,
          decay: 300,
          room: 0.2,
          roomSize: 0.4,
        },
      },
      {
        id: "open",
        name: "Open",
        from: "tick",
        start: {
          volume: 0.55,
          material: "steel",
          strike: 0.85,
          pitch: 190,
          click: 1,
          clickTone: 1000,
          clickLength: 30,
          clicks: 2,
          decay: 460,
          notes: 3,
          interval: -2,
          gap: 140,
          room: 0.25,
          roomSize: 0.4,
        },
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
        from: "tick",
        start: {
          volume: 0.7,
          material: "steel",
          strike: 1,
          pitch: 2500,
          click: 0.9,
          clickTone: 6500,
          clickLength: 3,
          decay: 150,
          ...near,
        },
      },
      {
        id: "pull",
        name: "Pull",
        from: "tick",
        start: {
          volume: 0.2,
          material: "steel",
          strike: 0.5,
          pitch: 2500,
          click: 0.4,
          clickTone: 3000,
          decay: 70,
          ...near,
        },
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
        from: "tick",
        start: {
          volume: 0.38,
          material: "glass",
          strike: 0.85,
          pitch: 523,
          click: 0.4,
          clickLength: 3,
          decay: 1700,
          room: 0.12,
          roomSize: 0.4,
        },
      },
      {
        id: "pour",
        name: "Pour",
        from: "digit",
        start: {
          volume: 0.35,
          pitch: 620,
          bend: -6,
          bendTime: 60,
          depth: 0,
          click: 0.1,
          decay: 75,
          vary: 250,
        },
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
        from: "tick",
        start: {
          volume: 0.55,
          material: "wood",
          strike: 0.75,
          pitch: 262,
          click: 0.5,
          clickTone: 2600,
          clickLength: 6,
          decay: 420,
          ...near,
        },
      },
      {
        id: "cup",
        name: "Bowl",
        from: "tick",
        start: {
          volume: 0.55,
          material: "wood",
          pitch: 330,
          click: 0.8,
          clickTone: 1500,
          clickLength: 8,
          clicks: 4,
          decay: 120,
          ...near,
        },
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
        start: {
          volume: 0.6,
          material: "steel",
          strike: 1,
          tone: 0.4,
          pitch: 1500,
          clickTone: 3400,
          clickLength: 16,
          clicks: 3,
          decay: 45,
          gap: 75,
          ...near,
        },
      },
      {
        id: "motor",
        name: "Motor",
        from: "refresh",
        start: {
          wave: "sawtooth",
          tone: 0.3,
          pitch: 118,
          metal: 1.5,
          ratio: 7,
          click: 0.4,
          clickTone: 2600,
          clickLength: 400,
          hold: 400,
          decay: 500,
          sweep: 0,
        },
      },
      {
        id: "photo",
        name: "Photo",
        from: "swipe",
        start: {
          volume: 0.3,
          tone: 0,
          click: 0.8,
          clickTone: 1900,
          clickLength: 220,
          swell: 0.4,
          ...near,
        },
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

export function onChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const usePlayground = () =>
  useSyncExternalStore(onChange, read, () => first);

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
  // A softer touch is duller as well as quieter, and no two land the same.
  const hard = (0.6 + 0.4 * force) * (1 - Math.random() * 0.08);
  return playSound(
    {
      ...now,
      // It's heard where it is, less far out as nobody sits that close to it,
      // unless the panel has a place for it.
      pan: now.pan || Math.max(-1, Math.min(1, at)) * 0.7,
      strike: now.strike * hard,
      clickTone: now.clickTone * hard,
    },
    { transpose: up, gain: force },
  );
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
  // What it makes is what's heard, not the control as well.
  claim();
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
  claim();
  const edits = { ...read().edits };
  delete edits[example];
  set({ edits });
  hear();
}
