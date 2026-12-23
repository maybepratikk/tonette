"use client";

import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { MuteButton } from "@/components/mute-button";
import { isStill, useLoop } from "@/components/playground/loop";
import type { Sound } from "@/lib/engine";
import { originals, up } from "@/lib/sounds";
import { play } from "../../toolbar/sounds";

const WIDTH = 480;
// What's seen of it at least: the digits, and a little around them.
const SEEN = { x: 40, y: 36, width: 400, height: 168 };
// From one string to the next.
const GAP = 7;

// 4 and 0 in the site's typeface, cut into upright strips: where each is inked,
// from the top.
const FOUR =
  "94-112 84-112 75-112 65-91,98-112 56-82,98-112 46-72,98-112 37-63,98-112 27-54,98-112 17-44,98-112 8-35,98-112 2-25,98-112 2-150 2-151 3-149 98-112 98-112 98-112";
const ZERO =
  "55-97 32-119 21-131 13-43,110-139 8-30,123-144 5-22,130-147 3-18,134-149 2-16,136-151 2-16,136-151 3-18,134-149 5-23,130-147 9-31,121-143 14-45,107-138 22-130 34-118 60-92";
const TOP = 43;
// The silence between them, drawn as on every wave here.
const REST = "77-77 77-77 77-77";

interface Line {
  x: number;
  top: number;
  bottom: number;
  /** How many notes above Tap it is. Nothing for silence. */
  note?: number;
}

/** Up the scale over the first digit, down over the next, and up again. */
const lines: Line[] = [FOUR, REST, ZERO, REST, FOUR]
  .flatMap((shape) => {
    const strips = shape.split(" ");
    return strips.map((strip, i) => {
      const step = shape === ZERO ? strips.length - 1 - i : i;
      const inked = strip.split(",").map((ends) => ends.split("-").map(Number));
      return inked.map(([top, bottom], j) => ({
        top: top + TOP,
        bottom: bottom + TOP,
        // Of two on top of each other, the upper one is a third higher.
        note:
          shape === REST
            ? undefined
            : step - 9 + (j < inked.length - 1 ? 2 : 0),
      }));
    });
  })
  .flatMap((strip, i, { length }) => {
    const x = WIDTH / 2 + (i - (length - 1) / 2) * GAP;
    return strip.map((line) => ({ ...line, x }));
  });

/** The silence goes on to both sides of the window, in the same dots. */
const beyond = [
  `M${lines[0].x - GAP} ${TOP + 77}h-3000`,
  `M${lines[lines.length - 1].x + GAP} ${TOP + 77}h3000`,
];

const strings = lines.filter(({ note }) => note !== undefined);

/** Bright as it's plucked and duller as it rings, as a string is. */
const STRING: Partial<Sound> = {
  volume: 0.32,
  wave: "triangle",
  pitch: originals.tap.pitch,
  width: 5,
  click: 0.12,
  clickTone: 3200,
  clickLength: 4,
  decay: 900,
  filter: "lowpass",
  cutoff: 1800,
  sweep: 2,
  room: 0.12,
  roomSize: 0.4,
};

// However fast they go by, the ear takes this many milliseconds a note.
const APART = 24;
// Pixels a second, when nobody's hand is on them.
const STRUM = 420;

const path = ({ x, top, bottom }: Line, bend = 0) =>
  `M${x} ${top}Q${x + bend * 2} ${(top + bottom) / 2} ${x} ${bottom}`;

/**
 * The whole page: 404 in strings, with what it says under them. Run across them with a pointer or a finger, or play them
 * from the keyboard. Each bends the way it's pushed, and rings until it's
 * still.
 */
