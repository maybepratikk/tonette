import { isFile, isReal, type Sound } from "./engine";
import { asItComes } from "./file-sound";
import { ranges } from "./ranges";

type NumberKey = {
  [K in keyof Sound]-?: Sound[K] extends number ? K : never;
}[keyof Sound];
type ChoiceKey = "wave" | "material" | "filter";

interface Shared {
  /** Its name in the panel, under the group's. */
  label: string;
  /** Its name on its own, when the label needs the group's to make sense. */
  name?: string;
  /** What it does to the sound, in plain words (the Reference section). */
  about: string;
  /** Whether it changes anything right now. The panel leaves it out if not. */
  when?: (sound: Sound) => boolean;
}

export interface SliderControl extends Shared {
  kind: "slider";
  key: NumberKey;
  min: number;
  max: number;
  step: number;
  /** Even steps by ear rather than by number, for pitches and long times. */
  log?: boolean;
  /**
   * How sounds move together in it (src/lib/sound/match.ts), and how one that
   * differs from the set follows it (src/lib/sound/set.ts). Without one, each covers
   * the same share of the way to the slider's end.
   *
   * - shift: all slide the same distance, so pitches keep their intervals
   * - scale: each multiplies its own, so quiet stays quieter and falling stays falling
   * - alone: only those that came with the same value, because it's what tells
   *   a sound apart
   */
  follow?: "shift" | "scale" | "alone";
  unit: Unit;
}

/** What a slider needs to be drawn and dragged, whatever it sets. */
export type Slider = Pick<
  SliderControl,
  "label" | "name" | "min" | "max" | "step" | "log" | "unit"
>;

export interface ChoiceControl extends Shared {
  kind: "choice";
  key: ChoiceKey;
  options: { value: string; label: string }[];
}

export type Control = SliderControl | ChoiceControl;

/** How a value is shown, and how one typed in is read back. */
interface Unit {
  format: (value: number) => string;
  parse: (text: string) => number;
}

