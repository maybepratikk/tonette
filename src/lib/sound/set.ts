import {
  controls,
  toPosition,
  toValue,
  type Slider,
  type SliderControl,
} from "./controls";
import { isFile, type Sound } from "./engine";
import {
  levelOf,
  limits,
  mayBeSharp,
  outline,
  QUIET,
  SHARP_UNDER,
} from "./limits";
import { inCharacter, room, shift, slidesOn, type Sounds } from "./match";
import { soundIds, type SoundId } from "./sounds";
import { tune } from "./tune";

// The set is a preset, a design or the originals, moved by the sliders for all
// sounds. A single sound can differ from it, which is kept as a difference: when
// the set changes the sound changes with it and is still, say, a little lower.
// How the sounds are linked to each other is in family.ts.

/** Where the sliders for all sounds are. All 0 is the set as it came. */
export interface Mix {
  /** Semitones up or down. */
  pitch: number;
  /** The rest go from -1 to 1. */
  length: number;
  loudness: number;
  brightness: number;
  room: number;
}

export const flat: Mix = {
  pitch: 0,
  length: 0,
  loudness: 0,
  brightness: 0,
  room: 0,
};

const signed = (value: number, unit: string) =>
  `${value > 0 ? "+" : ""}${value}${unit}`;
const share = {
  min: -1,
  max: 1,
  step: 0.01,
  unit: {
    format: (value: number) => signed(Math.round(value * 100), "%"),
    parse: (text: string) => parseFloat(text) / 100,
  },
};

/** The sliders for all sounds, in the panel's order. */
export const mixControls: (Slider & { key: keyof Mix; about: string })[] = [
  {
    key: "pitch",
    label: "Pitch",
    about: "Moves them all by the same interval.",
    min: -12,
    max: 12,
    step: 1,
    unit: { format: (value) => signed(value, " st"), parse: parseFloat },
  },
  {
    key: "length",
    label: "Length",
    about: "Quick ones stay quick, whatever the rest do.",
    ...share,
  },
  {
    key: "loudness",
    label: "Loudness",
    about: "Up to what’s comfortable for how often each one plays.",
    ...share,
  },
  {
    key: "brightness",
    label: "Brightness",
    about: "Darker and rounder, or clearer with more edge.",
    ...share,
  },
  {
    key: "room",
    label: "Room",
    about: "Dry and close, or further away in a space.",
    ...share,
  },
];

const slider = (key: keyof Sound) => controls.get(key) as SliderControl;
const fit = (control: SliderControl, value: number) =>
  toValue(control, toPosition(control, value));

/** Moves a pitch of every sound by the same number of octaves. */
function transpose(
  sounds: Sounds,
  key: "pitch" | "clickTone" | "cutoff",
  octaves: number,
) {
  if (!octaves) return;
  const control = slider(key);
  const space = room(sounds, control);
  const by = octaves / Math.log2(control.max / control.min);
  for (const id of soundIds)
    sounds[id][key] = toValue(
      control,
      shift(toPosition(control, sounds[id][key]), by, space),
    );
}

/** The rest of what brightness does, up to `by` 1 or down to -1. */
function brighten(sound: Sound, by: number) {
  const { metal, depth, strike } = sound;
  if (isFile(sound)) {
    // All there is to turn, as the rest is how the others are made.
    const left = by > 0 ? 1 - strike : strike;
    sound.strike = fit(slider("strike"), strike + left * by);
    return;
  }
  // A harder strike is what makes something brighter, if it's struck.
  const struck = sound.material !== "none";
  if (struck)
    sound.strike = fit(
      slider("strike"),
      by > 0 ? strike + (1 - strike) * by * 0.8 : strike * (1 + by * 0.8),
    );
  if (by > 0) {
    if (!struck) sound.metal = fit(slider("metal"), metal + by * 1.2);
    sound.depth = fit(slider("depth"), depth * (1 - by * 0.7));
  } else if (by < 0) {
    sound.metal = fit(slider("metal"), metal * (1 + by * 0.8));
    sound.depth = fit(slider("depth"), depth + (1 - depth) * -by * 0.3);
    if (sound.filter === "none") {
      // Closes from where it can't be heard down to near the pitch.
      const { max } = slider("cutoff");
      const click = sound.click > 0 ? sound.clickTone * 0.6 : 0;
      const lowest = Math.min(Math.max(sound.pitch * 2, click), max);
      sound.filter = "lowpass";
      sound.cutoff = fit(slider("cutoff"), max * (lowest / max) ** -by);
    }
  }
}

const TIMES = ["decay", "hold", "clickLength"] as const;
// Attacks and the wait between notes are heard as rhythm, so they move less.
const RHYTHM = ["attack", "gap"] as const;

