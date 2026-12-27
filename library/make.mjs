// Makes every sound: `node library/make.mjs`, or some sets or moments with
// their names after it. Writes an MP3 of each to public/library, and what the
// page and the MCP link say about them to src/lib/library/library.json, with the list for
// the panel in library-list.json, and library-sounds.json for the package. The WAVs they're made from stay in library/out, to listen to. Needs ffmpeg for the MP3s.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { apps, characters, feels } from "./characters.mjs";
import { listFrom, writeSounds } from "./list.mjs";
import { describe } from "./measure.mjs";
import { groups, kinds, limits, moments, takesOf } from "./moments.mjs";
import { compose } from "./recorded/compose.mjs";
import { sets } from "./sets/index.mjs";
import { playShared } from "./shared-sounds.mjs";
import { finish, loudness, onSmall, RATE, Take } from "./studio.mjs";
import { fromWav, toWav } from "./wav.mjs";

const ROOT = "public/library";
const OUT = "library/out";

/** `click`, `click-2` and `click-3`. */
const named = (id, take) => (take > 1 ? `${id}-${take}` : id);

function make(set, moment, take = 1) {
  if (set.recorded) return compose(set, moment, take - 1);
  if (set.preset) {
    // What the engine played (`play.mjs`).
    const sides = fromWav(
      readFileSync(`library/played/${set.id}/${moment.id}.wav`),
    );
    const seconds = sides[0].length / RATE + 2 * (set.room.tail ?? 0) + 0.2;
    const played = new Take(`${set.id} ${moment.id}`, seconds);
    for (const [to, sent, side] of [
      [played.left, played.sentLeft, sides[0]],
      [played.right, played.sentRight, sides[1]],
    ])
      side.forEach((x, i) => {
        to[i] = x;
        sent[i] = x * 0.3;
      });
    return finish(played, set.room, limits[moment.plays]);
  }
  const played = new Take(`${set.id} ${moment.id}`);
  if (set.sounds[moment.id]) set.sounds[moment.id](played);
  else playShared(set, moment.id, played);
  return finish(played, set.room, limits[moment.plays]);
}

const BARS = 40;
/** How loud it is along the way, while it can be heard: a letter each, 0 to z. */
function bars([left, right], long) {
  const each = (long * RATE) / BARS;
  const peaks = Array.from({ length: BARS }, (_, bar) => {
    let most = 0;
    for (let i = Math.floor(bar * each); i < (bar + 1) * each; i++)
      most = Math.max(most, Math.abs(left[i] ?? 0), Math.abs(right[i] ?? 0));
    return most;
  });
  const most = Math.max(...peaks);
  return peaks
    .map((peak) => Math.round((peak / most) ** 0.75 * 35).toString(36))
    .join("");
}

/** Has the workers make these, each a set, a moment and which take of it. */
async function makeAll(jobs, count) {
  const done = await Promise.all(
    Array.from({ length: Math.min(count, jobs.length) }, (_, i) => {
      const mine = jobs.filter((_, j) => j % count === i);
      return new Promise((resolve, reject) =>
        new Worker(new URL(import.meta.url), {
          workerData: mine,
        })
          .once("message", resolve)
          .once("error", reject),
      );
    }),
  );
  return done.flat();
}

for (const { id } of sets)
  if (!characters[id]) throw new Error(`What's ${id} like? See characters.mjs`);

async function makeSets(only) {
  const asked = (all) => {
    const some = all.filter(({ id }) => only.includes(id));
    return some.length ? some : all;
  };
  const takes = (set, id) =>
    Array.from({ length: takesOf(set, id) }, (_, i) => i + 1);
  const jobs = asked(sets).flatMap((set) =>
    asked(moments).flatMap(({ id }) =>
      takes(set, id).map((take) => [set.id, id, take]),
    ),
  );
  for (const [set] of jobs)
    for (const folder of [ROOT, OUT])
      mkdirSync(`${folder}/${set}`, { recursive: true });
  const count = Math.max(2, Math.min(availableParallelism() - 3, 7));
  const now = await makeAll(jobs, count);
  const kept = only.length
    ? JSON.parse(readFileSync("library/out/heard.json", "utf8"))
    : [];
  const heard = sets.flatMap((set) =>
    moments.flatMap(({ id }) =>
      takes(set, id).map((take) => {
        const isIt = (one) =>
          one.set === set.id && one.id === id && (one.take ?? 1) === take;
        return now.find(isIt) ?? kept.find(isIt);
      }),
    ),
  );
  writeFileSync("library/out/heard.json", JSON.stringify(heard));
  const library = {
    kinds,
    feels,
    apps,
    groups: groups.map(({ id, name }) => ({ id, name })),
    moments: moments.map(({ id, name, group, use, words }) => ({
      id,
      name,
      group,
      use,
      words,
    })),
    sets: sets.map(({ id, name, about, suits, kind }) => ({
      id,
      name,
      about,
      suits,
      kind,
      ...characters[id],
      sounds: Object.fromEntries(
        heard
          .filter((one) => one.set === id && (one.take ?? 1) === 1)
          .map(({ id: moment, long, bars }) => {
            const takes = takesOf(
              sets.find((set) => set.id === id),
              moment,
            );
            return [
              moment,
              {
                ms: Math.round(long * 1000),
                bars,
                ...(takes > 1 && { takes }),
              },
            ];
          }),
      ),
    })),
  };
  writeFileSync("src/lib/library/library.json", JSON.stringify(library) + "\n");
  writeFileSync(
    "src/lib/library/library-list.json",
    JSON.stringify(listFrom(library)) + "\n",
  );
  writeSounds();
  console.log(`${jobs.length} sounds made`);
}

if (isMainThread) {
  await makeSets(process.argv.slice(2));
} else {
  const heard = workerData.map(([setId, id, take = 1]) => {
    const set = sets.find((set) => set.id === setId);
    const moment = moments.find((moment) => moment.id === id);
    const sound = make(set, moment, take);
    const wav = `${OUT}/${setId}/${named(id, take)}.wav`;
    writeFileSync(wav, toWav(sound, RATE, 24));
    const mp3 = `${ROOT}/${setId}/${named(id, take)}.mp3`;
    execFileSync("ffmpeg", [
      ...["-v", "error", "-y", "-i", wav],
      ...["-c:a", "libmp3lame", "-b:a", "128k"],
      ...["-id3v2_version", "0", "-map_metadata", "-1", mp3],
    ]);
    const about = describe(sound);
    return {
      set: setId,
      id,
      take,
      plays: moment.plays,
      bars: bars(sound, about.long),
      bytes: statSync(mp3).size,
      loud: loudness(...sound),
      small: loudness(...sound.map(onSmall)),
      ...about,
    };
  });
  parentPort.postMessage(heard);
}