const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);
const unit = (format: Unit["format"], parse = parseFloat): Unit => ({
  format,
  parse,
});
const percent = unit(
  (v) => `${Math.round(v * 100)}%`,
  (text) => parseFloat(text) / 100,
);
const ms = unit((v) => `${Math.round(v)} ms`);
const hz = unit(
  (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)} kHz` : `${Math.round(v)} Hz`),
  (text) => parseFloat(text) * (/k/i.test(text) ? 1000 : 1),
);
const st = unit((v) => `${signed(v)} st`);
const oct = unit((v) => `${signed(Number(v.toFixed(1)))} oct`);
const plain = unit((v) => v.toFixed(1));
const side = unit(
  (v) =>
    v === 0
      ? "Centre"
      : `${Math.round(Math.abs(v) * 100)}% ${v < 0 ? "L" : "R"}`,
  (text) =>
    /^c/i.test(text)
      ? 0
      : (parseFloat(text) / 100) * (/l/i.test(text) ? -1 : 1),
);

const hasTone = (s: Sound) => s.tone > 0;
const hasWave = (s: Sound) => hasTone(s) && s.material === "none";

export interface Group {
  id: string;
  name: string;
  about: string;
  controls: Control[];
}

const every: Group[] = [
  {
    id: "tone",
    name: "Tone",
    about: "What the sound is made of.",
    controls: [
      {
        kind: "slider",
        key: "tone",
        label: "Level",
        name: "Tone level",
        about: "How loud the pitched part is. At zero only the click is left.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
      },
      {
        kind: "choice",
        key: "material",
        label: "Material",
        about:
          "Something struck, which rings at several pitches that fade one by one.",
        options: [
          { value: "none", label: "Off" },
          { value: "wood", label: "Wood" },
          { value: "glass", label: "Glass" },
          { value: "metal", label: "Metal" },
          { value: "steel", label: "Steel" },
          { value: "plastic", label: "Plastic" },
        ],
        when: hasTone,
      },
      {
        kind: "slider",
        key: "strike",
        label: "Strike",
        about:
          "Soft like a fingertip, or hard like a stick, which is brighter.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
        when: (s) => hasTone(s) && s.material !== "none",
      },
      {
        kind: "choice",
        key: "wave",
        label: "Wave",
        about:
          "Sine is round, triangle brighter, square hollow, saw buzzy. Pulse is an old game.",
        options: [
          { value: "sine", label: "Sine" },
          { value: "triangle", label: "Tri" },
          { value: "square", label: "Square" },
          { value: "sawtooth", label: "Saw" },
          { value: "pulse", label: "Pulse" },
        ],
        when: hasWave,
      },
      {
        kind: "slider",
        follow: "shift",
        key: "pitch",
        label: "Pitch",
        about: "How high or low it sits. Small controls suit higher sounds.",
        ...ranges.pitch,
        log: true,
        unit: hz,
        when: hasTone,
      },
      {
        kind: "slider",
        key: "depth",
        label: "Depth",
        about: "Weight from an octave below, so it feels heavier.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
        when: hasTone,
      },
      {
        kind: "slider",
        key: "width",
        label: "Width",
        about: "A second voice slightly out of tune, for a thicker sound.",
        min: 0,
        max: 60,
        step: 1,
        unit: unit((v) => `${v} ct`),
        when: hasWave,
      },
      {
        kind: "slider",
        key: "metal",
        label: "Metal",
        about:
          "Bends the wave with a second one: an edge at first, then clang.",
        min: 0,
        max: 10,
        step: 0.1,
        unit: plain,
        when: hasWave,
      },
      {
        kind: "slider",
        key: "ratio",
        label: "Metal ratio",
        about: "How far apart the two waves are. Whole numbers are musical.",
        min: 0.5,
        max: 8,
        step: 0.1,
        unit: unit(
          (v) => `× ${v.toFixed(1)}`,
          (text) => parseFloat(text.replace("×", "")),
        ),
        when: (s) => hasWave(s) && s.metal > 0,
      },
      {
        kind: "slider",
        key: "vary",
        label: "Vary",
        about:
          "A small random pitch change, so repeats don’t sound mechanical.",
        min: 0,
        max: 400,
        step: 5,
        unit: unit(
          (v) => `± ${v} ct`,
          (text) => parseFloat(text.replace("±", "")),
        ),
      },
    ],
  },
  {
    id: "click",
    name: "Click",
    about: "The noise at the start: the part that feels like contact.",
    controls: [
      {
        kind: "slider",
        key: "click",
        label: "Level",
        name: "Click level",
        about:
          "A burst of noise at the start: the part that feels like contact.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
      },
      {
        kind: "slider",
        follow: "shift",
        key: "clickTone",
        label: "Pitch",
        name: "Click pitch",
        about: "Low is a thud, high is a tick.",
        min: 200,
        max: 12000,
        step: 10,
        log: true,
        unit: hz,
        when: (s) => s.click > 0,
      },
      {
        kind: "slider",
        follow: "shift",
        key: "clickLength",
        label: "Length",
        name: "Click length",
        about: "Short is a tap, long is a breath of air.",
        ...ranges.clickLength,
        log: true,
        unit: ms,
        when: (s) => s.click > 0,
      },
      {
        kind: "slider",
        follow: "alone",
        key: "clicks",
        label: "Contacts",
        about: "Two or three, a few milliseconds apart, sound like a switch.",
        min: 1,
        max: 4,
        step: 1,
        unit: unit((v) => `${v}`),
        when: (s) => s.click > 0,
      },
      {
        kind: "slider",
        key: "swell",
        label: "Swell",
        about: "Rises and falls like something passing, with no sudden start.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
        when: (s) => s.click > 0,
      },
    ],
  },
  {
    id: "shape",
    name: "Shape",
    about: "How it moves from start to finish.",
    controls: [
      {
        kind: "slider",
        follow: "scale",
        key: "volume",
        label: "Volume",
        about: "Interface sounds should sit under everything else.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
      },
      {
        kind: "slider",
        key: "attack",
        label: "Attack",
        about: "How long the tone takes to arrive. Near zero is snappy.",
        min: 1,
        max: 300,
        step: 1,
        log: true,
        unit: ms,
        when: hasTone,
      },
      {
        kind: "slider",
        key: "hold",
        label: "Hold",
        about: "How long it stays at full level.",
        ...ranges.hold,
        unit: ms,
        when: hasTone,
      },
      {
        kind: "slider",
        follow: "shift",
        key: "decay",
        label: "Decay",
        about: "How long it takes to fade. Shorter feels smaller.",
        ...ranges.decay,
        log: true,
        unit: ms,
        when: hasTone,
      },
      {
        kind: "slider",
        follow: "scale",
        key: "bend",
        label: "Bend",
        about:
          "Starts above or below the pitch and slides in. From above feels like a press, from below like a pop.",
        min: -24,
        max: 24,
        step: 1,
        unit: st,
        when: hasTone,
      },
      {
        kind: "slider",
        key: "bendTime",
        label: "Bend time",
        about: "How long that slide takes.",
        min: 2,
        max: 400,
        step: 1,
        log: true,
        unit: ms,
        when: (s) => hasTone(s) && s.bend !== 0,
      },
    ],
  },
  {
    id: "notes",
    name: "Notes",
    about: "One for an action, a few for an outcome.",
    controls: [
      {
        kind: "slider",
        follow: "alone",
        key: "notes",
        label: "Notes",
        about: "One for an action, two or three for an outcome.",
        min: 1,
        max: 5,
        step: 1,
        unit: unit((v) => `${v}`),
      },
      {
        kind: "slider",
        follow: "alone",
        key: "interval",
        label: "Interval",
        about: "Rising reads as good news, falling as bad.",
        min: -12,
        max: 12,
        step: 1,
        unit: st,
        when: (s) => s.notes > 1,
      },
      {
        kind: "slider",
        follow: "scale",
        key: "gap",
        label: "Gap",
        about: "The time between notes.",
        ...ranges.gap,
        unit: ms,
        when: (s) => s.notes > 1,
      },
    ],
  },
  {
    id: "filter",
    name: "Filter",
    about: "Which part of it gets through.",
    controls: [
      {
        kind: "choice",
        key: "filter",
        label: "Type",
        name: "Filter type",
        about: "Low takes off the brightness, high the weight, band both.",
        options: [
          { value: "none", label: "Off" },
          { value: "lowpass", label: "Low" },
          { value: "highpass", label: "High" },
          { value: "bandpass", label: "Band" },
        ],
      },
      {
        kind: "slider",
        follow: "shift",
        key: "cutoff",
        label: "Cutoff",
        about: "Where it starts to cut.",
        min: 100,
        max: 12000,
        step: 10,
        log: true,
        unit: hz,
        when: (s) => s.filter !== "none",
      },
      {
        kind: "slider",
        key: "resonance",
        label: "Resonance",
        about: "How much it rings at the cutoff.",
        min: 0,
        max: 20,
        step: 0.5,
        unit: plain,
        when: (s) => s.filter !== "none",
      },
      {
        kind: "slider",
        follow: "scale",
        key: "sweep",
        label: "Sweep",
        about: "Opens up or closes down as the sound plays.",
        min: -4,
        max: 4,
        step: 0.1,
        unit: oct,
        when: (s) => s.filter !== "none",
      },
      {
        kind: "slider",
        key: "drive",
        label: "Drive",
        about: "Distortion: warmth at first, then grit.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
      },
    ],
  },
  {
    id: "space",
    name: "Space",
    about: "What’s around it.",
    controls: [
      {
        kind: "slider",
        key: "room",
        label: "Room",
        about: "Puts it in a space, further away the higher it goes.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
      },
      {
        kind: "slider",
        key: "roomSize",
        label: "Room size",
        about: "From a small box to a hall.",
        min: 0.1,
        max: 3,
        step: 0.1,
        unit: unit((v) => `${v.toFixed(1)} s`),
        when: (s) => s.room > 0,
      },
      {
        kind: "slider",
        key: "echo",
        label: "Echo",
        about: "Repeats it after itself.",
        min: 0,
        max: 1,
        step: 0.01,
        unit: percent,
      },
      {
        kind: "slider",
        key: "echoTime",
        label: "Echo time",
        about: "The wait between repeats.",
        ...ranges.echoTime,
        unit: ms,
        when: (s) => s.echo > 0,
      },
      {
        kind: "slider",
        key: "echoRepeats",
        label: "Repeats",
        name: "Echo repeats",
        about: "How long they go on before dying away.",
        min: 0,
        max: 0.85,
        step: 0.01,
        unit: percent,
        when: (s) => s.echo > 0,
      },
      {
        kind: "slider",
        follow: "scale",
        key: "pan",
        label: "Pan",
        about: "Left or right. Easiest to hear on headphones.",
        min: -1,
        max: 1,
        step: 0.05,
        unit: side,
      },
    ],
  },
];

/** What changes something real. The rest is how the others are made. */
const FOR_REAL: Partial<Record<keyof Sound, true>> = {
  strike: true,
  pitch: true,
  vary: true,
  volume: true,
  decay: true,
  gap: true,
  filter: true,
  cutoff: true,
  resonance: true,
  sweep: true,
  drive: true,
  echo: true,
  echoTime: true,
  echoRepeats: true,
  room: true,
  roomSize: true,
  pan: true,
};

/** What changes a file. There are no notes in it to move apart. */
const FOR_FILE = { ...FOR_REAL, gap: undefined };

const isFor = (sound: Sound, key: keyof Sound) =>
  isFile(sound) ? FOR_FILE[key] : !isReal(sound) || FOR_REAL[key];

/** What a file's sliders say. It has no pitch in Hz: only more or less of it. */
const ofFile: Partial<Record<keyof Sound, Partial<SliderControl>>> = {
  pitch: {
    unit: unit(
      (v) =>
        `${signed(Number((12 * Math.log2(v / asItComes.pitch)).toFixed(1)))} st`,
      (text) => asItComes.pitch * 2 ** (parseFloat(text) / 12),
    ),
  },
  decay: {
    label: "Length",
    // With how it comes nearer the middle than in a slider for any sound.
    min: 250,
    unit: unit(
      (v) => `${signed(Math.round((v / asItComes.decay - 1) * 100))}%`,
      (text) => asItComes.decay * (1 + parseFloat(text) / 100),
    ),
  },
  strike: {
    label: "Brightness",
    unit: unit(
      (v) => `${signed(Math.round((v / asItComes.strike - 1) * 100))}%`,
      (text) => asItComes.strike * (1 + parseFloat(text) / 100),
    ),
  },
};

/** A setting as it's shown for this sound. */
export const shownFor = <T extends Control>(control: T, sound: Sound): T =>
  isFile(sound) ? { ...control, ...ofFile[control.key] } : control;

/** Every setting of a sound, in the panel's groups and order. */
export const groups: Group[] = every.map((group) => ({
  ...group,
  controls: group.controls.map((control) => ({
    ...control,
    when: (sound) =>
      !!isFor(sound, control.key) &&
      // Nothing strikes a file, but it can sound as if something harder did.
      ((isFile(sound) && control.key === "strike") ||
        !control.when ||
        control.when(sound)),
  })),
}));

export const controls = new Map<keyof Sound, Control>(
  groups.flatMap(({ controls }) =>
    controls.map((control) => [control.key, control] as const),
  ),
);

/** The nearest value the slider can hold. */
export function snap({ min, max, step }: Slider, value: number) {
  const stepped = Math.round(value / step) * step;
  return Number(Math.min(Math.max(stepped, min), max).toFixed(3));
}

/** A slider's position (0 to 1) for a value, and the value for a position. */
export function toPosition({ min, max, log }: Slider, value: number) {
  // An app's own code can ask for 0, which has no place on these.
  return log
    ? Math.log(Math.max(value, min) / min) / Math.log(max / min)
    : (value - min) / (max - min);
}

export function toValue(control: Slider, position: number) {
  const { min, max, log } = control;
  const at = Math.min(Math.max(position, 0), 1);
  return snap(control, log ? min * (max / min) ** at : min + at * (max - min));
}
