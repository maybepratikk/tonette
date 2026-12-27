"use client";

import { useEffect, useRef, useState } from "react";
import { paint } from "@/components/playground/colours";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import {
  Drawing,
  Inner,
  note,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import {
  exampleOf,
  sound,
  soundOf,
  usePlayground,
} from "@/lib/site/playground";

const GAP = 75;
const TOP = -84;
const FLOOR = 74;
// Half as wide at the rim, and at the foot.
const RIM = 31;
const FOOT = 25;
// The water, from the fullest to the emptiest, and the notes between them.
const FULL = -62;
const EMPTY = 46;
const NOTES = 19;
const STEP = (EMPTY - FULL) / NOTES;

const each = [...Array(6).keys()];
const place = (i: number) => (i - 2.5) * GAP;
const levelOf = (up: number) => FULL + up * STEP;
const half = (y: number) => RIM + ((FOOT - RIM) * (y - TOP)) / (FLOOR - TOP);

const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const named = (hz: number) => {
  const key = Math.round(69 + 12 * Math.log2(hz / 440));
  return `${NAMES[((key % 12) + 12) % 12]}${Math.floor(key / 12) - 1}`;
};

const water = (level: number, tilt: number) => {
  const [top, bottom] = [half(level) - 3, FOOT - 3];
  return `M${-top} ${level - tilt}A${top} 5 0 0 0 ${top} ${level + tilt}L${bottom} ${FLOOR - 12}Q${bottom - 1} ${FLOOR - 8} ${bottom - 5} ${FLOOR - 8}H${-bottom + 5}Q${-bottom + 1} ${FLOOR - 8} ${-bottom} ${FLOOR - 12}Z`;
};

const makeGlass = (_: number, i: number) => ({
  level: new Spring(levelOf(note(i)), 0.3, 0.75),
  tilt: new Spring(0, 0.42, 0.16),
  shake: new Spring(0, 0.07, 0.12),
  /** How much of the last ring is left, from 1 to 0. */
  ring: 0,
  /** Where a light goes round the water. */
  phase: 0,
});

export function Glasses() {
  const { box, inner, locate } = useStage();
  const [ups, setUps] = useState(() => each.map(note));
  const glasses = useRef<ReturnType<typeof makeGlass>[]>(null);
  const bodies = useRef<(SVGGElement | null)[]>([]);
  const waters = useRef<(SVGPathElement | null)[]>([]);
  const tops = useRef<(SVGEllipseElement | null)[]>([]);
  const rings = useRef<(SVGEllipseElement | null)[]>([]);
  const drag = useRef<{
    pointer: number;
    glass: number;
    x: number;
    y: number;
    up: number;
    way: "none" | "tune" | "strum";
  } | null>(null);
  const now = usePlayground();
  const { pitch } = soundOf("glasses", exampleOf("glasses").voices[0], now);

  const wake = useLoop(box, (seconds) => {
    let moving = false;
    glasses.current?.forEach((glass, i) => {
      const { level, tilt, shake } = glass;
      for (const spring of [level, tilt, shake])
        if (spring.step(seconds)) moving = true;
      if (glass.ring > 0) {
        glass.ring = Math.max(0, glass.ring - seconds / 1.1);
        glass.phase += seconds;
        moving = true;
      }
      bodies.current[i]!.setAttribute(
        "transform",
        `translate(${place(i) + shake.value} 0)`,
      );
      waters.current[i]!.setAttribute("d", water(level.value, tilt.value));
      const wide = half(level.value) - 3;
      const top = tops.current[i]!;
      top.setAttribute("cy", `${level.value}`);
      top.setAttribute("rx", `${wide}`);
      top.setAttribute(
        "transform",
        `rotate(${(Math.atan2(tilt.value, wide) * 180) / Math.PI} 0 ${level.value})`,
      );
      // Rings run in from the glass to the middle.
      [0, 1].forEach((n) => {
        const ring = rings.current[i * 2 + n]!;
        const part = 1 - ((glass.phase * 3.2 + n * 0.5) % 1);
        ring.setAttribute("cy", `${level.value}`);
        ring.setAttribute("rx", `${wide * part}`);
        ring.setAttribute("ry", `${5 * part}`);
        ring.setAttribute("opacity", `${glass.ring * part * 0.8}`);
      });
    });
    return moving;
  });

  useEffect(() => {
    glasses.current ??= each.map(makeGlass);
    const still = isStill();
    glasses.current.forEach(({ level }, i) => {
      if (still) level.jump(levelOf(ups[i]));
      else level.target = levelOf(ups[i]);
    });
    wake.current();
  }, [ups, wake]);

  const ring = (i: number, force = 1) => {
    const glass = glasses.current![i];
    if (!isStill()) glass.shake.velocity = 90;
    glass.ring = 1;
    glass.phase = 0;
    sound("glasses", "ring", { up: ups[i], at: (i - 2.5) / 3, force });
    wake.current();
  };

  const tune = (i: number, up: number) => {
    const to = Math.min(Math.max(up, 0), NOTES);
    if (to === ups[i]) return;
    if (!isStill()) glasses.current![i].tilt.velocity += to > ups[i] ? 15 : -15;
    setUps(ups.map((was, j) => (j === i ? to : was)));
    sound("glasses", "pour", { up: to, at: (i - 2.5) / 3 });
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="Six glasses of water"
      className={sceneClass}
    >
      <Inner ref={inner}>
        <Drawing>
          <defs>
            <linearGradient id="glass-water" x2="0" y2="1">
              <stop stopColor={paint.sky} stopOpacity="0.72" />
              <stop offset="1" stopColor={paint.sea} stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="glass-wall" x2="1" y2="0">
              <stop stopColor="#fff" stopOpacity="0.42" />
              <stop offset="0.07" stopColor="#fff" stopOpacity="0.12" />
              <stop offset="0.16" stopColor="#fff" stopOpacity="0.03" />
              <stop offset="0.86" stopColor="#fff" stopOpacity="0.02" />
              <stop offset="0.95" stopColor="#fff" stopOpacity="0.14" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.36" />
            </linearGradient>
            <linearGradient id="glass-foot" x2="0" y2="1">
              <stop stopColor="#fff" stopOpacity="0.06" />
              <stop offset="0.55" stopColor="#fff" stopOpacity="0.34" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="glass-light" x2="0" y2="1">
              <stop stopColor="#fff" stopOpacity="0.75" />
              <stop offset="0.7" stopColor="#fff" stopOpacity="0.28" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="glass-shade">
              <stop stopColor="#000" stopOpacity="0.62" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="glass-glow">
              <stop stopColor={paint.sky} stopOpacity="0.4" />
              <stop offset="1" stopColor={paint.sky} stopOpacity="0" />
            </radialGradient>
          </defs>
          {each.map((i) => (
            <g key={i}>
              <ellipse
                cx={place(i) + 5}
                cy={FLOOR + 2}
                rx="42"
                ry="9"
                fill="url(#glass-shade)"
              />
              {/* Light that came through the water, on the table. */}
              <ellipse
                cx={place(i) + 13}
                cy={FLOOR + 5}
                rx="20"
                ry="4"
                fill="url(#glass-glow)"
              />
              <g
                ref={(el) => {
                  bodies.current[i] = el;
                }}
                transform={`translate(${place(i)} 0)`}
              >
                <ellipse
                  cy={TOP}
                  rx={RIM}
                  ry="5.5"
                  fill="#fff"
                  fillOpacity="0.04"
                  stroke="#fff"
                  strokeOpacity="0.32"
                />
                <path
                  ref={(el) => {
                    waters.current[i] = el;
                  }}
                  d={water(levelOf(note(i)), 0)}
                  fill="url(#glass-water)"
                />
                <ellipse
                  ref={(el) => {
                    tops.current[i] = el;
                  }}
                  cy={levelOf(note(i))}
                  rx={half(levelOf(note(i))) - 3}
                  ry="5"
                  fill="#c9dbe2"
                  fillOpacity="0.85"
                  stroke="#fff"
                  strokeOpacity="0.55"
                  strokeWidth="0.8"
                />
                {[0, 1].map((n) => (
                  <ellipse
                    key={n}
                    ref={(el) => {
                      rings.current[i * 2 + n] = el;
                    }}
                    fill="none"
                    stroke="#fff"
                    opacity="0"
                  />
                ))}
                <path
                  d={`M${-FOOT + 1.5} ${FLOOR - 9}H${FOOT - 1.5}L${FOOT} ${FLOOR - 4}Q${FOOT} ${FLOOR + 1} ${FOOT - 5} ${FLOOR + 1.5}Q0 ${FLOOR + 5} ${-FOOT + 5} ${FLOOR + 1.5}Q${-FOOT} ${FLOOR + 1} ${-FOOT} ${FLOOR - 4}Z`}
                  fill="url(#glass-foot)"
                />
                <path
                  d={`M${-RIM} ${TOP}A${RIM} 5.5 0 0 0 ${RIM} ${TOP}L${FOOT} ${FLOOR - 4}Q${FOOT} ${FLOOR + 1} ${FOOT - 5} ${FLOOR + 1.5}Q0 ${FLOOR + 5} ${-FOOT + 5} ${FLOOR + 1.5}Q${-FOOT} ${FLOOR + 1} ${-FOOT} ${FLOOR - 4}Z`}
                  fill="url(#glass-wall)"
                  stroke="#fff"
                  strokeOpacity="0.2"
                />
                <path
                  d={`M-24.5 ${TOP + 14}L-20.5 ${FLOOR - 20}`}
                  stroke="url(#glass-light)"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
                <path
                  d={`M23 ${TOP + 22}L21 ${TOP + 72}`}
                  stroke="url(#glass-light)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <path
                  d={`M${-RIM} ${TOP}A${RIM} 5.5 0 0 0 ${RIM} ${TOP}`}
                  fill="none"
                  stroke="#fff"
                  strokeOpacity="0.62"
                  strokeWidth="1.2"
                />
              </g>
              <text
                x={place(i)}
                y={FLOOR + 38}
                textAnchor="middle"
                fontSize="12"
                className="fill-muted-foreground font-mono"
              >
                {named(pitch * 2 ** (ups[i] / 12))}
              </text>
            </g>
          ))}
        </Drawing>
        {each.map((i) => (
          <div
            key={i}
            data-glass={i}
            role="slider"
            data-sound="none"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label={`Glass ${i + 1}. Enter plays it.`}
            aria-valuemin={0}
            aria-valuemax={NOTES}
            aria-valuenow={ups[i]}
            aria-valuetext={named(pitch * 2 ** (ups[i] / 12))}
            className="pointer-events-auto absolute cursor-pointer touch-none rounded-2xl focus-visible:halo"
            style={{
              left: place(i) - GAP / 2 + 2,
              top: TOP - 12,
              width: GAP - 4,
              height: FLOOR - TOP + 26,
            }}
            onKeyDown={(e) => {
              const by = {
                ArrowUp: 1,
                ArrowRight: 1,
                ArrowDown: -1,
                ArrowLeft: -1,
              }[e.key];
              if (by) tune(i, ups[i] + by);
              else if ((e.key === "Enter" || e.key === " ") && !e.repeat)
                ring(i);
              else if (e.key !== " ") return;
              e.preventDefault();
            }}
            onPointerDown={(e) => {
              if (e.button || drag.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              const { x, y } = locate(e);
              drag.current = {
                pointer: e.pointerId,
                glass: i,
                x,
                y,
                up: ups[i],
                way: "none",
              };
              ring(i);
            }}
            onPointerMove={(e) => {
              const from = drag.current;
              if (from?.pointer !== e.pointerId) return;
              // Let go of where the page couldn't see it.
              if (!e.buttons) {
                drag.current = null;
                return;
              }
              const { x, y } = locate(e);
              if (from.way === "none") {
                const [dx, dy] = [Math.abs(x - from.x), Math.abs(y - from.y)];
                if (Math.max(dx, dy) < 5) return;
                from.way = dy > dx ? "tune" : "strum";
              }
              if (from.way === "tune") {
                tune(i, from.up + Math.round((y - from.y) / STEP));
                return;
              }
              const over = Math.round(x / GAP + 2.5);
              if (over === from.glass || over < 0 || over > 5) return;
              from.glass = over;
              ring(over);
            }}
            onPointerUp={(e) => {
              const from = drag.current;
              if (from?.pointer !== e.pointerId) return;
              drag.current = null;
              // Heard as it is now, after it's been tuned.
              if (from.way === "tune") ring(i, 0.8);
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          />
        ))}
      </Inner>
    </div>
  );
}
