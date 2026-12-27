import { length, schedule, whenReady, type Sound } from "./engine";

const RATE = 44100;

/** Runs `action` with the same random numbers every time. */
function repeatably(action: () => void) {
  const random = Math.random;
  let seed = 1;
  // Park and Miller's generator.
  Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  try {
    action();
  } finally {
    Math.random = random;
  }
}

/** Renders a sound to samples with the same engine that plays it live. */
export async function render(sound: Sound) {
  await whenReady(sound);
  const frames = Math.ceil((length(sound) + 0.02) * RATE);
  const ctx = new OfflineAudioContext(2, frames, RATE);
  // Vary is for live playing: a drawing or a file should come out the same, and
  // so should what the checker hears. Noise is random too.
  repeatably(() => schedule(ctx, { ...sound, vary: 0 }));
  return ctx.startRendering();
}

/** The loudest point in each of `count` slices, 0 to 1. */
export function peaks(buffer: AudioBuffer, count: number) {
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const size = buffer.length / count;
  return Array.from({ length: count }, (_, i) => {
    let peak = 0;
    const end = Math.min(Math.floor((i + 1) * size), buffer.length);
    for (let j = Math.floor(i * size); j < end; j++)
      peak = Math.max(peak, Math.abs(left[j]), Math.abs(right[j]));
    return peak;
  });
}

/** A 16-bit stereo WAV file. */
export function toWav(buffer: AudioBuffer) {
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  const bytes = buffer.length * 4;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++)
      view.setUint8(at + i, value.charCodeAt(i));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + bytes, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 2, true); // channels
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, bytes, true);
  let at = 44;
  for (let i = 0; i < buffer.length; i++)
    for (const channel of channels) {
      view.setInt16(at, Math.max(-1, Math.min(1, channel[i])) * 32767, true);
      at += 2;
    }
  return new Blob([view], { type: "audio/wav" });
}
