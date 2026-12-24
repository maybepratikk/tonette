// Sounds of things that touch, worked out the way they come about: something
// pushes for a moment, and what it pushes rings with that push. Nothing here
// knows about a key or a glass: those are recipes, in objects.ts. How it all
// follows from research is in docs/realistic-sounds.md.

/** What rings. */
export interface Body {
  /** The lowest pitch it rings at, in Hz. */
  pitch: number;
  /**
   * What it rings with: the pitch as a multiple of the lowest, the loudness,
   * and the pitch beside it for something round that isn't perfectly so.
   */
  modes: readonly (readonly [times: number, level: number, beside?: number])[];
  /** Many small ones close together, as thin and uneven parts have. */
  crowd?: { from: number; to: number; count: number; level: number };
  /**
   * How much of its ringing the material itself swallows in each cycle, as
   * tan(phi). It's what tells one material from another, more than pitch.
   */
  loss: number;
  /** What a hand, a table or a mount takes away, the same at every pitch. */
  held: number;
}

/** One thing touching another. */
export interface Hit {
  /** When, in milliseconds. */
  at: number;
  body: Body;
  /** How hard. It's the whole push, however long it takes. */
  force: number;
  /** How long they stay together, in milliseconds. Short is hard and bright. */
  contact: number;
  /** How much two hard things rattle against each other, 0 to 1. */
  rattle?: number;
  /** Semitones up or down, as a larger or smaller one of the same. */
  up?: number;
  /** How fast it dies away, as a multiple of how fast it would by itself. */
  damped?: number;
  /** One drawn over the other, instead of striking it. */
  slide?: Slide;
}

export interface Slide {
  /** How long it moves, in milliseconds. */
  lasts: number;
  /** How far in it's fastest, 0 to 1. Late seems to rise, and early to fall. */
  peak: number;
}

/** Something near that sends a little of it back. */
export type Echo = readonly [ms: number, level: number, side: number];

export interface Thing {
  hits: readonly Hit[];
  /** What's around it. */
  near?: readonly Echo[];
  /** Its level, so that things can be compared. */
  level: number;
}

export interface Playing {
  rate: number;
  /** From 0 to 1, for what's never the same twice. Always 0.5 is the middle. */
  random?: () => number;
  /** How hard this time, where 1 is as usual. Softer is duller too. */
  strength?: number;
  /** Semitones up or down, as a larger or smaller one of the same. */
  transpose?: number;
}

/** Once it's this far down, nobody hears it. */
const GONE = Math.log(3000);
const HIGHEST = 17000;

/** The push over time. Its sum is the force, so only its length colours it. */
function push(contact: number, rate: number) {
  const frames = Math.max(Math.round((contact / 1000) * rate), 2);
  return Float64Array.from(
    { length: frames },
    (_, i) => (1 - Math.cos((2 * Math.PI * (i + 0.5)) / frames)) / frames,
  );
}

/**
 * The push of a slide: a rough surface, felt at the speed it goes by. So the
 * faster it is, the higher and the louder.
 */
function rub({ lasts, peak }: Slide, rate: number, seed: number) {
  const next = own(seed);
  const frames = Math.round((lasts / 1000) * rate);
  // Points 1/30,000 of a second apart at full speed, whatever the sample rate.
  const step = 30000 / rate;
  const pushed = new Float64Array(frames);
  let at = 0;
  let from = 0;
  let to = next() * 2 - 1;
  for (let i = 0; i < frames; i++) {
    const t = i / frames;
    const speed = Math.sin(
      (Math.PI / 2) * (t < peak ? t / peak : (1 - t) / (1 - peak)),
    );
    at += speed * step;
    while (at >= 1) {
      at--;
      from = to;
      to = next() * 2 - 1;
    }
    pushed[i] = (from + (to - from) * at) * Math.sqrt(speed) * speed * 0.05;
  }
  return pushed;
}

/** Lets one mode ring with a push, and adds that to `into`. */
function ring(
  into: Float32Array,
  from: number,
  pushed: Float64Array,
  hz: number,
  damping: number,
  level: number,
  rate: number,
) {
  // What's quiet to begin with is gone sooner.
  const gone = GONE + Math.log(Math.abs(level) + 1e-9);
  if (hz > HIGHEST || gone <= 0) return;
  const turn = (2 * Math.PI * hz) / rate;
  const kept = Math.exp(-damping / rate);
  const a = 2 * kept * Math.cos(turn);
  const b = -kept * kept;
  const gain = level * Math.sin(turn);
  const end = Math.min(
    into.length,
    from + pushed.length + Math.ceil((Math.min(gone, GONE) / damping) * rate),
  );
  let last = 0;
  let before = 0;
  for (let i = from, n = 0; i < end; i++, n++) {
    const now = a * last + b * before + (n < pushed.length ? pushed[n] : 0);
    before = last;
    last = now;
    into[i] += now * gain;
  }
}

/** How fast something dies away at a pitch, per second. */
export const dampingOf = ({ loss, held }: Body, hz: number) =>
  Math.PI * hz * loss + held;

/** The same numbers for the same body, so its small parts stay its own. */
function own(seed: number) {
  let at = Math.round(seed * 1000) % 2147483647 || 1;
  return () => (at = (at * 48271) % 2147483647) / 2147483647;
}

/** All of a push, whichever side it comes from. */
const whole = () => 1;

