import { audio } from "./engine";
import { isMuted } from "../../../runtime/sounds";

// Plays files, through the same audio as the rest of the site, so the mute
// button and the care for iPhones hold for them too.

const files = new Map<string, Promise<AudioBuffer>>();
/** The ones that can play in the press itself, without waiting for a promise. */
const loaded = new Map<string, AudioBuffer>();

/** Fetches a sound once, and unpacks it without starting the audio. */
export function loadFile(path: string): Promise<AudioBuffer> {
  let file = files.get(path);
  if (!file) {
    file = fetch(path)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status} for ${path}`);
        return response.arrayBuffer();
      })
      .then((bytes) =>
        new OfflineAudioContext(2, 1, 48000).decodeAudioData(bytes),
      );
    file.then(
      (buffer) => loaded.set(path, buffer),
      // Tried again on the next press.
      () => files.delete(path),
    );
    files.set(path, file);
  }
  return file;
}

/** Later than this, in milliseconds, and it's no longer for its press. */
const LATE = 700;
/** Someone who asks to hear a sound would rather wait for it. */
export const PATIENT = 4000;

/** Plays a file now. Returns a function that stops it early. */
export function playPath(path: string, loud = 1, late = LATE): () => void {
  if (isMuted() || navigator.userActivation?.hasBeenActive === false)
    return () => {};
  const pressed = performance.now();
  // In the press itself, or a phone won't start.
  const ctx = audio();
  const out = new GainNode(ctx, { gain: loud });
  out.connect(ctx.destination);
  let isOver = false;
  const start = (buffer: AudioBuffer) => {
    const source = new AudioBufferSourceNode(ctx, { buffer });
    source.connect(out);
    source.onended = () => out.disconnect();
    source.start();
  };
  const isRunning = ctx.state === "running";
  const now = loaded.get(path);
  if (now && isRunning) start(now);
  else
    Promise.all([loadFile(path), isRunning ? undefined : ctx.resume()])
      .then(([buffer]) => {
        if (!isOver && performance.now() - pressed <= late) start(buffer);
      })
      .catch(() => {});
  return () => {
    isOver = true;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    setTimeout(() => out.disconnect(), 80);
  };
}

let stopLast: (() => void) | undefined;
/** Stops what was playing alone, for `stop` to be the next that is. */
export function alone(stop?: () => void) {
  stopLast?.();
  stopLast = stop;
}

/** Plays a file, and stops the one before it. */
export function playAlone(path: string, late?: number) {
  alone();
  alone(playPath(path, 1, late));
}
