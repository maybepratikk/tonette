import { controls, toPosition, toValue, type SliderControl } from "./controls";
import type { Sound } from "./engine";
import { drafts, soundIds, type SoundId } from "./sounds";

// Keeps the sounds a family. Giving them all a character doesn't copy its
// settings to each: it's a move, and every sound makes that move from its own
// starting point. So they change together and still differ.

export type Sounds = Record<SoundId, Sound>;

type Move =
  /** How far along the slider, see `shift`. */
  | number
  /** The option they all take. */
  | string
  /** Times what a sound has, or what it gets if it has none. */
  | { times: number; from0: number };

export type Moves = { [K in keyof Sound]?: Move };

const NEAR = 1e-9;

/** The room below the lowest sound and above the highest, from 0 to 1. */
export function room(own: Sounds, control: SliderControl) {
  if (control.follow !== "shift") return { below: 0, above: 0 };
  const at = soundIds.map((id) => toPosition(control, own[id][control.key]));
  return { below: Math.min(...at), above: 1 - Math.max(...at) };
}

/**
 * Everything slides the same distance until the first sound reaches the end.
 * From there the rest close in on it, each covering the same share of what's
 * left, so none pass each other or pile up before the very end.
 */
export function shift(at: number, move: number, { below, above }: Room) {
  if (move > above) return at + above + (1 - at - above) * (move - above);
  if (move < -below) return (at - below) * (1 + move + below);
  return at + move;
}

type Room = ReturnType<typeof room>;

/** The move that takes one position to another. */
function shiftBetween(from: number, to: number, { below, above }: Room) {
  const by = to - from;
  const up = 1 - from - above;
  const down = from - below;
  if (by > above && up > NEAR) return above + (by - above) / up;
  if (by < -below && down > NEAR) return -below - (1 - to / down);
  return by;
}

/** The move that gives one sound this value, or undefined for none at all. */
export function moveTo(
  own: Sounds,
  moves: Moves,
  id: SoundId,
  key: keyof Sound,
  value: Sound[keyof Sound],
): Move | undefined {
  const control = controls.get(key)!;
  const start = own[id][key];
  if (control.kind === "choice")
    return value === start ? undefined : (value as string);

  if (control.follow === "scale") {
    const last = moves[key];
    const move = typeof last === "object" ? last : { times: 1, from0: 0 };
    const next =
      start === 0
        ? { ...move, from0: value as number }
        : { ...move, times: (value as number) / (start as number) };
    return next.times === 1 && next.from0 === 0 ? undefined : next;
  }

  if (value === start) return undefined;
  return shiftBetween(
    toPosition(control, start as number),
    toPosition(control, value as number),
    room(own, control),
  );
}

/** Every sound after the moves. */
export function applyMoves(own: Sounds, moves: Moves): Sounds {
  const sounds = { ...own };
  for (const id of soundIds) sounds[id] = { ...own[id] };

  for (const [key, move] of Object.entries(moves) as [keyof Sound, Move][]) {
    const control = controls.get(key);
    if (!control || move === undefined || move === null) continue;
    if (control.kind === "choice") {
      for (const id of soundIds) Object.assign(sounds[id], { [key]: move });
      continue;
    }
    const space = room(own, control);
    for (const id of soundIds) {
      const start = own[id][control.key];
      if (typeof move === "object") {
        const value = start === 0 ? move.from0 : start * move.times;
        sounds[id][control.key] = toValue(control, toPosition(control, value));
      } else if (typeof move === "number") {
        const at = shift(toPosition(control, start), move, space);
        sounds[id][control.key] = toValue(control, at);
      }
    }
  }
  return sounds;
}

// What tells the sounds apart in a preset: each keeps its distance from Tap.
const APART = [
  "pitch",
  "clickTone",
  "clickLength",
  "cutoff",
  "volume",
] as const;

// They play many times a second, so they stay one note whatever the preset.
export const QUICK: SoundId[] = [
  "tick",
  "type",
  "step",
  "digit",
  "progress",
  "count",
];

// Their slide says which way something went, so they keep it unless the
// preset has one of its own.
const SLIDES: SoundId[] = [
  "open",
  "expand",
  "dialog",
  "like",
  "delete",
  "lift",
  "drop",
  "refresh",
  "send",
  "answer",
];

/** Whether a slide goes on for as long as the sound does. */
export const slidesOn = ({ bend, bendTime, decay }: Sound) =>
  bend !== 0 && bendTime >= decay;

// These differ from a neighbour mostly by their wave or body, which a preset
// takes away, so there they move this many semitones to stay apart. Measured
// with `distance` in check.ts over every preset and a spread of designs.
const SPREAD: Partial<Record<SoundId, number>> = {
  count: 6,
  expand: 6,
  lift: -4,
  dialog: -3,
};