/**
 * Every pitch a body has, with its loudness. Of two beside each other, where
 * it's struck decides how much of the push each gets.
 */
function modesOf({ pitch, modes, crowd }: Body) {
  const all = modes.flatMap(([times, level, beside], i) =>
    beside
      ? [
          { hz: pitch * times, level, order: i, share: Math.cos },
          { hz: pitch * beside, level, order: i, share: Math.sin },
        ]
      : [{ hz: pitch * times, level, order: i, share: whole }],
  );
  if (!crowd) return all;
  const next = own(pitch + crowd.from);
  const step = (crowd.to - crowd.from) / crowd.count;
  for (let i = 0; i < crowd.count; i++)
    all.push({
      // Evenly spread, as they are in a plate, but never on a grid.
      hz: crowd.from + step * (i + next()),
      level: crowd.level * (0.4 + 0.6 * next()) * (next() < 0.5 ? -1 : 1),
      order: 1 + (i % 6),
      share: whole,
    });
  return all;
}

/** How long it takes until all of it is gone, in seconds. */
export function lasting({ hits, near = [] }: Thing) {
  const latest = Math.max(0, ...near.map(([ms]) => ms));
  return (
    Math.max(
      ...hits.map(({ at, body, contact, slide, up = 0, damped = 1 }) => {
        const lowest = dampingOf(body, body.pitch * 2 ** (up / 12)) * damped;
        // A slide that starts later or a softer push takes a little longer.
        const pushed = (slide?.lasts ?? contact * 1.3) + at * 1.05;
        return (pushed + latest) / 1000 + GONE / lowest;
      }),
    ) + 0.002
  );
}

/**
 * How loud it is to ears, in decibels below full scale: the loudest 50 ms, with
 * what's high counted a bit more, about as in ITU-R BS.1770.
 */
export function loudnessOf(samples: Float32Array, rate: number) {
  const smooth = 1 - Math.exp((-2 * Math.PI * 1500) / rate);
  const size = Math.round(rate * 0.05);
  const powers = new Float32Array(samples.length);
  let low = 0;
  let sum = 0;
  let most = 0;
  for (let i = 0; i < samples.length; i++) {
    low += (samples[i] - low) * smooth;
    powers[i] = (samples[i] + (samples[i] - low) * 0.585) ** 2;
    sum += powers[i] - (powers[i - size] ?? 0);
    most = Math.max(most, sum);
  }
  return 10 * Math.log10(most / size + 1e-12);
}

/** Works out one time that it's played: what the left and right ear get. */
export function strike(
  thing: Thing,
  { rate, random = () => 0.5, strength = 1, transpose = 0 }: Playing,
): [Float32Array, Float32Array] {
  const shift = 2 ** (transpose / 12);
  const either = () => random() * 2 - 1;
  const frames = Math.ceil(lasting(thing) * rate);
  const dry = new Float32Array(frames);

  for (const hit of thing.hits) {
    const { at, body, force, contact, rattle = 0, up = 0, damped = 1 } = hit;
    const hard = strength * (1 + 0.12 * either());
    // What's hit harder lets go sooner.
    const pushed = hit.slide
      ? rub(hit.slide, rate, 1 + random() * 1e6)
      : push(contact * hard ** -0.2 * (1 + 0.05 * either()), rate);
    // Never on quite the same spot: that hardly changes the low ones.
    const spot = 0.16 * either();
    const angle = Math.PI / 4 + 0.35 * either();
    const start = Math.round(((at * (1 + 0.04 * either())) / 1000) * rate);
    const modes = modesOf(body).map(({ hz, level, order, share }) => ({
      hz: hz * shift * 2 ** (up / 12),
      level: level * force * hard * Math.cos(order * spot) * share(angle),
    }));
    const blow = (from: number, share: number, by: Float64Array) => {
      for (const { hz, level } of modes)
        ring(
          dry,
          from,
          by,
          hz,
          dampingOf(body, hz) * damped,
          level * share,
          rate,
        );
    };
    blow(start, 1, pushed);
    if (rattle > 0) {
      // It's shaken loose by its own lowest pitches, and lands again.
      const short = push(Math.min(contact, 0.12), rate);
      for (const { hz } of modes.slice(0, 4)) {
        const later = contact / 1000 + (1 + random()) / hz;
        if (later < 0.015)
          blow(
            start + Math.round(later * rate),
            rattle * 0.3 * Math.exp(-later * 250),
            short,
          );
      }
    }
  }

  // Something small can't move much air slowly, so its lowest part stays in it.
  const slow = 1 - Math.exp((-2 * Math.PI * 90) / rate);
  let under = 0;
  for (let i = 0; i < frames; i++) {
    under += (dry[i] - under) * slow;
    dry[i] -= under;
  }

  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  const add = (ms: number, level: number, side: number, dull: number) => {
    const late = Math.round((ms / 1000) * rate);
    const l = level * thing.level * Math.sqrt((1 - side) / 2) * Math.SQRT2;
    const r = level * thing.level * Math.sqrt((1 + side) / 2) * Math.SQRT2;
    let smooth = 0;
    for (let i = late; i < frames; i++) {
      smooth += (dry[i - late] - smooth) * dull;
      left[i] += smooth * l;
      right[i] += smooth * r;
    }
  };
  add(0, 1, 0, 1);
  // What comes back has lost some of its highs on the way.
  for (const [ms, level, side] of thing.near ?? []) add(ms, level, side, 0.45);
  return [left, right];
}