export function Strings({ children }: { children: ReactNode }) {
  const box = useRef<SVGSVGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  // How far each was pushed, and for how many seconds it has rung.
  const ringing = useRef(new Map<number, { push: number; age: number }>());
  const from = useRef<{ x: number; y: number; time: number } | null>(null);
  const strum = useRef<{ x: number; silent: boolean } | null>(null);
  const heard = useRef(0);
  const at = useRef(-1);

  const wake = useLoop(box, (seconds) => {
    const now = strum.current;
    if (now) {
      const to = now.x + STRUM * seconds;
      strings.forEach(({ x }, i) => {
        if (x > now.x && x <= to) pluck(i, now.silent ? 0.45 : 0.7, now.silent);
      });
      now.x = to;
      if (to > WIDTH) strum.current = null;
    }
    const still = isStill();
    ringing.current.forEach((one, i) => {
      one.age += seconds;
      const { top, bottom } = strings[i];
      const long = bottom - top;
      const left = Math.exp(-one.age / 0.32);
      const done = left < 0.02;
      // A short one is stiffer: it gives less and shakes faster.
      const give = Math.min(2 + long / 9, 11) * one.push;
      const turns = one.age * (15 - Math.min(long, 150) / 25);
      const bend =
        done || still ? 0 : give * left * Math.cos(turns * 2 * Math.PI);
      const line = paths.current[i]!;
      line.setAttribute("d", path(strings[i], bend));
      line.style.stroke = done
        ? ""
        : `color-mix(in oklab, var(--foreground) ${Math.round(left * 100)}%, var(--muted-foreground))`;
      if (done) ringing.current.delete(i);
    });
    return !!strum.current || ringing.current.size > 0;
  });

  /** Lets one go, from -1 (pushed left) to 1 (pushed right). */
  function pluck(i: number, push: number, silent = false) {
    ringing.current.set(i, { push, age: 0 });
    wake.current();
    const now = performance.now();
    if (silent || now - heard.current < APART) return;
    heard.current = now;
    const { x, note } = strings[i];
    play(
      { ...STRING, pan: (x / WIDTH - 0.5) * 1.2 },
      { ...up("tap", note!), gain: 0.4 + 0.6 * Math.abs(push) },
    );
  }

  // Nobody has touched them yet, so a breeze shows that they move.
  useEffect(() => {
    if (isStill()) return;
    const breeze = setTimeout(() => {
      if (heard.current) return;
      strum.current = { x: 0, silent: true };
      wake.current();
    }, 500);
    return () => clearTimeout(breeze);
  }, [wake]);

  const locate = (e: { clientX: number; clientY: number }) => {
    const { left, top, width } = box.current!.getBoundingClientRect();
    const scale = SEEN.width / width;
    return {
      x: (e.clientX - left) * scale + SEEN.x,
      y: (e.clientY - top) * scale + SEEN.y,
    };
  };

  const onPointerMove = (e: PointerEvent) => {
    const { nativeEvent } = e;
    const moves = nativeEvent.getCoalescedEvents?.() ?? [];
    for (const move of moves.length ? moves : [nativeEvent]) {
      const to = { ...locate(move), time: move.timeStamp };
      const last = from.current;
      from.current = to;
      if (!last || to.x === last.x) continue;
      const way = Math.sign(to.x - last.x);
      const speed = Math.abs(to.x - last.x) / Math.max(to.time - last.time, 1);
      const push = way * Math.min(0.35 + speed / 2.5, 1);
      const crossed = strings.flatMap(({ x, top, bottom }, i) => {
        if ((x - last.x) * way <= 0 || (to.x - x) * way < 0) return [];
        const y = last.y + ((to.y - last.y) * (x - last.x)) / (to.x - last.x);
        return y > top - 5 && y < bottom + 5 ? [i] : [];
      });
      if (way < 0) crossed.reverse();
      crossed.forEach((i) => pluck(i, push));
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button) return;
    const { x, y } = locate(e);
    from.current = { x, y, time: e.timeStamp };
    // Pressed without moving, the nearest one is plucked.
    let nearest = -1;
    let least = 22;
    strings.forEach((one, i) => {
      const far = Math.hypot(
        one.x - x,
        Math.max(one.top - y, y - one.bottom, 0),
      );
      if (far < least) [nearest, least] = [i, far];
    });
    if (nearest >= 0) pluck(nearest, 0.9);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    const count = strings.length;
    at.current = at.current < 0 && by < 0 ? count - 1 : at.current + by;
    at.current = Math.min(Math.max(at.current, 0), count - 1);
    pluck(at.current, by * 0.8);
  };

  return (
    <main
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        from.current = null;
      }}
      className="relative flex min-h-dvh touch-pan-y flex-col items-center justify-center gap-10 overflow-hidden px-4 py-8 select-none"
    >
      <button
        type="button"
        data-sound="none"
        aria-label="404, in strings. Enter strums them, and the arrow keys play one at a time."
        onClick={(e) => {
          // The pointer has played already; this is the keyboard.
          if (e.detail) return;
          strum.current = { x: 0, silent: false };
          wake.current();
        }}
        onKeyDown={onKeyDown}
        className="w-[min(100%,45rem,100svh)] cursor-default! touch-pan-y rounded-3xl"
      >
        <svg
          ref={box}
          viewBox={Object.values(SEEN).join(" ")}
          aria-hidden
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="w-full overflow-visible"
        >
          <g className="stroke-label">
            {beyond.map((d) => (
              <path key={d} d={d} strokeDasharray={`0 ${GAP}`} />
            ))}
            {lines.map(
              (line, i) =>
                line.note === undefined && <path key={i} d={path(line)} />,
            )}
          </g>
          <g className="stroke-muted-foreground">
            {strings.map((line, i) => (
              <path
                key={i}
                ref={(el) => {
                  paths.current[i] = el;
                }}
                d={path(line)}
              />
            ))}
          </g>
        </svg>
      </button>
      {children}
      <MuteButton className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] size-9 transition-colors duration-150 ease-out pointer-coarse:size-10" />
    </main>
  );
}