/** The wait between notes on the set's beat. All sounds keep the same one. */
const onSetBeat = (gap: number, { length }: Mix) =>
  fit(slider("gap"), gap * 3 ** (length / 2));

/** A sound made longer or shorter, in more or less of a room. */
function stretch(
  sound: Sound,
  length: number,
  space: number,
  slides: boolean,
): Sound {
  const next = { ...sound };
  if (length) {
    const times = 3 ** length;
    for (const key of TIMES) next[key] = fit(slider(key), sound[key] * times);
    if (slides) next.bendTime = fit(slider("bendTime"), sound.bendTime * times);
    for (const key of RHYTHM)
      next[key] = fit(slider(key), sound[key] * Math.sqrt(times));
  }
  if (space)
    next.room = fit(
      slider("room"),
      space > 0
        ? sound.room + (1 - sound.room) * space * 0.6
        : sound.room * (1 + space),
    );
  return next;
}

/** The highest value from -1 to 1 that's still fine. */
function highest(fine: (at: number) => boolean) {
  if (fine(1)) return 1;
  let low = -1;
  let high = 1;
  for (let i = 0; i < 7; i++) {
    const middle = (low + high) / 2;
    if (fine(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * As long and in as much room as asked, or as this one can comfortably be:
 * a little under the limit, as it's an estimate, or as long as it was before.
 */
function lengthen(
  id: SoundId,
  before: Sound | null,
  sound: Sound,
  mix: Mix,
  slides: boolean,
) {
  // How long a file is heard isn't in its settings, and it came in order.
  if (isFile(sound)) return stretch(sound, mix.length, mix.room, slides);
  const { long } = levelOf(id);
  // The room decides how long the quickest ones are heard, so they allow for
  // the most it does.
  const typical = levelOf(id) !== limits.constant;
  const heardFor = (sound: Sound) => outline(sound, typical).heardFor;
  const most = Math.max(before ? heardFor(before) : 0, long * 0.88 - 0.03);
  const at = (share: number) => {
    // Under 0 the sound is too long already, so it gives up some of its own.
    const less = Math.min(share, 0);
    const more = Math.max(share, 0);
    const next = stretch(
      sound,
      mix.length > 0 ? mix.length * more + less : mix.length + less,
      mix.room > 0 && !less
        ? mix.room * more
        : Math.max(Math.min(mix.room, 0) + less, -1),
      slides,
    );
    // Without one from before, tuning puts it on the beat.
    return before ? { ...next, gap: onSetBeat(sound.gap, mix) } : next;
  };
  return at(highest((share) => heardFor(at(share)) <= most));
}

// Up to this many decibels quieter.
const QUIETER = 16;
// A file is as loud as it should be already, so there's less to add.
const LOUDER = 6;

/** Louder or quieter, between what's comfortable and what can be heard. */
function settle(
  id: SoundId,
  before: Sound | null,
  sound: Sound,
  loudness: number,
) {
  if (isFile(sound)) {
    const by = loudness * (loudness > 0 ? LOUDER : QUIETER);
    const volume = fit(slider("volume"), sound.volume * 10 ** (by / 20));
    return { ...sound, volume: Math.max(volume, 0.01) };
  }
  const { loud } = levelOf(id);
  const now = outline(sound).loudness;
  const was = before ? outline(before).loudness : now;
  const often = levelOf(id) !== limits.rare;
  const sharp = often && mayBeSharp(sound);
  const comfortable = loud - 1.5 - (sharp ? SHARP_UNDER : 0);
  // As it was it's fine, unless it has just become sharp.
  const kept = !before || !sharp || mayBeSharp(before);
  const most = kept ? Math.max(was, comfortable) : comfortable;
  const least = Math.min(was, QUIET + 5);
  const from = Math.min(Math.max(now, least), most);
  const to =
    loudness > 0
      ? from + (most - from) * loudness
      : from - Math.min(Math.max(from - least, 0), QUIETER) * -loudness;
  if (to === now) return sound;
  const { volume } = sound;
  const next = fit(slider("volume"), volume * 10 ** ((to - now) / 20));
  return { ...sound, volume: Math.max(next, 0.01) };
}

/**
 * The set a preset or a design makes before it's tuned, with what would ring
 * for too long cut short.
 */
export function draftFrom(character: Sound): Sounds {
  const sounds = inCharacter(character);
  const slides = slidesOn(sounds.tap);
  for (const id of soundIds)
    sounds[id] = lengthen(id, null, sounds[id], flat, slides);
  return sounds;
}

/** The set a preset or a design makes. */
export const setFrom = (character: Sound): Sounds => tune(draftFrom(character));

/** Every sound of a set with the sliders for all sounds where they are. */
export function applyMix(base: Sounds, mix: Mix): Sounds {
  if (Object.values(mix).every((at) => at === 0)) return base;
  const sounds = { ...base };
  for (const id of soundIds) sounds[id] = { ...base[id] };

  transpose(sounds, "pitch", mix.pitch / 12);
  const colour = mix.pitch / 12 + mix.brightness * 1.2;
  transpose(sounds, "clickTone", colour);
  transpose(sounds, "cutoff", colour);
  for (const id of soundIds) {
    brighten(sounds[id], mix.brightness);
    const sound = lengthen(id, base[id], sounds[id], mix, slidesOn(base.tap));
    sounds[id] = settle(id, base[id], sound, mix.loudness);
  }
  return sounds;
}

/** How a sound differs from the set in one setting. */
export type Edit =
  /** A choice, or a number of notes: the same whatever the set has. */
  | string
  /** How far along the slider, or for amounts how much of what's left of it. */
  | number
  | { times: number }
  /** For what the set doesn't have. */
  | { plus: number };

export type Edits = { [K in keyof Sound]?: Edit };

/** The edits of each sound that has any. */
export type SoundEdits = { [K in SoundId]?: Edits };

type Value = Sound[keyof Sound];

/** The edit that takes a sound's value in the set to this one. */
export function editBetween(
  key: keyof Sound,
  from: Value,
  to: Value,
): Edit | undefined {
  if (from === to) return undefined;
  const control = controls.get(key)!;
  if (
    control.kind === "choice" ||
    control.follow === "alone" ||
    typeof from !== "number" ||
    typeof to !== "number"
  )
    return to;
  if (control.follow === "scale")
    return from === 0 ? { plus: to } : { times: to / from };
  const start = toPosition(control, from);
  const end = toPosition(control, to);
  // Off the slider's end, which no edit can reach.
  if (start === end) return undefined;
  if (control.follow === "shift") return end - start;
  return end > start ? (end - start) / (1 - start) : end / start - 1;
}

/** What the set would need for a sound with this edit to have this value. */
export function familyValue(
  key: keyof Sound,
  value: number,
  edit: Edit,
): number {
  const control = slider(key);
  if (typeof edit === "object")
    return fit(
      control,
      "times" in edit ? value / (edit.times || 1) : value - edit.plus,
    );
  const by = edit as number;
  const at = toPosition(control, value);
  if (control.follow === "shift") return toValue(control, at - by);
  if (by > 0) return toValue(control, by < 1 ? (at - by) / (1 - by) : 0);
  return toValue(control, by > -1 ? at / (1 + by) : 1);
}

function applyEdit(key: keyof Sound, from: Value, edit: Edit): Value {
  const control = controls.get(key)!;
  if (control.kind === "choice") return edit as string as Value;
  const start = from as number;
  if (typeof edit === "object")
    return fit(
      control,
      "times" in edit ? start * edit.times : start + edit.plus,
    );
  const by = edit as number;
  if (control.follow === "alone") return by;
  const at = toPosition(control, start);
  if (control.follow === "shift") return toValue(control, at + by);
  return toValue(control, by > 0 ? at + (1 - at) * by : at * (1 + by));
}

/** One sound with its edits. */
export function applyEditsTo(from: Sound, edits: Edits | undefined): Sound {
  const sound = { ...from };
  for (const [key, edit] of Object.entries(edits ?? {}) as [
    keyof Sound,
    Edit,
  ][])
    // Saved work can have a null in it, from a number that couldn't be saved.
    if (controls.has(key) && edit !== null)
      Object.assign(sound, { [key]: applyEdit(key, from[key], edit) });
  return sound;
}

/** The set with the edits made to single sounds. */
export function applyEdits(set: Sounds, edits: SoundEdits): Sounds {
  const sounds = { ...set };
  for (const id of soundIds)
    if (edits[id]) sounds[id] = applyEditsTo(set[id], edits[id]);
  return sounds;
}

/** One sound's edits with these values too. Undefined if none are left. */
export function withValues(
  set: Sound,
  edits: Edits | undefined,
  values: Partial<Sound>,
): Edits | undefined {
  const next = { ...edits };
  for (const key of Object.keys(values) as (keyof Sound)[]) {
    // What it's named after isn't on a slider.
    if (!controls.has(key)) continue;
    const edit = editBetween(key, set[key], values[key]!);
    if (edit === undefined) delete next[key];
    else next[key] = edit;
  }
  return Object.keys(next).length ? next : undefined;
}