// The same, for something struck and for moving air. Kept apart from the ones
// above, which older saved work was made with.
const STRUCK_SPREAD: typeof SPREAD = { send: -3 };
const AIR_SPREAD: typeof SPREAD = {
  open: -1,
  expand: -8,
  unlock: -5,
  send: 7,
  receive: 4,
  answer: -4,
};

/** A value the slider can hold, as near as it gets. */
function within(
  key:
    | "decay"
    | "bendTime"
    | "gap"
    | "clickLength"
    | "pitch"
    | "clickTone"
    | "cutoff"
    | "swell",
  value: number,
) {
  const control = controls.get(key) as SliderControl;
  return toValue(control, toPosition(control, value));
}

/** Slows down towards the longest decay, so long sounds don't all end there. */
function ease(decay: number, preset: number) {
  const { max } = controls.get("decay") as SliderControl;
  const from = Math.max(preset, max / 2);
  if (decay <= from || from >= max) return decay;
  return max - (max - from) * Math.exp((from - decay) / (max - from));
}

/**
 * Every sound in a preset's character. Tap becomes the preset itself. The
 * rest take its wave, metal, click, room and so on, but keep what makes them
 * theirs: how high, long and loud they are next to Tap, and their notes, so
 * success still rises and an error still falls.
 */
export function inCharacter(preset: Sound): Sounds {
  const moves: Moves = {};
  for (const key of APART)
    moves[key] = moveTo(drafts, {}, "tap", key, preset[key]);
  const apart = applyMoves(drafts, moves);

  const sounds = { ...drafts };
  for (const id of soundIds) {
    const original = drafts[id];
    const sound = { ...preset };
    for (const key of APART) sound[key] = apart[id][key];
    const more =
      preset.material !== "none"
        ? STRUCK_SPREAD
        : preset.swell > 0
          ? AIR_SPREAD
          : {};
    const spread = 2 ** (((SPREAD[id] ?? 0) + (more[id] ?? 0)) / 12);
    if (spread !== 1)
      for (const key of ["pitch", "clickTone", "cutoff"] as const)
        sound[key] = within(key, sound[key] * spread);
    // In proportion, so quick ones stay quick in a long preset.
    const longer = original.decay / drafts.tap.decay;
    sound.decay = within("decay", ease(preset.decay * longer, preset.decay));

    if (original.notes > 1 || QUICK.includes(id)) {
      sound.notes = original.notes;
      sound.interval = original.interval;
      sound.gap = original.gap;
    }
    if (slidesOn(preset))
      sound.bendTime = within(
        "bendTime",
        (preset.bendTime * sound.decay) / preset.decay,
      );
    if (SLIDES.includes(id) && preset.bend === 0) {
      if (preset.material === "none") {
        sound.bend = original.bend;
        sound.bendTime = original.bendTime;
      } else if (original.notes === 1) {
        // Nothing solid slides, so it's struck twice, the second time where
        // the slide would have gone.
        sound.notes = 2;
        sound.interval = -original.bend;
        sound.gap = within("gap", Math.max(original.bendTime, 60));
      }
    }
    // An old console says which way it went with the notes it runs through.
    if (preset.wave === "pulse" && SLIDES.includes(id) && original.notes === 1)
      sound.interval = -Math.sign(original.bend) * Math.abs(preset.interval);
    // With no tone the click is the whole sound, so it's as long as the tone
    // would have been: short for typing, long for a notification.
    // Its noise is then all there is to tell sounds apart by, so it goes as
    // high as their pitch would.
    if (preset.tone === 0) {
      sound.clickLength = within(
        "clickLength",
        Math.min(
          preset.clickLength * Math.sqrt(longer),
          // One breath for each note, not one long one over them all.
          preset.swell > 0 && original.notes > 1 ? original.gap * 3 : Infinity,
        ),
      );
      // Moving air has no note of its own, so it takes wider steps to hear.
      const higher = (sound.pitch / preset.pitch) ** (preset.swell > 0 ? 2 : 1);
      sound.clickTone = within("clickTone", preset.clickTone * higher);
      sound.cutoff = within("cutoff", preset.cutoff * higher);
      if (preset.swell > 0) {
        // What rises comes closer, and what falls goes away.
        const way =
          original.notes > 1
            ? original.interval
            : SLIDES.includes(id)
              ? -original.bend
              : 0;
        sound.swell = within(
          "swell",
          preset.swell * (way > 0 ? 1.8 : way < 0 ? 0.3 : 1),
        );
      }
    }
    sounds[id] = sound;
  }
  return sounds;
}
