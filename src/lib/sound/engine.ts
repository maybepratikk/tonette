// A small synthesizer for interface sounds. No dependencies, no audio files:
// everything is made with the Web Audio API when it plays.

export interface Sound {
  /** Overall loudness, 0 to 1. */
  volume: number;
  /** Shape of the tone's wave. */
  wave: "sine" | "triangle" | "square" | "sawtooth" | "pulse";
  /** Something struck, which rings in its own way instead of as a wave. */
  material: "none" | "wood" | "glass" | "metal" | "steel" | "plastic";
  /** What strikes it, from a fingertip (0) to something hard (1). */
  strike: number;
  /** Loudness of the tone, 0 to 1. */
  tone: number;
  /** Pitch in Hz. */
  pitch: number;
  /** Semitones above (or below) the pitch that the tone starts from. */
  bend: number;
  /** Milliseconds the bend takes to settle on the pitch. */
  bendTime: number;
  /** Loudness of a low sine an octave under the tone, 0 to 1. */
  depth: number;
  /** Cents between the tone and a second copy of it. 0 is one voice. */
  width: number;
  /** How far a second wave bends the first (FM), 0 to 10. */
  metal: number;
  /** Pitch of that second wave, as a multiple of the first. */
  ratio: number;
  /** Loudness of the burst of noise at the start, 0 to 1. */
  click: number;
  /** Centre of the noise in Hz. */
  clickTone: number;
  /** Length of the noise in milliseconds. */
  clickLength: number;
  /** How many times it makes contact, each quieter and sooner than the last. */
  clicks: number;
  /** How far into the noise it peaks, 0 to 1. At 0 it starts at full level. */
  swell: number;
  /** Milliseconds to fade in. */
  attack: number;
  /** Milliseconds to stay at full level. */
  hold: number;
  /** Milliseconds to fade to silence. */
  decay: number;
  /** Which part of the sound to keep. */
  filter: "none" | "lowpass" | "highpass" | "bandpass";
  /** Where the filter sits, in Hz. */
  cutoff: number;
  /** How much the filter rings at that point, 0 to 20. */
  resonance: number;
  /** Octaves away from the cutoff that the filter starts. */
  sweep: number;
  /** How many notes play in a row. */
  notes: number;
  /** Semitones from each note to the next. */
  interval: number;
  /** Milliseconds from each note to the next. */
  gap: number;
  /** Distortion, 0 to 1. */
  drive: number;
  /** Loudness of the echo, 0 to 1. */
  echo: number;
  /** Milliseconds between echoes. */
  echoTime: number;
  /** How much of each echo carries into the next, 0 to 0.85. */
  echoRepeats: number;
  /** Loudness of the room around the sound, 0 to 1. */
  room: number;
  /** How long the room rings, in seconds. */
  roomSize: number;
  /** Left (-1) to right (1). */
  pan: number;
  /** Random change in pitch on every play, in cents. */
  vary: number;
  /**
   * What's really struck, like "key tap", as the set Keys has it, or where
   * its file is, like "/sounds/upright/click". The other settings then change
   * that from how it comes.
   */
  real?: string;
}

/** What a sound uses for anything it leaves out. */
export const defaults: Sound = {
  volume: 0.6,
  wave: "sine",
  material: "none",
  strike: 0.7,
  tone: 1,
  pitch: 440,
  bend: 0,
  bendTime: 30,
  depth: 0,
  width: 0,
  metal: 0,
  ratio: 2,
  click: 0,
  clickTone: 3000,
  clickLength: 10,
  clicks: 1,
  swell: 0,
  attack: 1,
  hold: 0,
  decay: 120,
  filter: "none",
  cutoff: 2000,
  resonance: 0,
  sweep: 0,
  notes: 1,
  interval: 5,
  gap: 90,
  drive: 0,
  echo: 0,
  echoTime: 140,
  echoRepeats: 0.35,
  room: 0,
  roomSize: 0.8,
  pan: 0,
  vary: 0,
};

export interface PlayOptions {
  /** Semitones to move the whole sound by, e.g. lower for "off". */
  transpose?: number;
  /** Multiplies the volume. */
  gain?: number;
}

const SILENT = 0.0001;
const semitones = (n: number) => 2 ** (n / 12);

