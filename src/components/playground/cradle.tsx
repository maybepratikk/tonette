"use client";

import { useRef } from "react";
import { steel, timber } from "@/components/playground/colours";
import { isStill, useLoop } from "@/components/playground/loop";
import {
  Drawing,
  Inner,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import { sound } from "@/lib/site/playground";
import { cn } from "@/lib/utils";

const BALLS = 5;
const R = 25;
const LONG = 176;
const TOP = -118;
const REST = TOP + LONG;
const BASE = 104;
// How fast it swings, and how slowly it stops.
const PULL = 30;
const DRAG = 0.05;
const KEEP = 0.985;
const MOST = 0.95;
// The hardest they meet, for how loud that is.
const HARD = 5.2;

const each = [...Array(BALLS).keys()];
const hang = (i: number) => (i - (BALLS - 1) / 2) * (R * 2 + 0.05);

const makeSwing = () => ({
  angle: Array<number>(BALLS).fill(0),
  speed: Array<number>(BALLS).fill(0),
  held: null as { ball: number; pointer: number; from: number } | null,
  moved: false,
  heard: 0,
});

export function Cradle() {
  const { box, inner, locate } = useStage();
  const swing = useRef(makeSwing());
  const strings = useRef<(SVGGElement | null)[]>([]);
  const balls = useRef<(SVGGElement | null)[]>([]);
  const grips = useRef<(HTMLButtonElement | null)[]>([]);
  const shades = useRef<(SVGEllipseElement | null)[]>([]);

  function move(dt: number, now: number) {
    const { angle, speed, held } = swing.current;
    let hit = 0;
    let where = 0;
    each.forEach((i) => {
      // The ones beyond the one in your hand come along with it.
      if (held && isWith(i, held.ball)) return;
      speed[i] += (-PULL * Math.sin(angle[i]) - DRAG * speed[i]) * dt;
      angle[i] += speed[i] * dt;
    });
    // Each passes all it has to the next, one after the other.
    for (let pass = 0; pass < BALLS; pass++)
      for (let i = 0; i < BALLS - 1; i++) {
        const a = hang(i) + LONG * Math.sin(angle[i]);
        const b = hang(i + 1) + LONG * Math.sin(angle[i + 1]);
        const over = 2 * R - (b - a);
        if (over < 0) continue;
        const [heldA, heldB] = [i, i + 1].map(
          (n) => !!held && isWith(n, held.ball),
        );
        const closing = speed[i] - speed[i + 1];
        const half = over / LONG / (heldA || heldB ? 1 : 2);
        if (!heldA) angle[i] -= half;
        if (!heldB) angle[i + 1] += half;
        if (closing <= 0) continue;
        const middle = (speed[i] + speed[i + 1]) / 2;
        speed[i] = heldA ? 0 : middle - (closing / 2) * KEEP;
        speed[i + 1] = heldB ? 0 : middle + (closing / 2) * KEEP;
        if (closing > hit) [hit, where] = [closing, (a + b) / 2];
      }
    if (hit > 0.09 && now - swing.current.heard > 70) {
      swing.current.heard = now;
      sound("cradle", "clack", {
        force: Math.min(hit / HARD, 1) ** 1.2,
        at: where / 140,
      });
    }
  }

  /** Whether a ball goes with the one that's held: the ones on its outside. */
  const isWith = (i: number, ball: number) =>
    swing.current.angle[ball] < 0 ? i <= ball : i >= ball;

  const wake = useLoop(box, (seconds, now) => {
    const { angle, speed, held } = swing.current;
    const count = Math.max(1, Math.round(seconds * 480));
    for (let i = 0; i < count; i++) move(seconds / count, now);
    each.forEach((i) => {
      strings.current[i]!.setAttribute(
        "transform",
        `rotate(${(-angle[i] * 180) / Math.PI} ${hang(i)} ${TOP})`,
      );
      const x = hang(i) + LONG * Math.sin(angle[i]);
      const high = LONG * (1 - Math.cos(angle[i]));
      // The light on it doesn't swing with it.
      balls.current[i]!.setAttribute(
        "transform",
        `rotate(${(angle[i] * 180) / Math.PI})`,
      );
      grips.current[i]!.style.translate = `${x - hang(i)}px ${-high}px`;
      const shade = shades.current[i]!;
      shade.setAttribute("cx", `${x + high * 0.2}`);
      shade.setAttribute("rx", `${R + high * 0.3}`);
      shade.setAttribute(
        "opacity",
        `${Math.abs(x) > 172 ? 0 : 0.85 / (1 + high * 0.03)}`,
      );
    });
    const most = Math.max(
      ...each.map((i) => Math.abs(speed[i]) + Math.abs(angle[i]) * 5),
    );
    return !!held || most > 0.012;
  });

  /** Swings a ball out, with those on its outside, to come back by itself. */
  const push = (ball: number) => {
    const { angle, speed } = swing.current;
    const way = ball < BALLS / 2 ? -1 : 1;
    const far = isStill() ? 0.25 : 0.62;
    each.forEach((i) => {
      if (way < 0 ? i > ball : i < ball) return;
      speed[i] = way * Math.sqrt(2 * PULL * (1 - Math.cos(far)));
      angle[i] = way * 0.004;
    });
    sound("cradle", "pull", { at: (way * 0.4 * (BALLS - 1)) / 4 });
    wake.current();
  };

  const onMove = (e: React.PointerEvent) => {
    const now = swing.current;
    if (now.held?.pointer !== e.pointerId) return;
    // Let go of where the page couldn't see it.
    if (!e.buttons) return onUp(e);
    const { x } = locate(e);
    const ball = now.held.ball;
    if (Math.abs(x - now.held.from) > 4) {
      if (!now.moved) sound("cradle", "pull", { at: x / 200 });
      now.moved = true;
    }
    if (!now.moved) return;
    const lean = (x - hang(ball)) / LONG;
    const to = Math.asin(Math.min(Math.max(lean, -0.8), 0.8));
    const angle = Math.min(Math.max(to, -MOST), MOST);
    each.forEach((i) => {
      if (angle < 0 ? i > ball : i < ball) return;
      now.angle[i] = angle;
      now.speed[i] = 0;
    });
    wake.current();
  };
  const onUp = (e: React.PointerEvent) => {
    const now = swing.current;
    if (now.held?.pointer !== e.pointerId) return;
    const { ball } = now.held;
    now.held = null;
    if (!now.moved && e.type === "pointerup") push(ball);
    wake.current();
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="Newton’s cradle"
      className={sceneClass}
    >
      <Inner ref={inner}>
        <Drawing>
          <defs>
            <radialGradient id="cradle-ball" cx="0.36" cy="0.27" r="0.8">
              <stop stopColor="#fff" />
              <stop offset="0.16" stopColor={steel.light} />
              <stop offset="0.42" stopColor={steel.bright} />
              <stop offset="0.62" stopColor={steel.mid} />
              <stop offset="0.82" stopColor={steel.low} />
              <stop offset="1" stopColor="#3b3d41" />
            </radialGradient>
            <linearGradient id="cradle-below" y2="1" x2="0">
              <stop stopColor={steel.dark} stopOpacity="0.95" />
              <stop offset="0.45" stopColor={steel.low} stopOpacity="0.65" />
              <stop offset="1" stopColor={timber.mid} stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id="cradle-tube" x2="1" y2="0">
              <stop stopColor={steel.low} />
              <stop offset="0.28" stopColor={steel.light} />
              <stop offset="0.5" stopColor={steel.mid} />
              <stop offset="0.8" stopColor={steel.dark} />
              <stop offset="1" stopColor={steel.low} />
            </linearGradient>
            <linearGradient id="cradle-rail" x2="0" y2="1">
              <stop stopColor={steel.low} />
              <stop offset="0.28" stopColor={steel.light} />
              <stop offset="0.5" stopColor={steel.mid} />
              <stop offset="0.8" stopColor={steel.dark} />
              <stop offset="1" stopColor={steel.low} />
            </linearGradient>
            <linearGradient id="cradle-top" x2="0" y2="1">
              <stop stopColor={timber.dark} />
              <stop offset="1" stopColor={timber.low} />
            </linearGradient>
            <linearGradient id="cradle-front" x2="0" y2="1">
              <stop stopColor={timber.mid} />
              <stop offset="0.12" stopColor={timber.low} />
              <stop offset="1" stopColor="#452a18" />
            </linearGradient>
            <radialGradient id="cradle-shade">
              <stop stopColor="#000" stopOpacity="0.75" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <clipPath id="cradle-round">
              <circle r={R} />
            </clipPath>
          </defs>

          <ellipse cy="148" rx="225" ry="15" fill="url(#cradle-shade)" />
          {/* The back of the frame, further away. */}
          <g opacity="0.55">
            <path
              d={`M-150 ${BASE - 6}V-122Q-150-132-140-132H140Q150-132 150-122V${BASE - 6}`}
              fill="none"
              stroke={steel.low}
              strokeWidth="5"
            />
          </g>
          <path
            d={`M-166 ${BASE - 10}H166L184 ${BASE + 16}H-184Z`}
            fill="url(#cradle-top)"
          />
          {[0.18, 0.42, 0.7].map((t) => (
            <path
              key={t}
              d={`M${-166 - 18 * t} ${BASE - 10 + 26 * t}Q0 ${BASE - 13 + 26 * t} ${166 + 18 * t} ${BASE - 10 + 26 * t}`}
              fill="none"
              stroke={timber.dark}
              strokeOpacity="0.8"
            />
          ))}
          {each.map((i) => (
            <ellipse
              key={i}
              ref={(el) => {
                shades.current[i] = el;
              }}
              cx={hang(i)}
              cy={BASE + 4}
              rx={R}
              ry="7"
              fill="url(#cradle-shade)"
            />
          ))}
          <path
            d={`M-184 ${BASE + 16}H184V${BASE + 33}Q184 ${BASE + 40} 177 ${BASE + 40}H-177Q-184 ${BASE + 40}-184 ${BASE + 33}Z`}
            fill="url(#cradle-front)"
          />

          {each.map((i) => (
            <g
              key={i}
              ref={(el) => {
                strings.current[i] = el;
              }}
            >
              <path
                d={`M${hang(i) - 5}-132L${hang(i)} ${REST - R - 4}L${hang(i) + 2} ${TOP}`}
                fill="none"
                stroke={steel.bright}
                strokeOpacity="0.75"
                strokeWidth="0.9"
              />
              <g transform={`translate(${hang(i)} ${REST})`}>
                <rect
                  x="-3"
                  y={-R - 5}
                  width="6"
                  height="7"
                  rx="1.5"
                  fill={steel.mid}
                />
                <g
                  ref={(el) => {
                    balls.current[i] = el;
                  }}
                  clipPath="url(#cradle-round)"
                >
                  <circle r={R} fill="url(#cradle-ball)" />
                  {/* What a polished ball shows: the table below, and the
                      window it's lit from. */}
                  <path
                    d={`M${-R} 5Q0 13 ${R} 5V${R}H${-R}Z`}
                    fill="url(#cradle-below)"
                  />
                  <path
                    d="M-15-13Q-9-19-1-19.5L-2-10Q-8-9.5-13-5.5Z"
                    fill="#fff"
                    opacity="0.92"
                  />
                  <path
                    d={`M${-R + 3} 13A${R - 1} ${R - 1} 0 0 0 ${R - 3} 13A${R} ${R - 4} 0 0 1 ${-R + 3} 13Z`}
                    fill={timber.light}
                    opacity="0.55"
                  />
                </g>
              </g>
            </g>
          ))}

          {/* The front of the frame. */}
          <rect
            x="-165.5"
            y="-112"
            width="7"
            height={BASE + 120}
            fill="url(#cradle-tube)"
          />
          <rect
            x="158.5"
            y="-112"
            width="7"
            height={BASE + 120}
            fill="url(#cradle-tube)"
          />
          <rect
            x="-165.5"
            y={TOP - 3.5}
            width="331"
            height="7"
            rx="3.5"
            fill="url(#cradle-rail)"
          />
          {[-162, 162].map((x) => (
            <g key={x}>
              <circle cx={x} cy={TOP} r="5" fill={steel.mid} />
              <ellipse cx={x} cy={BASE + 8} rx="7" ry="2.5" fill={steel.dark} />
              <rect
                x={x - 6}
                y={BASE + 2}
                width="12"
                height="6"
                rx="2"
                fill="url(#cradle-tube)"
              />
            </g>
          ))}
        </Drawing>
        {each.map((i) => (
          <button
            key={i}
            type="button"
            data-sound="none"
            ref={(el) => {
              grips.current[i] = el;
            }}
            aria-label={`Swing ball ${i + 1}`}
            className={cn(
              "pointer-events-auto absolute cursor-grab touch-none rounded-full focus-visible:halo active:cursor-grabbing",
            )}
            style={{
              left: hang(i) - R,
              top: REST - R - 6,
              width: R * 2,
              height: R * 2 + 12,
            }}
            onClick={(e) => {
              if (e.detail === 0) push(i);
            }}
            onPointerDown={(e) => {
              if (e.button || swing.current.held) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              swing.current.held = {
                ball: i,
                pointer: e.pointerId,
                from: locate(e).x,
              };
              swing.current.moved = false;
            }}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
        ))}
      </Inner>
    </div>
  );
}
