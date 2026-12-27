"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconPause, IconPlay } from "@/components/icons";
import { paint, steel, timber } from "@/components/playground/colours";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import {
  Drawing,
  Inner,
  note,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import { sound } from "@/lib/site/playground";

const BARS = 8;
const GAP = 57;
const MOST = 12;
const STEP = 13;
const LOW = 92;
const R = 10;
const THICK = 13;
// From one bar to the next, and what pulls it down: together enough to jump
// from the lowest to the highest, and still land on it from above.
const BEAT = 0.36;
const PULL = 2900;

const each = [...Array(BARS).keys()];
const place = (i: number) => (i - (BARS - 1) / 2) * GAP - 12;
const topOf = (height: number) => LOW - height * STEP;
// A lower note is a longer bar.
const wide = (height: number) => 50 - height * 0.9;

const TUBE = { x: place(0), y: -122 };
const CUP = { x: place(BARS), y: 84 };
const TUNE = [2, 4, 7, 5, 9, 7, 4, 6];

const pitchOf = (height: number) => note(height);

export function Marble() {
  const { box, inner, locate } = useStage(560);
  const [heights, setHeights] = useState(TUNE);
  const [running, setRunning] = useState(false);
  const live = useRef({
    heights: TUNE,
    running: false,
    /** Beats since the first one left the tube. */
    beat: 0,
    /** Each on its way, by the beat it left on, and where it last was. */
    out: [] as { left: number; hop: number; from: number; turn: number }[],
  });
  const springs = useRef<{ y: Spring; dip: Spring }[]>(null);
  const bars = useRef<(SVGGElement | null)[]>([]);
  const rods = useRef<(SVGRectElement | null)[]>([]);
  const marbles = useRef<(SVGGElement | null)[]>([]);
  const drag = useRef<{
    pointer: number;
    y: number;
    height: number;
    moved: boolean;
  } | null>(null);

  const hit = (i: number, force = 1) => {
    const spring = springs.current![i];
    if (!isStill()) spring.dip.velocity = 120 * force;
    sound("marble", "bar", {
      up: pitchOf(live.current.heights[i]),
      at: place(i) / 240,
      force,
    });
  };

  const wake = useLoop(box, (seconds) => {
    const now = live.current;
    let moving = now.running || now.out.length > 0;
    springs.current?.forEach(({ y, dip }, i) => {
      if (y.step(seconds)) moving = true;
      if (dip.step(seconds)) moving = true;
      const at = y.value + dip.value;
      bars.current[i]!.setAttribute(
        "transform",
        `translate(${place(i)} ${at})`,
      );
      const rod = rods.current[i]!;
      rod.setAttribute("y", `${at + THICK}`);
      rod.setAttribute("height", `${Math.max(132 - at - THICK, 0)}`);
    });

    const before = now.beat;
    if (now.running || now.out.length) now.beat += seconds / BEAT;
    // The next one falls as the last one leaves the last bar.
    if (
      now.running &&
      (!now.out.length ||
        Math.floor(before / BARS) < Math.floor(now.beat / BARS))
    )
      now.out.push({
        left: now.out.length ? Math.floor(now.beat / BARS) * BARS : now.beat,
        hop: 0,
        from: TUBE.y,
        turn: 0,
      });
    marbles.current.forEach((el, n) => {
      const marble = now.out[n];
      if (!marble) {
        el!.setAttribute("opacity", "0");
        return;
      }
      const gone = now.beat - marble.left;
      const land = (i: number) =>
        i < BARS ? springs.current![i].y.value - R : CUP.y;
      while (Math.floor(gone) > marble.hop && marble.hop <= BARS) {
        const i = marble.hop;
        if (i < BARS) hit(i);
        else sound("marble", "cup", { at: 0.9 });
        marble.from = land(i);
        marble.hop += 1;
      }
      if (marble.hop > BARS) return;
      const part = gone - marble.hop;
      const time = part * BEAT;
      const to = land(marble.hop);
      const [x0, x1] = [
        marble.hop ? place(marble.hop - 1) : TUBE.x,
        marble.hop === BARS ? CUP.x : place(marble.hop),
      ];
      const speed = (to - marble.from - (PULL * BEAT * BEAT) / 2) / BEAT;
      // Out of the tube it only falls.
      const y = marble.hop
        ? marble.from + speed * time + (PULL * time * time) / 2
        : marble.from + (to - marble.from) * part * part;
      marble.turn += seconds * 300;
      el!.setAttribute("opacity", "1");
      el!.setAttribute(
        "transform",
        `translate(${x0 + (x1 - x0) * part} ${y}) rotate(${marble.turn})`,
      );
    });
    now.out = now.out.filter(({ hop }) => hop <= BARS);
    return moving;
  });

  useEffect(() => {
    const first = !springs.current;
    springs.current ??= each.map(() => ({
      y: new Spring(0, 0.22, 0.8),
      dip: new Spring(0, 0.16, 0.32),
    }));
    live.current.heights = heights;
    springs.current.forEach(({ y }, i) => {
      if (first || isStill()) y.jump(topOf(heights[i]));
      else y.target = topOf(heights[i]);
    });
    wake.current();
  }, [heights, wake]);

  const strike = (i: number, force: number) => {
    hit(i, force);
    wake.current();
  };

  const toggle = () => {
    live.current.running = !running;
    if (!live.current.out.length) live.current.beat = 0;
    setRunning(!running);
    wake.current();
  };

  const move = (i: number, height: number) => {
    const to = Math.min(Math.max(height, 0), MOST);
    if (to === heights[i]) return;
    live.current.heights = heights.map((was, j) => (j === i ? to : was));
    setHeights(live.current.heights);
    strike(i, 0.55);
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="A marble run"
      className={sceneClass}
    >
      <Inner ref={inner}>
        <Drawing>
          <defs>
            <linearGradient id="marble-bar" x2="0" y2="1">
              <stop stopColor={timber.light} />
              <stop offset="0.3" stopColor={timber.mid} />
              <stop offset="1" stopColor={timber.low} />
            </linearGradient>
            <linearGradient id="marble-base" x2="0" y2="1">
              <stop stopColor={timber.low} />
              <stop offset="0.2" stopColor={timber.dark} />
              <stop offset="1" stopColor="#3a2415" />
            </linearGradient>
            <linearGradient id="marble-rod" x2="1" y2="0">
              <stop stopColor={steel.low} />
              <stop offset="0.35" stopColor={steel.light} />
              <stop offset="0.7" stopColor={steel.mid} />
              <stop offset="1" stopColor={steel.dark} />
            </linearGradient>
            <radialGradient id="marble-ball" cx="0.36" cy="0.3" r="0.78">
              <stop stopColor="#fff" stopOpacity="0.9" />
              <stop offset="0.2" stopColor="#fff" stopOpacity="0.18" />
              <stop offset="0.7" stopColor="#0a1c22" stopOpacity="0" />
              <stop offset="1" stopColor="#0a1c22" stopOpacity="0.6" />
            </radialGradient>
            <radialGradient id="marble-shade">
              <stop stopColor="#000" stopOpacity="0.6" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <clipPath id="marble-round">
              <circle r={R} />
            </clipPath>
          </defs>

          <ellipse cx="8" cy="156" rx="282" ry="12" fill="url(#marble-shade)" />
          {each.map((i) => (
            <g key={i}>
              <rect
                ref={(el) => {
                  rods.current[i] = el;
                }}
                x={place(i) - 2.5}
                y={topOf(heights[i]) + THICK}
                width="5"
                height={132 - topOf(heights[i]) - THICK}
                fill="url(#marble-rod)"
              />
              <rect
                x={place(i) - 6}
                y="127"
                width="12"
                height="6"
                rx="2"
                fill="url(#marble-rod)"
              />
            </g>
          ))}
          <rect
            x="-256"
            y="131"
            width="528"
            height="20"
            rx="5"
            fill="url(#marble-base)"
          />
          <rect
            x="-253"
            y="132"
            width="522"
            height="1.2"
            rx="0.6"
            fill={timber.light}
            opacity="0.5"
          />

          {each.map((i) => {
            const w = wide(heights[i]);
            return (
              <g
                key={i}
                ref={(el) => {
                  bars.current[i] = el;
                }}
                transform={`translate(${place(i)} ${topOf(heights[i])})`}
              >
                <rect
                  x={-w / 2}
                  width={w}
                  height={THICK}
                  rx="3.5"
                  fill="url(#marble-bar)"
                />
                <path
                  d={`M${-w / 2 + 3} 5.2Q0 3.6 ${w / 2 - 4} 5.6M${-w / 2 + 4} 8.6Q4 7.2 ${w / 2 - 3} 9`}
                  fill="none"
                  stroke={timber.dark}
                  strokeOpacity="0.35"
                  strokeWidth="0.8"
                />
                <rect
                  x={-w / 2 + 2}
                  y="0.6"
                  width={w - 4}
                  height="1.3"
                  rx="0.6"
                  fill="#fff"
                  opacity="0.38"
                />
                <circle cy={THICK / 2} r="2.6" fill={steel.mid} />
                <circle
                  cx="-0.6"
                  cy={THICK / 2 - 0.6}
                  r="1.3"
                  fill={steel.light}
                />
              </g>
            );
          })}

          {/* It ends in a turned bowl. */}
          <ellipse cx={CUP.x} cy="93" rx="25" ry="5" fill="#2c1a0e" />
          {[0, 1].map((n) => (
            <g
              key={n}
              ref={(el) => {
                marbles.current[n] = el;
              }}
              opacity="0"
            >
              <g clipPath="url(#marble-round)">
                <circle r={R} fill="#9cc4c6" />
                <path
                  d="M-11-3C-4-9 4 3 11-4V3C4 9-4-2-11 5Z"
                  fill={paint.clay}
                />
                <path
                  d="M-11 5C-4-2 4 9 11 3V6C4 12-4 2-11 8Z"
                  fill={paint.paper}
                />
              </g>
            </g>
          ))}
          <path
            d={`M${CUP.x - 25} 93A25 5 0 0 0 ${CUP.x + 25} 93C${CUP.x + 25} 112 ${CUP.x + 15} 125 ${CUP.x + 9} 131H${CUP.x - 9}C${CUP.x - 15} 125 ${CUP.x - 25} 112 ${CUP.x - 25} 93Z`}
            fill="url(#marble-bar)"
          />
          <path
            d={`M${CUP.x - 25} 93A25 5 0 0 0 ${CUP.x + 25} 93`}
            fill="none"
            stroke="#fff"
            strokeOpacity="0.4"
          />

          <rect
            x={TUBE.x - 15}
            y="-200"
            width="30"
            height="82"
            rx="2"
            fill="url(#marble-rod)"
          />
          <rect
            x={TUBE.x - 18}
            y="-124"
            width="36"
            height="9"
            rx="4"
            fill="url(#marble-rod)"
          />
        </Drawing>
        {each.map((i) => (
          <div
            key={i}
            role="slider"
            data-sound="none"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={`Bar ${i + 1}. Enter plays it.`}
            aria-valuemin={0}
            aria-valuemax={MOST}
            aria-valuenow={heights[i]}
            className="pointer-events-auto absolute cursor-grab touch-none rounded-xl focus-visible:halo active:cursor-grabbing"
            style={{
              left: place(i) - GAP / 2,
              top: topOf(heights[i]) - 14,
              width: GAP,
              height: THICK + 28,
            }}
            onKeyDown={(e) => {
              const by = {
                ArrowUp: 1,
                ArrowRight: 1,
                ArrowDown: -1,
                ArrowLeft: -1,
              }[e.key];
              if (by) move(i, heights[i] + by);
              else if (e.key === "Enter" || e.key === " ") {
                if (!e.repeat) strike(i, 0.8);
              } else return;
              e.preventDefault();
            }}
            onPointerDown={(e) => {
              if (e.button || drag.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                pointer: e.pointerId,
                y: locate(e).y,
                height: heights[i],
                moved: false,
              };
            }}
            onPointerMove={(e) => {
              const from = drag.current;
              if (from?.pointer !== e.pointerId) return;
              // Let go of where the page couldn't see it.
              if (!e.buttons) {
                drag.current = null;
                return;
              }
              const by = Math.round((from.y - locate(e).y) / STEP);
              if (by) from.moved = true;
              move(i, from.height + by);
            }}
            onPointerUp={(e) => {
              if (drag.current?.pointer !== e.pointerId) return;
              if (!drag.current.moved) strike(i, 0.8);
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          />
        ))}
      </Inner>
      <button
        type="button"
        onClick={toggle}
        className={buttonClass("quiet", "absolute top-4 right-4")}
      >
        {running ? <IconPause size={18} /> : <IconPlay size={18} />}
        {running ? "Stop" : "Start"}
      </button>
    </div>
  );
}
