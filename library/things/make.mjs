// Makes the sounds of real things: `node library/things/make.mjs`, or with
// names after it for only those. Writes an MP3 of each take to
// public/library/things, a WAV to library/out/things, to listen to, and what the
// page says about them to src/lib/library/things.json. Needs ffmpeg for the MP3s.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { writeSounds } from "../list.mjs";
import { loudness, RATE } from "../studio.mjs";
import { toWav } from "../wav.mjs";
import { compose, most } from "./compose.mjs";
import { sounds } from "./sounds.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const mp3s = `${root}public/library/things`;
const wavs = `${root}library/out/things`;
const list = `${root}src/lib/library/things.json`;

/** As the presets have it: `drawer-open`, `drawer-open-2` and so on. */
const nameOf = (id, i) => (i ? `${id}-${i + 1}` : id);

const BARS = 40;
function barsOf([left, right]) {
  const size = left.length / BARS;
  const peaks = Array.from({ length: BARS }, (_, k) => {
    let most = 0;
    for (let i = Math.floor(k * size); i < (k + 1) * size; i++)
      most = Math.max(most, Math.abs(left[i] ?? 0), Math.abs(right[i] ?? 0));
    return most;
  });
  const top = Math.max(...peaks);
  return peaks
    .map((peak) => Math.round((peak / top) ** 0.7 * 35).toString(36))
    .join("");
}

function made(id, i) {
  const { sound, lands } = compose(
    sounds.find((one) => one.id === id),
    i,
  );
  const wav = `${wavs}/${nameOf(id, i)}.wav`;
  writeFileSync(wav, toWav(sound, RATE, 24));
  const { status, stderr } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-nostdin", "-y", "-i", wav],
      ...["-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1"],
      ...["-id3v2_version", "0", `${mp3s}/${nameOf(id, i)}.mp3`],
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  if (status) throw new Error(`ffmpeg: ${stderr}`);
  return {
    ms: Math.round((sound[0].length / RATE) * 1000),
    bars: barsOf(sound),
    lands: Math.round(lands),
    loud: loudness(...sound),
    peak: 20 * Math.log10(Math.max(...sound.map(most))),
  };
}

if (isMainThread) {
  const only = process.argv.slice(2);
  for (const folder of [mp3s, wavs]) mkdirSync(folder, { recursive: true });
  const jobs = sounds
    .filter(({ id }) => !only.length || only.includes(id))
    .flatMap(({ id, takes = 3 }) =>
      Array.from({ length: takes }, (_, i) => ({ id, i })),
    );
  const count = jobs.length;
  const now = new Map();
  await Promise.all(
    Array.from(
      { length: Math.min(count, Math.max(2, availableParallelism() - 3)) },
      () =>
        new Promise((done, fail) => {
          const worker = new Worker(new URL(import.meta.url));
          const next = () => {
            const job = jobs.shift();
            if (job) worker.postMessage(job);
            else worker.terminate().then(done);
          };
          worker.on("message", ({ id, i, result }) => {
            now.set(`${id}-${i}`, result);
            next();
          });
          worker.on("error", fail);
          next();
        }),
    ),
  );
  const kept =
    only.length && existsSync(list)
      ? JSON.parse(readFileSync(list, "utf8")).sounds
      : [];
  const about = sounds.map(({ id, name, use, words, takes = 3 }) => ({
    id,
    name,
    use,
    words: words.split(" "),
    ms: (now.get(`${id}-0`) ?? kept.find((one) => one.id === id)).ms,
    bars: (now.get(`${id}-0`) ?? kept.find((one) => one.id === id)).bars,
    takes,
  }));
  writeFileSync(list, `${JSON.stringify({ sounds: about })}\n`);
  writeSounds();
  if (process.env.SAY)
    for (const { id, takes = 3 } of sounds) {
      const all = Array.from({ length: takes }, (_, i) =>
        now.get(`${id}-${i}`),
      );
      if (all[0])
        console.log(
          id.padEnd(14),
          all
            .map(
              ({ ms, lands, loud, peak }) =>
                `${ms}/${lands} ${loud.toFixed(0)} ${peak.toFixed(0)}`,
            )
            .join(" | "),
        );
    }
  console.log(`${count} sounds of things made`);
} else {
  parentPort.on("message", ({ id, i }) =>
    parentPort.postMessage({ id, i, result: made(id, i) }),
  );
}
