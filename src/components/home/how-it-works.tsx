"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { buttonClass } from "@/components/button";
import {
  IconCrossMedium,
  IconPause,
  IconPlay,
  IconVolumeFull,
} from "@/components/icons";
import { Bars, useLevels } from "@/components/panel/waveform";
import { controls, snap, toPosition, toValue } from "@/lib/sound/controls";
import type { SliderControl } from "@/lib/sound/controls";
import { length } from "@/lib/sound/engine";
import { soundNames } from "@/lib/sound/about";
import { originals } from "@/lib/sound/sounds";
import { cn } from "@/lib/utils";

const slider = (key: "pitch" | "decay" | "notes") =>
  controls.get(key) as SliderControl;
const rows = [slider("pitch"), slider("decay"), slider("notes")];

// Where the pointer drags them, and how it gets there.
const LONGER = 260;
const MORE = 3;
const DRAG = 900;
const STEPS = 9;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const start = {
  /** What the closed panel says: the sound that was last heard. */
  heard: false,
  open: false,
  pressed: "" as "" | "button" | "panel" | "decay" | "notes",
  decay: originals.tap.decay,
  notes: originals.tap.notes,
  /** How many times the button has played. */
  plays: 0,
};
// For people who asked for no movement: the middle of the story.
const still = { ...start, heard: true, open: true, decay: LONGER, notes: MORE };

