// Makes a recorded or finished sound ring shorter or longer, and softer or
// harder, as the panel's sliders ask. How high and how loud it is are up to the
// engine. Works on plain samples, so it can be checked without a browser.

export interface Shape {
  /** How long it rings beside how it comes. 1 is as it comes. */
  longer: number;
  /** From -1, struck with something soft, to 1, struck with something hard. */
  harder: number;
}

/** How often its loudness is measured, in seconds. */
const STEP = 0.005;
/** How far something has to fall to be gone, in decibels. */
const GONE = 40;
/** A new note is this much louder than what was left of the one before. */
const NEW = 6;
/** What's over can't be brought back without its noise. */
const MOST = 15;
/** Where soft and hard part, in Hz, and by how many decibels at most. */
const SPLIT = 2200;
const TILT = 12;

const db = (power: number) => 10 * Math.log10(power + 1e-12);

/** How loud it is along the way, in decibels, all sides together. */
function outlineOf(sides: Float32Array[], step: number) {
  const count = Math.ceil(sides[0].length / step);
  return Array.from({ length: count }, (_, i) => {
    const end = Math.min((i + 1) * step, sides[0].length);
    let sum = 0;
    for (const side of sides)
      for (let j = i * step; j < end; j++) sum += side[j] ** 2;
    return db(sum / (step * sides.length));
  });
}

/** For each step, when the note that's ringing there began. */
function notesOf(levels: number[]) {
  const peak = Math.max(...levels);
  let last = 0;
  return levels.map((level, i) => {
    const before = levels.slice(Math.max(i - 6, 0), i);
    const isNew =
      i > 0 &&
      level > peak - 25 &&
      level > Math.min(...before) + NEW &&
      level >= Math.max(...before);
    if (isNew) last = i;
    return last;
  });
}

/** How much louder or quieter each step gets for it to ring that much longer. */
export function fadeFor(levels: number[], longer: number): number[] {
  const peak = Math.max(...levels);
  const top = levels.indexOf(peak);
  const gone = levels.findLastIndex((level) => level > peak - GONE);
  const fall = GONE / Math.max(gone - top, 10);
  return notesOf(levels).map((since, i) => {
    const more = fall * (i - since) * (1 - 1 / longer);
    return Math.min(more, MOST);
  });
}

/** Has what's above the split louder or quieter, as what it's struck with is. */
function tilt(side: Float32Array, rate: number, by: number) {
  // A high shelf, from the usual cookbook of filters.
  const a = 10 ** (by / 40);
  const w = (2 * Math.PI * SPLIT) / rate;
  const cos = Math.cos(w);
  const alpha = (Math.sin(w) / 2) * Math.SQRT2;
  const root = 2 * Math.sqrt(a) * alpha;
  const a0 = a + 1 - (a - 1) * cos + root;
  const b0 = (a * (a + 1 + (a - 1) * cos + root)) / a0;
  const b1 = (-2 * a * (a - 1 + (a + 1) * cos)) / a0;
  const b2 = (a * (a + 1 + (a - 1) * cos - root)) / a0;
  const a1 = (2 * (a - 1 - (a + 1) * cos)) / a0;
  const a2 = (a + 1 - (a - 1) * cos - root) / a0;
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < side.length; i++) {
    const x = side[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    side[i] = y;
  }
}

const powerOf = (sides: Float32Array[]) =>
  sides.reduce((sum, side) => sum + side.reduce((all, x) => all + x * x, 0), 0);

/** The same samples in another shape. */
export function shape(
  sides: Float32Array[],
  rate: number,
  { longer, harder }: Shape,
): Float32Array[] {
  const made = sides.map((side) => side.slice());
  if (longer !== 1) {
    const step = Math.round(rate * STEP);
    const fade = fadeFor(outlineOf(sides, step), Math.max(longer, 0.01));
    const last = made[0].length;
    // What's brought up at the end mustn't stop short.
    const close = longer > 1 ? Math.round(last * 0.15) : 0;
    const gains = fade.map((by) => 10 ** (by / 20));
    for (const side of made)
      for (let i = 0; i < last; i++) {
        const at = i / step;
        const k = Math.floor(at);
        const from = gains[k];
        const gain = from + ((gains[k + 1] ?? from) - from) * (at - k);
        side[i] *= gain * (close ? Math.min((last - i) / close, 1) : 1);
      }
  }
  if (harder) {
    const before = powerOf(made);
    for (const side of made) tilt(side, rate, harder * TILT);
    // Harder is brighter, not louder: that's what volume is for.
    const even = Math.sqrt(before / (powerOf(made) || 1));
    for (const side of made)
      for (let i = 0; i < side.length; i++) side[i] *= even;
  }
  return made;
}

const kept = new Map<string, AudioBuffer>();
/** Moving a slider makes many that nobody plays again. */
const KEEP = 60;

/** A file in another shape, worked out once. As it comes, it's itself. */
export function shaped(
  buffer: AudioBuffer,
  file: string,
  how: Shape,
): AudioBuffer {
  if (how.longer === 1 && !how.harder) return buffer;
  const key = `${file} ${how.longer} ${how.harder}`;
  let made = kept.get(key);
  if (!made) {
    const { numberOfChannels, length, sampleRate } = buffer;
    made = new AudioBuffer({ numberOfChannels, length, sampleRate });
    const sides = Array.from({ length: numberOfChannels }, (_, side) =>
      buffer.getChannelData(side),
    );
    shape(sides, sampleRate, how).forEach((side, i) =>
      made!.getChannelData(i).set(side),
    );
    kept.set(key, made);
    for (const old of kept.keys()) {
      if (kept.size <= KEEP) break;
      kept.delete(old);
    }
  }
  return made;
}
