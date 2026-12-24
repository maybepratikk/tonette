import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// Whether pointing at something is heard on a page where nothing has been
// pressed yet but the panel, which the app's own listener never hears of.

const { outputFiles } = await build({
  entryPoints: ["toolbar/sounds.ts"],
  bundle: true,
  write: false,
  format: "esm",
  tsconfig: "tsconfig.json",
});
const code = outputFiles[0].text;

/** Something that takes any call and any setting, as an audio node would. */
const anything = () =>
  new Proxy(function () {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything()),
    set: () => true,
    apply: () => anything(),
  });

let page = 0;
/** The sounds on a new page, and how many were heard there. */
async function open({ pressed = true, starts = 20 } = {}) {
  const kept = new Map();
  const here = { heard: 0, contexts: 0 };
  class AudioContext {
    state = "suspended";
    currentTime = 0;
    sampleRate = 44100;
    constructor() {
      here.contexts++;
      return new Proxy(this, {
        get: (it, key) => (key in it ? it[key] : anything()),
      });
    }
    resume() {
      return new Promise((done) =>
        setTimeout(() => {
          this.state = "running";
          done();
        }, starts),
      );
    }
    createOscillator() {
      const node = anything();
      return new Proxy(node, {
        get: (it, key) => (key === "start" ? () => void here.heard++ : it[key]),
      });
    }
  }
  Object.assign(globalThis, {
    AudioContext,
    window: { AudioContext, addEventListener() {}, removeEventListener() {} },
    localStorage: {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => kept.set(key, value),
      removeItem: (key) => kept.delete(key),
    },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { userActivation: { hasBeenActive: pressed, isActive: pressed } },
  });
  const sounds = await import(
    `data:text/javascript;base64,${Buffer.from(`${code}\n// ${page++}`).toString("base64")}`
  );
  return { here, ...sounds };
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

test("the first thing pressed can be the panel's switch", async () => {
  const { here, playHover } = await open();
  playHover();
  await wait(60);
  assert.ok(here.heard > 0);
  const { heard } = here;
  playHover();
  assert.ok(here.heard > heard, "pointing is heard right away after it");
  assert.equal(here.contexts, 1);
});

test("nothing is tried before the first press", async () => {
  const { here, playHover } = await open({ pressed: false });
  playHover();
  await wait(60);
  assert.deepEqual(here, { heard: 0, contexts: 0 });
});

test("one that has to wait too long is left out", async () => {
  const { here, playHover } = await open({ starts: 650 });
  playHover();
  await wait(750);
  assert.equal(here.heard, 0);
  playHover();
  assert.ok(here.heard > 0, "and the next one is heard");
});

test("muted, or turned down to nothing, it's silent", async () => {
  const { here, playHover, setMuted, setVolume } = await open();
  setMuted(true);
  playHover();
  setMuted(false);
  setVolume(0);
  playHover();
  await wait(60);
  assert.deepEqual(here, { heard: 0, contexts: 0 });
});
