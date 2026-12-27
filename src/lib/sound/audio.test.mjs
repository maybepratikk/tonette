import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// Whether the audio starts again after a phone has stopped it, and what
// happens to the sounds asked for until then.

const { outputFiles } = await build({
  entryPoints: ["src/lib/sound/engine.ts"],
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
/** A new page with one sound played, on a clock that the test moves. */
async function open(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const here = { now: 1000, clock: 0, calls: [], cut: 0, starts: true };
  const heard = {};
  class AudioContext {
    state = "running";
    constructor() {
      here.audio = this;
      return new Proxy(this, {
        get: (it, key) =>
          key === "currentTime"
            ? here.clock
            : key in it
              ? it[key]
              : key === "createGain"
                ? () =>
                    new Proxy(anything(), {
                      get: (_, key) =>
                        key === "disconnect" ? () => here.cut++ : anything(),
                    })
                : anything(),
        set: (it, key, value) => ((it[key] = value), true),
      });
    }
    suspend() {
      here.calls.push("suspend");
      return Promise.resolve();
    }
    resume() {
      here.calls.push("resume");
      if (!here.starts) return new Promise(() => {});
      this.state = "running";
      return Promise.resolve();
    }
  }
  const target = {
    addEventListener: (type, listener) => (heard[type] ??= []).push(listener),
  };
  const define = (name, value) =>
    Object.defineProperty(globalThis, name, { value, configurable: true });
  define("AudioContext", AudioContext);
  define("window", target);
  define("navigator", {
    userActivation: { isActive: true, hasBeenActive: true },
  });
  t.mock.method(performance, "now", () => here.now);
  const url = `data:text/javascript;base64,${Buffer.from(`${code}\n//${page++}`).toString("base64")}`;
  const { play } = await import(url);
  here.play = () => play({ decay: 50 });
  /** Time goes by, and the audio's own clock with it unless it's stuck. */
  here.wait = (ms, clock = ms) => {
    here.now += ms;
    here.clock += clock / 1000;
    t.mock.timers.tick(ms);
  };
  here.press = (timeStamp = here.now) => {
    for (const type of ["pointerdown", "pointerup", "click"])
      for (const listener of heard[type])
        listener({ type, timeStamp, isTrusted: true });
  };
  here.play();
  return here;
}
const settled = () => new Promise((done) => setImmediate(done));

test("starts again when the clock stands still", async (t) => {
  const here = await open(t);
  here.press();
  here.wait(3000, 0);
  here.press();
  assert.deepEqual(here.calls, ["suspend", "resume"]);
});

test("leaves audio alone that runs, also on a busy page", async (t) => {
  const here = await open(t);
  here.press();
  for (let i = 0; i < 5; i++) {
    here.wait(2000);
    here.press();
  }
  // Two presses that it hears of at once.
  here.press(here.now + 900);
  // A press that took the page long, with its click right after.
  const { now } = here;
  here.now += 900;
  here.press(now);
  assert.deepEqual(here.calls, []);
});

test("starts again when it's been stopped", async (t) => {
  const here = await open(t);
  here.audio.state = "interrupted";
  here.press();
  assert.ok(here.calls.includes("resume"));
  assert.ok(!here.calls.includes("suspend"));
});

test("a sound doesn't come along with a later press", async (t) => {
  const here = await open(t);
  here.wait(2000);
  here.cut = 0;
  here.audio.state = "suspended";
  here.starts = false;
  here.play();
  here.wait(900, 0);
  assert.equal(here.cut, 0);
  here.wait(200, 0);
  assert.ok(here.cut > 0);
});

test("audio that starts late doesn't cut its sound", async (t) => {
  const here = await open(t);
  here.wait(2000);
  here.cut = 0;
  here.audio.state = "suspended";
  let begin;
  here.audio.resume = () => new Promise((done) => (begin = done));
  here.play();
  here.wait(900, 0);
  here.audio.state = "running";
  begin();
  await settled();
  here.wait(300);
  assert.equal(here.cut, 0);
  here.wait(2000);
  assert.ok(here.cut > 0);
});