// How struck things ring: the pitches they ring at, as multiples of the
// lowest, and how loud each is when struck with something hard. A third number
// is the pitch beside it, for what isn't perfectly round: the two beat.
// Ratios for a wooden bar, a wine glass, a solid sphere and a plate are the
// ones in Csound's manual. The metal is a C4 handbell, measured by Cha,
// Buschert and King.
const MATERIALS: Record<
  Exclude<Sound["material"], "none">,
  [times: number, level: number, beside?: number][]
> = {
  wood: [
    [1, 1],
    [2.572, 0.6],
    [4.644, 0.4],
    [6.984, 0.25],
    [9.723, 0.12],
  ],
  glass: [
    [1, 1],
    [2.32, 0.6],
    [4.25, 0.35],
    [6.63, 0.2],
    [9.38, 0.1],
  ],
  metal: [
    [1, 1, 1.0031],
    [2.03, 0.25],
    [3, 0.6, 3.0076],
    [4.74, 0.4],
    [5.09, 0.35],
    [6.05, 0.3, 6.0718],
  ],
  // Solid all through: many pitches close together and none in charge, so it
  // clacks where a bell sings.
  steel: [
    [1, 0.7, 1.0265],
    [1.4225, 0.8, 1.4479],
    [1.4662, 0.5, 1.4995],
    [1.7892, 1, 1.8769],
    [1.9646, 0.7, 1.9787],
    [2.1453, 0.9, 2.1562],
    [2.2534, 0.5, 2.3332],
    [2.4926, 0.8, 2.5662],
    [2.7141, 0.6, 2.771],
  ],
  plastic: [
    [1, 1],
    [1.47, 0.8],
    [2.09, 0.7],
    [2.56, 0.6],
  ],
};

/** One of the pitches something rings at. */
export interface Ring {
  /** Its pitch, as a multiple of the lowest. */
  times: number;
  /** The pitch beside it, for a pair that beats. */
  beside?: number;
  /** Its loudness. Together they carry as much as one sine at 1. */
  level: number;
  /** How long it rings, as a share of the lowest. */
  lasts: number;
}

/** What a material rings with, struck this hard at this pitch. */
export function ringing(
  { material, strike }: Pick<Sound, "material" | "strike">,
  pitch: number,
): Ring[] {
  if (material === "none") return [];
  // Something soft stays in contact for longer, which keeps the high ones
  // from ringing.
  const reach = 400 * 2 ** (strike * 5.5);
  const partials = MATERIALS[material].map(([times, level, beside]) => ({
    times,
    beside,
    level: level / (1 + ((pitch * times) / reach) ** 2),
    // Each fades in the same number of its own cycles, so high ones go first.
    lasts: 1 / times,
  }));
  const all = Math.hypot(...partials.map(({ level }) => level));
  return partials
    .map((partial) => ({ ...partial, level: partial.level / all }))
    .filter(({ level, times }) => level > 0.01 && pitch * times < 18000);
}

/** How much of a pair's level the first of the two has. */
export const PAIR = 0.65;

/** When each contact comes, in seconds: like something that bounces. */
export function contacts(clicks: number): number[] {
  return Array.from(
    { length: clicks },
    (_, i) => (0.01 * (1 - 0.7 ** i)) / 0.3,
  );
}

/**
 * How fast something passing by goes, from 0 to 1, this far through a noise
 * that swells.
 */
export function passing(swell: number, at: number): number {
  const peak = Math.max(swell * 0.9, 0.02);
  return Math.sin(
    (Math.PI / 2) * (at < peak ? at / peak : (1 - at) / (1 - peak)),
  );
}

/** Plays what's named after something real. */
export interface Real {
  /** How long it lasts, in seconds, or nothing if there's no such thing. */
  lasts: (sound: Sound) => number | undefined;
  play: (
    ctx: BaseAudioContext,
    sound: Sound,
    transpose: number,
  ) => AudioBuffer | undefined;
}

let real: Real | undefined;
/** Until it's here, those play from their settings like any other sound. */
export const learn = (how: Real) => {
  real = how;
};

/** A file, how fast to play it, and how loud beside its volume setting. */
export interface Clip {
  buffer: AudioBuffer;
  speed: number;
  loud: number;
}