const QUIET = "(prefers-reduced-motion: reduce)";
const subscribeQuiet = (onChange: () => void) => {
  const query = window.matchMedia(QUIET);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Lights up from left to right with each play, as the real panel's does. */
function useSweep(plays: number, seconds: number) {
  const lit = useRef<HTMLDivElement>(null);
  const latest = useRef(seconds);
  useEffect(() => {
    latest.current = seconds;
  }, [seconds]);
  useEffect(() => {
    if (!plays) return;
    const whole = latest.current * 1000 + 400;
    const sweep = lit.current?.animate(
      [
        { clipPath: "inset(0 100% 0 0)", opacity: 1 },
        { clipPath: "inset(0 0% 0 0)", opacity: 1, offset: 1 - 400 / whole },
        { clipPath: "inset(0 0% 0 0)", opacity: 0 },
      ],
      { duration: whole },
    );
    return () => sweep?.cancel();
  }, [plays]);
  return lit;
}

/**
 * Someone's app with the panel in its corner, on a loop: a button is pressed,
 * its sound is changed, and it's pressed again. A drawing, so nothing in it
 * can be used, but the waves are what the engine makes of those settings.
 */
function Scene({ playing }: { playing: boolean }) {
  const quiet = useSyncExternalStore(
    subscribeQuiet,
    () => window.matchMedia(QUIET).matches,
    () => false,
  );
  const [story, setStory] = useState(start);
  const [pointer, setPointer] = useState({ x: 0, y: 0, shown: false });
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const decay = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLDivElement>(null);

  const { heard, open, pressed, plays } = quiet ? still : story;
  const now = quiet ? still : story;
  // The same one until it changes, as a new one is drawn all over again.
  const sound = useMemo(
    () => ({ ...originals.tap, decay: now.decay, notes: now.notes }),
    [now.decay, now.notes],
  );
  const levels = useLevels(sound);
  const seconds = length(sound);
  const beside = useSweep(plays, seconds);
  const inside = useSweep(plays, seconds);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setSeen(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  /** Moves the pointer onto something, so far along it. */
  const to = useCallback(
    (
      what: RefObject<HTMLElement | null>,
      along = 0.5,
      down = 0.55,
      shown = true,
    ) => {
      const from = stage.current!.getBoundingClientRect();
      const box = what.current!.getBoundingClientRect();
      setPointer({
        x: box.left - from.left + box.width * along,
        y: box.top - from.top + box.height * down,
        shown,
      });
    },
    [],
  );

  useEffect(() => {
    if (!playing || !seen || quiet) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    // Never goes on once it's stopped, so nothing after it runs.
    const wait = (time: number) =>
      new Promise<void>((next) => {
        timer = setTimeout(() => live && next(), time);
      });
    const tell = (part: Partial<typeof start>) =>
      setStory((story) => ({ ...story, ...part }));

    const press = async () => {
      to(button);
      await wait(900);
      tell({ pressed: "button" });
      await wait(110);
      setStory((story) => ({
        ...story,
        pressed: "",
        heard: true,
        plays: story.plays + 1,
      }));
    };
    const drag = async (
      key: "decay" | "notes",
      row: RefObject<HTMLElement | null>,
      value: number,
    ) => {
      const control = slider(key);
      const from = toPosition(control, originals.tap[key]);
      const until = toPosition(control, value);
      to(row, Math.max(from, 0.04));
      await wait(650);
      tell({ pressed: key });
      await wait(160);
      for (let i = 1; i <= STEPS; i++) {
        const at = from + (until - from) * ease(i / STEPS);
        to(row, at);
        tell({ [key]: snap(control, toValue(control, at)) });
        await wait(DRAG / STEPS);
      }
      tell({ pressed: "" });
      await wait(450);
    };

    const run = async () => {
      setStory(start);
      to(stage, 0.55, 0.8, false);
      await wait(700);
      while (live) {
        await press();
        await wait(1100);
        to(panel, 0.55);
        await wait(900);
        tell({ pressed: "panel" });
        await wait(110);
        tell({ pressed: "", open: true });
        await wait(800);
        await drag("decay", decay, LONGER);
        await drag("notes", notes, MORE);
        await press();
        await wait(2000);
        tell({ open: false });
        await wait(700);
        setStory(({ plays }) => ({ ...start, plays }));
        await wait(900);
      }
    };
    run();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [playing, seen, quiet, to]);

  const dragging = pressed === "decay" || pressed === "notes";
  const refs = { pitch: null, decay, notes };
  // The two of them trade places as the shape between them grows.
  const swap = "absolute transition-opacity duration-200 ease-out";

  return (
    <div
      ref={stage}
      aria-hidden
      className="relative h-100 overflow-hidden rounded-3xl bg-card select-none sm:h-80"
    >
      <div className="flex h-11 items-center border-b px-5">
        <span className="flex gap-1.5">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-2 rounded-full bg-fill" />
          ))}
        </span>
        <span className="absolute inset-x-0 text-center font-mono text-[11px] text-muted-foreground">
          localhost:3000
        </span>
      </div>

      <div className="flex flex-col items-start px-7 pt-7">
        <span className="h-2 w-24 rounded-full bg-label" />
        <span className="mt-4 h-1.5 w-40 rounded-full bg-fill" />
        <span className="mt-2 h-1.5 w-32 rounded-full bg-fill" />
        <div className="mt-6 flex items-center gap-3">
          <span
            ref={button}
            className={cn(
              buttonClass("primary"),
              pressed === "button" && "scale-[0.94]",
            )}
          >
            Save
          </span>
          <div ref={beside} className="h-7 w-28 opacity-0">
            <Bars levels={levels} />
          </div>
        </div>
      </div>

      <div
        ref={panel}
        className={cn(
          "absolute right-3 bottom-3 overflow-hidden border border-toast-edge bg-toast transition-[width,height,border-radius,scale] duration-320 ease-drawer",
          open ? "h-50 w-54 rounded-[20px]" : "h-9 rounded-[18px]",
          !open && (heard ? "w-18" : "w-28"),
          pressed === "panel" && "scale-[0.96]",
        )}
      >
        <span
          className={cn(
            swap,
            "right-3.5 bottom-0 flex h-8.5 items-center gap-1.5 text-xs whitespace-nowrap",
            open && "opacity-0",
          )}
        >
          <IconVolumeFull size={18} className="text-muted-foreground" />
          {heard ? soundNames.tap : "All sounds"}
        </span>
        <div
          className={cn(
            swap,
            "right-0 bottom-0 flex h-49.5 w-53.5 flex-col gap-1.5 p-2.5",
            open ? "delay-60" : "opacity-0",
          )}
        >
          <div className="flex h-6 items-center justify-between pr-1 pl-2.5 text-xs">
            {soundNames.tap}
            <IconCrossMedium size={18} className="text-muted-foreground" />
          </div>
          <div className="flex h-10 items-center gap-2.5 rounded-full bg-control px-1.5 text-muted-foreground inner-ring">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-fill text-foreground inner-ring">
              <IconPlay size={18} />
            </span>
            <div className="relative h-6 min-w-0 flex-1">
              <Bars levels={levels} />
              <div
                ref={inside}
                className="absolute inset-0 text-foreground opacity-0"
              >
                <Bars levels={levels} />
              </div>
            </div>
          </div>
          {rows.map((control) => {
            const key = control.key as keyof typeof refs;
            const at = toPosition(control, sound[key]) * 100;
            return (
              <div
                key={key}
                ref={refs[key]}
                className={cn(
                  "relative flex h-7.5 items-center justify-between overflow-hidden rounded-full bg-control px-3 text-[11px] inner-ring transition-colors duration-150",
                  pressed === key && "bg-control-hover",
                )}
              >
                <span
                  className="absolute inset-0 bg-fill transition-[clip-path] duration-100 ease-linear"
                  style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}
                />
                <span className="relative">{control.label}</span>
                <span className="relative text-muted-foreground tabular-nums">
                  {control.unit.format(sound[key])}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        className={cn(
          "absolute top-0 left-0 fill-foreground stroke-background transition-[translate,opacity] motion-reduce:hidden",
          dragging ? "duration-100 ease-linear" : "duration-700 ease-in-out",
          !pointer.shown && "opacity-0",
        )}
        style={{
          translate: `${pointer.x}px ${pointer.y}px`,
        }}
      >
        <path
          d="M3 2l5.500 14 2-6 6-2z"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** What it's like to have the panel in your own app. */
export function HowItWorks() {
  const [playing, setPlaying] = useState(true);
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="how-title" className="text-title">
          How it works
        </h2>
        <p className="text-body text-pretty">
          Once it’s installed, your app has a panel of its own. Press something,
          open the panel and change how it sounds. It shows on localhost only.
        </p>
      </div>
      <div className="group/scene relative">
        <Scene playing={playing} />
        {/* It moves by itself, so it can be stopped. */}
        <button
          type="button"
          aria-label={playing ? "Pause the example" : "Play the example"}
          onClick={() => setPlaying(!playing)}
          className={buttonClass(
            "icon",
            "absolute top-1.5 right-2 transition-[background-color,color,scale,opacity] group-hover/scene:opacity-100 focus-visible:opacity-100 motion-reduce:hidden pointer-coarse:top-0.5 pointer-fine:opacity-0",
          )}
        >
          {playing ? <IconPause size={18} /> : <IconPlay size={18} />}
        </button>
      </div>
    </section>
  );
}
