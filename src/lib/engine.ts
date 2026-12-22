// A small synthesizer for interface sounds. No dependencies, no audio files:
// everything is made with the Web Audio API when it plays.

export interface Sound {
  /** Overall loudness, 0 to 1. */
  volume: number;
  /** Shape of the tone's wave. */
  wave: "sine" | "triangle" | "square" | "sawtooth";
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
}

/** What a sound uses for anything it leaves out. */
export const defaults: Sound = {
  volume: 0.6,
  wave: "sine",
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

/** How long a sound lasts, tails included, in seconds. */
export function length(settings: Partial<Sound>): number {
  const s = { ...defaults, ...settings };
  const voice = s.tone > 0 ? s.attack + s.hold + s.decay : 0;
  const click = s.click > 0 ? s.clickLength : 0;
  const body = ((s.notes - 1) * s.gap + Math.max(voice, click, 1)) / 1000;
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

  for (let i = 0; i < s.notes; i++) {
    const start = at + sec(i * s.gap);
    const shift = semitones(transpose + drift + i * s.interval);
    const pitch = s.pitch * shift;
    const peak = start + sec(Math.max(s.attack, 0.5));
    const fall = peak + sec(s.hold);
    const end = fall + sec(Math.max(s.decay, 2));

    // Tone and click meet here, then go through the drive and the filter.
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

    if (s.tone > 0) {
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(s.tone * 0.5, peak);
      envelope.gain.setValueAtTime(s.tone * 0.5, fall);
      envelope.gain.exponentialRampToValueAtTime(SILENT, end);
      envelope.connect(mix);

      const voice = (type: OscillatorType, times: number) => {
        const osc = ctx.createOscillator();
        osc.type = type;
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

      const tones = [voice(s.wave, 1)];
      if (s.width > 0) tones.push(voice(s.wave, semitones(s.width / 100)));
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
      if (s.metal > 0) {
        const amount = ctx.createGain();
        amount.gain.setValueAtTime(s.metal * pitch, start);
        amount.gain.exponentialRampToValueAtTime(1, end);
        voice("sine", s.ratio).connect(amount);
        for (const osc of tones) amount.connect(osc.frequency);
      }
    }

    if (s.click > 0) {
      const stop = start + sec(Math.max(s.clickLength, 1));
      const source = ctx.createBufferSource();
      source.buffer = noise(ctx);
      const colour = ctx.createBiquadFilter();
      colour.type = "bandpass";
      colour.frequency.value = hz(s.clickTone * shift);
      colour.Q.value = 1;
      const level = ctx.createGain();
      // A lower band of noise holds less energy, so it's raised to match.
      const even = Math.min(Math.sqrt(8000 / s.clickTone), 5);
      level.gain.setValueAtTime(s.click * even, start);
      level.gain.exponentialRampToValueAtTime(SILENT, stop);
      source.connect(colour).connect(level).connect(mix);
      source.start(start, Math.random() * 0.5);
      source.stop(stop);
    }
  }
  return out;
}

let context: AudioContext | undefined;

/** Plays a sound now. Returns a function that stops it early. */
export function play(
  settings: Partial<Sound>,
  options?: PlayOptions,
): () => void {
  // Browsers hold audio until someone clicks, taps or presses a key.
  if (navigator.userActivation?.hasBeenActive === false) return () => {};
  context ??= new AudioContext({ latencyHint: "interactive" });
  const ctx = context;
  if (ctx.state !== "running") void ctx.resume();

  const out = schedule(ctx, settings, ctx.currentTime + 0.005, options);
  const done = setTimeout(
    () => out.disconnect(),
    length(settings) * 1000 + 500,
  );
  return () => {
    clearTimeout(done);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    setTimeout(() => out.disconnect(), 80);
  };
}
