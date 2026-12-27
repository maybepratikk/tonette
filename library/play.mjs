// Has the package's engine play the presets, and keeps that in `library/played/`
// for make.mjs to put in a room: `node library/play.mjs`, after a change to the
// engine, its presets or `plays`. With names after it, it only plays those
// moments. The engine needs a browser, so this starts Chrome out of sight: set
// CHROME if it's somewhere else.
import { spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { build } from "esbuild";
import { moments } from "./moments.mjs";
import { plays, presets } from "./presets.mjs";
import { RATE } from "./studio.mjs";
import { toWav } from "./wav.mjs";

const CHROME =
  process.env.CHROME ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Runs in the page: one moment of a preset, as text of its two sides. */
const page = `
import { length, schedule } from "@/lib/sound/engine";
import { down, up } from "@/lib/sound/sounds";
import { prepare } from "@/lib/sound/struck/real";
import { setNamed } from "@/lib/sound/struck/sets";

prepare();
const asText = (samples) => {
  const bytes = new Uint8Array(samples.buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768)
    text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};
globalThis.renderPreset = async (preset, parts, rate) => {
  const sounds = setNamed(preset);
  const all = parts.map(({ id, at = 0, ...how }) => ({
    // Each comes out the same every time.
    sound: { ...sounds[id], vary: 0 },
    at: at / 1000,
    how: {
      ...(how.down ? down(id) : how.up ? up(id, how.up) : {}),
      ...(how.gain && { gain: how.gain }),
    },
  }));
  const long = Math.max(...all.map(({ sound, at }) => at + length(sound)));
  const ctx = new OfflineAudioContext(2, Math.ceil((long + 0.3) * rate), rate);
  let seed = 1;
  Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const { sound, at, how } of all) schedule(ctx, sound, at, how);
  const made = await ctx.startRendering();
  return [0, 1].map((side) => asText(made.getChannelData(side)));
};
`;

async function open() {
  const folder = mkdtempSync(join(tmpdir(), "tonette-library-"));
  const chrome = spawn(
    CHROME,
    [
      ...["--headless", "--mute-audio", "--no-first-run"],
      ...["--remote-debugging-port=0", `--user-data-dir=${folder}`],
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const gone = new Promise((_, reject) => {
    chrome.once("error", reject);
    chrome.once("exit", () => reject(new Error("Chrome closed.")));
  });
  gone.catch(() => {});
  const close = async () => {
    const over = new Promise((done) => chrome.once("exit", done));
    if (chrome.exitCode === null && chrome.kill()) await over;
    // Its helpers may still be writing there for a moment.
    for (let i = 0; ; i++)
      try {
        rmSync(folder, { recursive: true, force: true });
        break;
      } catch (error) {
        if (i > 30) throw error;
        await wait(200);
      }
  };
  const connect = async () => {
    let port;
    for (let i = 0; !port; i++) {
      try {
        [port] = readFileSync(join(folder, "DevToolsActivePort"), "utf8").split(
          "\n",
        );
      } catch {
        if (i > 100) throw new Error("Chrome doesn't answer.");
        await wait(100);
      }
    }
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const { webSocketDebuggerUrl } = tabs.find(({ type }) => type === "page");
    const socket = new WebSocket(webSocketDebuggerUrl);
    await new Promise((done, failed) => {
      socket.onopen = done;
      socket.onerror = () => failed(new Error("Chrome doesn't answer."));
    });
    return socket;
  };
  try {
    const socket = await Promise.race([connect(), gone]);
    const asked = new Map();
    socket.onmessage = ({ data }) => {
      const { id, result, error } = JSON.parse(data);
      const answer = asked.get(id);
      asked.delete(id);
      const wrong = error?.message ?? result?.exceptionDetails?.text;
      if (wrong)
        answer?.failed(
          new Error(result?.exceptionDetails?.exception?.description ?? wrong),
        );
      else answer?.done(result?.result?.value);
    };
    let count = 0;
    const run = (expression) =>
      Promise.race([
        new Promise((done, failed) => {
          asked.set(++count, { done, failed });
          socket.send(
            JSON.stringify({
              id: count,
              method: "Runtime.evaluate",
              params: { expression, awaitPromise: true, returnByValue: true },
            }),
          );
        }),
        gone,
      ]);
    return { run, close };
  } catch (error) {
    await close();
    throw error;
  }
}

const only = process.argv.slice(2);
const missing = moments.filter(({ id }) => !plays[id]);
if (missing.length)
  throw new Error(`Nothing plays ${missing.map(({ id }) => id)}.`);
const { outputFiles } = await build({
  stdin: { contents: page, resolveDir: resolve("."), loader: "ts" },
  bundle: true,
  write: false,
  format: "iife",
  alias: { "@": resolve("src") },
});
const { run, close } = await open();
try {
  await run(`${outputFiles[0].text};0`);
  for (const { id, preset } of presets) {
    mkdirSync(`library/played/${id}`, { recursive: true });
    for (const [moment, parts] of Object.entries(plays)) {
      if (only.length && !only.includes(moment)) continue;
      const sides = await run(
        `renderPreset(${JSON.stringify(preset)}, ${JSON.stringify(parts)}, ${RATE})`,
      );
      const both = sides.map((side) => {
        const { buffer, byteOffset, length } = Buffer.from(side, "base64");
        return new Float32Array(buffer.slice(byteOffset, byteOffset + length));
      });
      const most = both.reduce(
        (most, side) => side.reduce((a, x) => Math.max(a, Math.abs(x)), most),
        0,
      );
      let end = both[0].length;
      const isFaint = (side) => Math.abs(side[end - 1]) < most / 4000;
      while (end > 1 && both.every(isFaint)) end--;
      // As loud as it goes, so that 16 bits are plenty.
      const ready = both.map((side) =>
        side.subarray(0, end).map((x) => (x / most) * 0.99),
      );
      writeFileSync(
        `library/played/${id}/${moment}.wav`,
        toWav(ready, RATE, 16),
      );
    }
  }
} finally {
  await close();
}