/** Plays sounds that are files. */
export interface Files {
  /** How long it lasts, in seconds, or the longest it could while it loads. */
  lasts: (sound: Sound) => number;
  /** Gives nothing if there's no such file, or if it came too late. */
  play: (
    ctx: BaseAudioContext,
    sound: Sound,
    transpose: number,
  ) => Clip | undefined | Promise<Clip | undefined>;
  /** Until it can play at once. */
  ready: (sound: Partial<Sound>) => Promise<unknown>;
}

let files: Files | undefined;
/** Until it's here, those are silent: their settings aren't what they are. */
export const learnFiles = (how: Files) => {
  files = how;
};

/** Whether a sound is named after something real. */
export const isReal = ({ real }: Partial<Sound>) => !!real && real !== "none";

/** Whether it's a file, which is named after where it is. */
export const isFile = ({ real }: Partial<Sound>) => !!real?.includes("/");

/** Until a sound can play at once, which only a file has to wait for. */
export const whenReady = async (sound: Partial<Sound>) => {
  if (isFile(sound)) await files?.ready(sound);
};

/** The same without saying that it isn't real, which goes without saying. */
export function unnamed(sound: Sound): Sound {
  if (sound.real !== "none") return sound;
  const rest = { ...sound };
  delete rest.real;
  return rest;
}

/** How long a sound lasts, tails included, in seconds. */
export function length(settings: Partial<Sound>): number {
  const s = { ...defaults, ...settings };
  const voice = s.tone > 0 ? s.attack + s.hold + s.decay : 0;
  const click =
    s.click > 0 ? s.clickLength + contacts(s.clicks)[s.clicks - 1] * 1000 : 0;
  const body =
    (isFile(s) ? files?.lasts(s) : isReal(s) && real?.lasts(s)) ||
    ((s.notes - 1) * s.gap + Math.max(voice, click, 1)) / 1000;
  // An echo is done once it has fallen to a thousandth.
  const echoes =
    s.echo > 0
      ? 1 + Math.log(0.001) / Math.log(Math.max(s.echoRepeats, 0.01))
      : 0;
  const echo = (echoes * s.echoTime) / 1000;
  return Math.min(body + echo + (s.room > 0 ? s.roomSize : 0), 10);
}

function curve(shape: (x: number) => number) {
  const points = new Float32Array(2049);
  for (let i = 0; i < points.length; i++) points[i] = shape(i / 1024 - 1);
  return points;
}

// Leaves quiet sounds alone and rounds off loud ones, so no setting can clip.
const limit = curve((x) => {
  const level = Math.abs(x);
  if (level < 0.6) return x;
  return Math.sign(x) * (0.6 + 0.35 * Math.tanh((level - 0.6) / 0.35));
});

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext) {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}

// A quarter of the time up and the rest down, as old game consoles had it.
const pulses = new WeakMap<BaseAudioContext, PeriodicWave>();
function pulse(ctx: BaseAudioContext) {
  let wave = pulses.get(ctx);
  if (!wave) {
    const real = Float32Array.from({ length: 200 }, (_, i) =>
      i ? Math.sin((i * Math.PI) / 4) / i : 0,
    );
    wave = ctx.createPeriodicWave(real, new Float32Array(200));
    pulses.set(ctx, wave);
  }
  return wave;
}

const rooms = new WeakMap<
  BaseAudioContext,
  { size: number; buffer: AudioBuffer }
>();
function room(ctx: BaseAudioContext, size: number) {
  const made = rooms.get(ctx);
  if (made?.size === size) return made.buffer;
  const frames = Math.ceil(ctx.sampleRate * size);
  const buffer = ctx.createBuffer(2, frames, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < frames; i++) {
      // Noise that fades out and gets duller as it does, like a real room.
      const left = 1 - i / frames;
      smooth += (Math.random() * 2 - 1 - smooth) * (0.15 + 0.6 * left);
      data[i] = smooth * left ** 3;
    }
  }
  rooms.set(ctx, { size, buffer });
  return buffer;
}

/**
 * Builds a sound and starts it at `at` seconds. Returns the gain everything
 * passes through, already connected to the context's output.
 */
export function schedule(
  ctx: BaseAudioContext,
  settings: Partial<Sound>,
  at = 0,
  { transpose = 0, gain = 1 }: PlayOptions = {},
): GainNode {
  const s = { ...defaults, ...settings };
  const top = ctx.sampleRate / 2 - 100;
  const hz = (value: number) => Math.min(Math.max(value, 10), top);
  const sec = (ms: number) => ms / 1000;

  const bus = ctx.createStereoPanner();
  bus.pan.value = s.pan;
  const out = ctx.createGain();
  out.gain.value = s.volume * gain;
  const limiter = ctx.createWaveShaper();
  limiter.curve = limit;
  bus.connect(out).connect(limiter).connect(ctx.destination);

  if (s.echo > 0) {
    const send = ctx.createGain();
    send.gain.value = s.echo;
    const delay = ctx.createDelay(2);
    delay.delayTime.value = sec(s.echoTime);
    const repeats = ctx.createGain();
    repeats.gain.value = Math.min(s.echoRepeats, 0.85);
    bus.connect(send).connect(delay).connect(out);
    delay.connect(repeats).connect(delay);
  }
  if (s.room > 0) {
    const send = ctx.createGain();
    send.gain.value = s.room * 1.5;
    const reverb = ctx.createConvolver();
    reverb.buffer = room(ctx, s.roomSize);
    bus.connect(send).connect(reverb).connect(out);
  }

  const drift = ((Math.random() * 2 - 1) * s.vary) / 100;
  const driven = curve(
    (x) => Math.tanh(x * (1 + s.drive * 24)) * (1 - s.drive * 0.4),
  );

  /** The way in for one note: through the drive and the filter. */
  const through = (start: number, end: number) => {
    const mix = ctx.createGain();
    let last: AudioNode = mix;
    if (s.drive > 0) {
      const drive = ctx.createWaveShaper();
      drive.curve = driven;
      last = last.connect(drive);
    }
    if (s.filter !== "none") {
      const filter = ctx.createBiquadFilter();
      filter.type = s.filter;
      filter.Q.value =
        s.filter === "bandpass" ? 0.7 + s.resonance / 2 : s.resonance;
      filter.frequency.setValueAtTime(hz(s.cutoff * 2 ** s.sweep), start);
      filter.frequency.exponentialRampToValueAtTime(hz(s.cutoff), end);
      last = last.connect(filter);
    }
    last.connect(bus);
    return mix;
  };

  const put = ({ buffer, speed, loud }: Clip, at: number) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed * semitones(drift);
    const into = through(at, at + buffer.duration / speed);
    into.gain.value = loud;
    source.connect(into);
    source.start(at);
  };
  if (isFile(s)) {
    const clip = files?.play(ctx, s, transpose);
    if (clip instanceof Promise)
      void clip.then((clip) => clip && put(clip, ctx.currentTime));
    else if (clip) put(clip, at);
    return out;
  }
  const struck = isReal(s) ? real?.play(ctx, s, transpose) : undefined;
  if (struck) {
    put({ buffer: struck, speed: 1, loud: 1 }, at);
    return out;
  }

  for (let i = 0; i < s.notes; i++) {
    const start = at + sec(i * s.gap);
    const shift = semitones(transpose + drift + i * s.interval);
    const pitch = s.pitch * shift;
    const peak = start + sec(Math.max(s.attack, 0.5));
    const fall = peak + sec(s.hold);
    const end = fall + sec(Math.max(s.decay, 2));

    // Tone and click meet here.
    const mix = through(start, end);

    if (s.tone > 0) {
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(s.tone * 0.5, peak);
      envelope.gain.setValueAtTime(s.tone * 0.5, fall);
      if (s.wave === "pulse" && s.material === "none") {
        // Those had sixteen levels, and went down them in even steps.
        const steps = Math.min(15, Math.ceil((end - fall) * 240));
        for (let step = 1; step <= steps; step++)
          envelope.gain.setValueAtTime(
            s.tone * 0.5 * (1 - step / steps),
            fall + ((end - fall) * step) / steps,
          );
      } else envelope.gain.exponentialRampToValueAtTime(SILENT, end);
      envelope.connect(mix);

      const voice = (type: Sound["wave"], times: number) => {
        const osc = ctx.createOscillator();
        if (type === "pulse") osc.setPeriodicWave(pulse(ctx));
        else osc.type = type;
        osc.frequency.setValueAtTime(
          hz(pitch * times * semitones(s.bend)),
          start,
        );
        osc.frequency.exponentialRampToValueAtTime(
          hz(pitch * times),
          start + sec(Math.max(s.bendTime, 1)),
        );
        osc.start(start);
        osc.stop(end + 0.01);
        return osc;
      };

      for (const { times, beside, level, lasts } of ringing(s, pitch)) {
        const ring = ctx.createGain();
        const loud = s.tone * 0.5 * level;
        ring.gain.setValueAtTime(0, start);
        ring.gain.linearRampToValueAtTime(loud, peak);
        ring.gain.setValueAtTime(loud, fall);
        ring.gain.exponentialRampToValueAtTime(
          loud * SILENT * 2,
          fall + (end - fall) * lasts,
        );
        // Silent, not just quiet, for as long as the lowest still rings.
        ring.gain.setValueAtTime(0, fall + (end - fall) * lasts);
        ring.connect(mix);
        if (beside)
          [times, beside].forEach((at, second) => {
            const share = ctx.createGain();
            share.gain.value = second ? 1 - PAIR : PAIR;
            voice("sine", at).connect(share).connect(ring);
          });
        else voice("sine", times).connect(ring);
      }

      const tones = s.material === "none" ? [voice(s.wave, 1)] : [];
      if (s.width > 0 && tones.length)
        tones.push(voice(s.wave, semitones(s.width / 100)));
      for (const osc of tones) {
        const level = ctx.createGain();
        level.gain.value = 1 / tones.length;
        osc.connect(level).connect(envelope);
      }
      if (s.depth > 0) {
        const level = ctx.createGain();
        level.gain.value = s.depth;
        voice("sine", 0.5).connect(level).connect(envelope);
      }
      if (s.metal > 0 && tones.length) {
        const amount = ctx.createGain();
        amount.gain.setValueAtTime(s.metal * pitch, start);
        amount.gain.exponentialRampToValueAtTime(1, end);
        voice("sine", s.ratio).connect(amount);
        for (const osc of tones) amount.connect(osc.frequency);
      }
    }

    if (s.click > 0)
      contacts(s.clicks).forEach((later, n) => {
        const from = start + later;
        const stop = from + sec(Math.max(s.clickLength, 1));
        // What it lands on is duller than what touched first.
        const tone = s.clickTone * shift * (n % 2 ? 0.8 : 1);
        const source = ctx.createBufferSource();
        source.buffer = noise(ctx);
        const colour = ctx.createBiquadFilter();
        colour.type = "bandpass";
        colour.frequency.value = hz(tone);
        // What moves through air whistles a little, in a narrower band.
        colour.Q.value = s.swell > 0 ? 3 : 1;
        const level = ctx.createGain();
        // A lower band of noise holds less energy, so it's raised to match.
        const even = Math.min(Math.sqrt(8000 / s.clickTone), 5);
        // So does a narrower one.
        const loud =
          s.click * even * 0.6 ** n * (s.swell > 0 ? Math.sqrt(3) : 1);
        if (s.swell > 0) {
          // Air gets louder and higher the faster something moves through it.
          const speeds = Array.from({ length: 65 }, (_, i) =>
            passing(s.swell, i / 64),
          );
          level.gain.setValueCurveAtTime(
            speeds.map((speed) => loud * speed ** 2),
            from,
            stop - from,
          );
          colour.frequency.setValueCurveAtTime(
            speeds.map((speed) => hz(tone * (0.3 + 0.7 * speed))),
            from,
            stop - from,
          );
        } else {
          level.gain.setValueAtTime(loud, from);
          level.gain.exponentialRampToValueAtTime(SILENT, stop);
        }
        source.connect(colour).connect(level).connect(mix);
        source.start(from, Math.random() * 0.5);
        source.stop(stop);
      });
  }
  return out;
}

let context: AudioContext | undefined;
function contextNow() {
  if (!context) {
    context = new AudioContext({ latencyHint: "interactive" });
    lookAfter(context);
  }
  return context;
}

/**
 * Gets ready to play. The first time takes a while, so this is for when a
 * press begins, as the sound is for when it ends. A finger only counts once
 * it's lifted, and phones start audio for a few seconds after that.
 */
export function wake() {
  if (navigator.userActivation?.isActive === false) return;
  const ctx = contextNow();
  if (ctx.state !== "running") start(ctx);
}

/** What plays, started if it wasn't yet, for sounds that are files. */
export function audio(): AudioContext {
  const ctx = contextNow();
  if (ctx.state !== "running") start(ctx).catch(() => {});
  return ctx;
}

/** Until it plays, when that has been asked for. */
let starting: Promise<unknown> | undefined;
function start(ctx: AudioContext) {
  const now = ctx.resume();
  starting = now;
  const done = () => {
    if (starting === now) starting = undefined;
  };
  now.then(done, done);
  return now;
}

/** Longer than any clock takes for one step, in milliseconds. */
const STUCK = 250;

/**
 * Has it play again after a call, or another app or tab. An iPhone can say
 * that it's running then while its clock stands still, and it only starts for
 * a press.
 */
function lookAfter(ctx: AudioContext) {
  let at = -1;
  let since = 0;
  let pressed = 0;
  const look = ({ timeStamp }: Event) => {
    at = ctx.currentTime;
    since = performance.now();
    pressed = timeStamp;
  };
  const isStuck = (event: Event) => {
    if (ctx.state === "running" && ctx.currentTime === at)
      // A busy page can hear of two presses at once, or of one late.
      return (
        Math.min(performance.now() - since, event.timeStamp - pressed) > STUCK
      );
    look(event);
    return false;
  };
  const onPress = (event: Event) => {
    if (!event.isTrusted) return;
    if (isStuck(event)) {
      look(event);
      void ctx.suspend().catch(() => {});
      start(ctx);
    } else if (ctx.state !== "running") start(ctx);
  };
  const early = { capture: true, passive: true };
  // Only looks, so that a press soon after can tell.
  for (const type of ["pointerdown", "pageshow", "focus", "visibilitychange"])
    window.addEventListener(type, isStuck, early);
  for (const type of ["pointerup", "click", "keydown"])
    window.addEventListener(type, onPress, early);
}

/** Whether it plays at once, as someone has pressed something before. */
export const isAwake = (): boolean => context?.state === "running";

/**
 * Starts the audio outside a press, once there has been one anywhere on the
 * page. Tells when it runs, which a browser can put off until the next press.
 */
export function rouse(): Promise<void> | undefined {
  if (!navigator.userActivation?.hasBeenActive) return undefined;
  return contextNow().resume();
}

/** Later than this, in milliseconds, and it's no longer for its press. */
const LATE = 1000;
/** Closer together than this, in seconds, and it's one moment. */
const MOMENT = 0.02;
/** How many can sound at one moment as loud as they are. */
const FULL = 3;
let moment = -1;
let together = 0;

/**
 * How loud one more can be. The same sound many times at once adds up until
 * it's distorted, so after a few each is a lot quieter than the one before.
 */
function roomFor(now: number) {
  if (now - moment > MOMENT) {
    moment = now;
    together = 0;
  }
  return Math.min(1, 4 ** (FULL - ++together));
}

/** Plays a sound now. Returns a function that stops it early. */
export function play(
  settings: Partial<Sound>,
  options?: PlayOptions,
): () => void {
  // Browsers hold audio until someone clicks, taps or presses a key.
  if (navigator.userActivation?.hasBeenActive === false) return () => {};
  const ctx = contextNow();
  const waiting = ctx.state !== "running" ? start(ctx) : starting;

  const out = schedule(ctx, settings, ctx.currentTime + 0.005, {
    ...options,
    gain: (options?.gain ?? 1) * roomFor(performance.now() / 1000),
  });
  const end = (after: number) => setTimeout(() => out.disconnect(), after);
  const lasts = length(settings) * 1000 + 500;
  // It waits for the audio, but not to come along with a later press.
  let done = end(waiting ? LATE : lasts);
  let isOver = false;
  waiting?.then(
    () => {
      clearTimeout(done);
      if (!isOver) done = end(lasts);
    },
    () => {},
  );
  return () => {
    isOver = true;
    clearTimeout(done);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    setTimeout(() => out.disconnect(), 80);
  };
}
