"use client";

import { useEffect, useRef, useState } from "react";
import { paint, steel } from "@/components/playground/colours";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import styles from "@/components/playground/safe.module.css";
import {
  Drawing,
  Inner,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import { sound } from "@/lib/site/playground";
import { cn } from "@/lib/utils";

const MARKS = 100;
const MARK = 360 / MARKS;
const DIAL = { x: -34, y: 0 };
// Right, left, and right again.
const WAYS = [1, -1, 1];

const marks = [...Array(MARKS).keys()];

/** A number far enough on that you turn for it, and within one time round. */
const further = (from: number, way: number) =>
  from + way * (14 + Math.floor(Math.random() * 52));

const round = (value: number) => ((value % MARKS) + MARKS) % MARKS;

export function Safe() {
  const { box, inner, locate } = useStage();
  const [found, setFound] = useState(0);
  const [open, setOpen] = useState(false);
  const [number, setNumber] = useState(0);
  const dial = useRef<SVGGElement>(null);
  const handle = useRef<SVGGElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLDivElement>(null);
  const live = useRef({
    /** How many marks it has been turned, to the right. */
    turned: 0,
    speed: 0,
    /** The mark that clunks next, once there is one. */
    goal: null as number | null,
    found: 0,
    open: false,
    heard: 0,
    /** Seconds from the handle's turn to the door. */
    wait: 0,
    drag: null as { pointer: number; angle: number; time: number } | null,
  });
  const lever = useRef(new Spring(0, 0.35, 0.8));
  const swing = useRef(new Spring(0, 0.9, 0.9));

  /** Turns the dial, with a tick for each mark that goes by. */
  const turnTo = (next: number) => {
    const now = live.current;
    const before = Math.floor(now.turned + 0.5);
    const after = Math.floor(next + 0.5);
    now.turned = next;
    if (before === after) return;
    const way = Math.sign(after - before);
    const time = performance.now();
    if (!now.open) {
      now.goal ??= further(0, WAYS[0]);
      const passed =
        way === WAYS[now.found] &&
        (now.goal - before) * way > 0 &&
        (after - now.goal) * way >= 0;
      if (passed) {
        now.found += 1;
        setFound(now.found);
        sound("safe", "clunk", { up: now.found * 1.5 - 1.5, at: -0.1 });
        now.heard = time;
        now.speed = 0;
        now.turned = now.goal;
        if (now.found === WAYS.length) {
          now.open = true;
          now.goal = null;
          now.drag = null;
          lever.current.target = 90;
          now.wait = 0.42;
        } else now.goal = further(now.goal, WAYS[now.found]);
      }
    }
    // Faster than this they'd only be a buzz.
    if (time - now.heard > 24) {
      now.heard = time;
      sound("safe", "tick", {
        up: after % 10 ? 0 : 3,
        force: after % 10 ? 0.75 : 1,
        at: -0.1,
      });
    }
    setNumber(round(-Math.floor(now.turned + 0.5)));
  };

  const wake = useLoop(box, (seconds) => {
    const now = live.current;
    if (!now.drag && now.speed) {
      now.speed *= Math.exp(-3.4 * seconds);
      if (Math.abs(now.speed) < 1.5) now.speed = 0;
      turnTo(now.turned + now.speed * seconds);
    }
    if (now.wait > 0) {
      now.wait -= seconds;
      if (now.wait <= 0) {
        setOpen(true);
        swing.current.target = 104;
        sound("safe", "open", { at: -0.3 });
      }
    }
    if (isStill()) {
      lever.current.jump(lever.current.target);
      swing.current.jump(swing.current.target);
    }
    const moving = [
      lever.current.step(seconds),
      swing.current.step(seconds),
      now.speed !== 0,
      now.drag !== null,
      now.wait > 0,
    ].some(Boolean);
    dial.current!.setAttribute(
      "transform",
      `translate(${DIAL.x} ${DIAL.y}) rotate(${now.turned * MARK})`,
    );
    handle.current!.setAttribute(
      "transform",
      `translate(104 0) rotate(${lever.current.value})`,
    );
    door.current!.style.transform = `rotateY(${-swing.current.value}deg)`;
    const ajar = swing.current.value > 0.5 ? "visible" : "hidden";
    inside.current!.style.visibility = ajar;
    edge.current!.style.visibility = ajar;
    return moving;
  });
  useEffect(() => wake.current(), [wake]);

  const wasOpen = useRef(false);
  const close = () => {
    const now = live.current;
    if (!now.open || !open) return;
    now.open = false;
    now.found = 0;
    now.goal = further(Math.floor(now.turned + 0.5), WAYS[0]);
    setOpen(false);
    setFound(0);
    swing.current.target = 0;
    lever.current.target = 0;
    sound("safe", "clunk", { up: -5 });
    wake.current();
  };

  const angleAt = (e: React.PointerEvent) => {
    const { x, y } = locate(e);
    return (Math.atan2(y - DIAL.y, x - DIAL.x) * 180) / Math.PI;
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="A safe"
      className={cn(sceneClass, open && "cursor-pointer")}
      onPointerDownCapture={() => {
        wasOpen.current = live.current.open;
      }}
      // Not by letting go of the dial that has just opened it.
      onClick={() => wasOpen.current && close()}
    >
      <Inner ref={inner} className={styles.stage}>
        <Drawing>
          <defs>
            <linearGradient id="safe-body" x2="0.5" y2="1">
              <stop stopColor="#46514c" />
              <stop offset="1" stopColor="#252c29" />
            </linearGradient>
            <linearGradient id="safe-door" x2="0.6" y2="1">
              <stop stopColor="#5d6b64" />
              <stop offset="0.5" stopColor="#47534d" />
              <stop offset="1" stopColor="#39433e" />
            </linearGradient>
            <linearGradient id="safe-steel" x2="1" y2="1">
              <stop stopColor={steel.light} />
              <stop offset="0.35" stopColor={steel.bright} />
              <stop offset="0.7" stopColor={steel.mid} />
              <stop offset="1" stopColor={steel.low} />
            </linearGradient>
            <linearGradient id="safe-dial" x2="0.7" y2="1">
              <stop stopColor="#3a3b3d" />
              <stop offset="1" stopColor="#1a1a1b" />
            </linearGradient>
            <radialGradient id="safe-under">
              <stop stopColor="#000" stopOpacity="0.6" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cy="160" rx="230" ry="16" fill="url(#safe-under)" />
          <rect
            x="-176"
            y="-158"
            width="352"
            height="312"
            rx="20"
            fill="url(#safe-body)"
          />
          <rect
            x="-175"
            y="-157"
            width="350"
            height="310"
            rx="19"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.14"
          />
          <rect x="-150" y="152" width="40" height="9" rx="3" fill="#1b201e" />
          <rect x="110" y="152" width="40" height="9" rx="3" fill="#1b201e" />
        </Drawing>

        <div ref={inside} className={styles.inside}>
          <svg viewBox="-150 -130 300 260">
            <defs>
              <linearGradient id="safe-gold" x2="0.2" y2="1">
                <stop stopColor="#f3d58b" />
                <stop offset="0.5" stopColor="#d9a441" />
                <stop offset="1" stopColor="#a97526" />
              </linearGradient>
              <radialGradient id="safe-lamp" cx="0.5" cy="0" r="1">
                <stop stopColor="#fbe7bd" stopOpacity="0.4" />
                <stop offset="1" stopColor="#fbe7bd" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect
              x="-150"
              y="-130"
              width="300"
              height="260"
              rx="8"
              fill="#17120f"
            />
            <path d="M-150-130H150L118-104H-118Z" fill="#241c17" />
            <path d="M-150 130H150L118 100H-118Z" fill="#3b2c22" />
            <path d="M-150-130L-118-104V100L-150 130Z" fill="#1e1713" />
            <path d="M150-130L118-104V100L150 130Z" fill="#2c221b" />
            <rect x="-118" y="-104" width="236" height="204" fill="#2a201a" />
            <rect
              x="-134"
              y="-6"
              width="268"
              height="7"
              rx="1"
              fill="#6f747a"
            />
            <rect x="-134" y="-6" width="268" height="1.5" fill="#c9ccd0" />
            {[
              [-52, 92],
              [0, 92],
              [52, 92],
              [-26, 70],
              [26, 70],
              [0, 48],
            ].map(([x, y]) => (
              <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
                <path d="M-18-10H18L24 12H-24Z" fill="url(#safe-gold)" />
                <path d="M-18-10H18L19-7H-19Z" fill="#fbeab9" />
                <rect
                  x="-9"
                  y="-1"
                  width="18"
                  height="6"
                  rx="1"
                  fill="#8f6120"
                  opacity="0.5"
                />
              </g>
            ))}
            <g transform="translate(-62 -8)">
              <rect
                x="-34"
                y="-46"
                width="68"
                height="46"
                rx="2"
                fill={paint.sea}
              />
              <rect
                x="-34"
                y="-46"
                width="68"
                height="9"
                rx="2"
                fill={paint.sky}
              />
              <rect x="-6" y="-46" width="12" height="46" fill={paint.night} />
              <circle cy="-22" r="5" fill="url(#safe-gold)" />
            </g>
            <g transform="translate(52 -8)">
              <rect
                x="-20"
                y="-9"
                width="58"
                height="9"
                rx="1.5"
                fill={paint.clay}
              />
              <rect
                x="-16"
                y="-17"
                width="50"
                height="8"
                rx="1.5"
                fill={paint.cream}
              />
              <rect
                x="-22"
                y="-27"
                width="54"
                height="10"
                rx="1.5"
                fill={paint.moss}
              />
            </g>
            <rect
              x="-118"
              y="-104"
              width="236"
              height="204"
              fill="url(#safe-lamp)"
            />
          </svg>
        </div>

        <div ref={door} className={styles.door}>
          <svg viewBox="-154 -134 308 268">
            <rect
              x="-154"
              y="-134"
              width="308"
              height="268"
              rx="11"
              fill="#1c2220"
            />
            <rect
              x="-151"
              y="-131"
              width="302"
              height="262"
              rx="9"
              fill="url(#safe-door)"
            />
            <rect
              x="-150.5"
              y="-130.5"
              width="301"
              height="261"
              rx="8.5"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.2"
            />
            <rect
              x="-137"
              y="-117"
              width="274"
              height="234"
              rx="4"
              fill="none"
              stroke="#1f2623"
              strokeWidth="1.5"
            />
            <rect
              x="-136"
              y="-116"
              width="274"
              height="234"
              rx="4"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.08"
            />

            <circle
              cx={DIAL.x + 3}
              cy={DIAL.y + 7}
              r="96"
              fill="url(#safe-under)"
              opacity="0.9"
            />
            <circle cx={DIAL.x} cy={DIAL.y} r="91" fill="url(#safe-steel)" />
            <circle cx={DIAL.x} cy={DIAL.y} r="86.5" fill="#101011" />
            <g
              ref={dial}
              transform={`translate(${DIAL.x} ${DIAL.y})`}
              fill={steel.light}
              stroke={steel.light}
            >
              {marks.map((i) => (
                <line
                  key={i}
                  y1="-82"
                  y2={i % 10 === 0 ? -68 : i % 5 === 0 ? -72 : -76}
                  strokeWidth={i % 10 === 0 ? 1.6 : 0.9}
                  transform={`rotate(${i * MARK})`}
                />
              ))}
              {marks
                .filter((i) => i % 10 === 0)
                .map((i) => (
                  <text
                    key={i}
                    y="-54"
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="475"
                    stroke="none"
                    transform={`rotate(${i * MARK})`}
                  >
                    {i}
                  </text>
                ))}
              {/* The grip, cut like a coin's edge. */}
              <g stroke="none">
                {marks
                  .filter((i) => i % 4 === 0)
                  .map((i) => (
                    <rect
                      key={i}
                      x="-2.4"
                      y="-43"
                      width="4.8"
                      height="8"
                      rx="2"
                      fill="#6b6e73"
                      transform={`rotate(${i * MARK})`}
                    />
                  ))}
              </g>
            </g>
            {/* The light on it stays put while it turns. */}
            <circle cx={DIAL.x} cy={DIAL.y} r="38" fill="url(#safe-steel)" />
            <foreignObject
              x={DIAL.x - 35}
              y={DIAL.y - 35}
              width="70"
              height="70"
            >
              <div className={styles.knob} />
            </foreignObject>
            <path
              d={`M${DIAL.x - 86.5} ${DIAL.y}A86.5 86.5 0 0 1 ${DIAL.x + 40} ${DIAL.y - 76.7}L${DIAL.x - 30} ${DIAL.y - 20}Z`}
              fill="#fff"
              opacity="0.035"
            />
            <path
              d={`M${DIAL.x - 6} ${DIAL.y - 100}H${DIAL.x + 6}L${DIAL.x} ${DIAL.y - 87}Z`}
              fill={paint.clay}
            />

            {/* Three pins, in as they're found. */}
            {WAYS.map((way, i) => (
              <g key={i} transform={`translate(${104 + (i - 1) * 16} -92)`}>
                <circle r="5.5" fill="#161a18" />
                <circle
                  r="4"
                  fill={i < found ? paint.ochre : "#39423e"}
                  className="transition-[fill] duration-150 ease-out"
                />
              </g>
            ))}

            <circle cx="106" cy="5" r="25" fill="url(#safe-under)" />
            <circle cx="104" r="20" fill="url(#safe-steel)" />
            <g ref={handle} transform="translate(104 0)">
              <rect
                x="-7"
                y="-46"
                width="14"
                height="92"
                rx="7"
                fill="url(#safe-steel)"
              />
              <rect
                x="-4.5"
                y="-42"
                width="3"
                height="84"
                rx="1.5"
                fill="#fff"
                opacity="0.5"
              />
              <circle r="9" fill={steel.mid} />
              <circle r="7.5" fill="url(#safe-steel)" />
            </g>
          </svg>
          <div ref={edge} className={styles.edge} />
          {/* Which way next, by the mark. */}
          <svg viewBox="-154 -134 308 268" className="absolute inset-0">
            {[-1, 1].map((way) => (
              <path
                key={way}
                d="M14 -101.5A103 103 0 0 1 40 -95M40 -95L33 -101.5M40 -95L31 -92"
                transform={`translate(${DIAL.x} 0) scale(${way} 1)`}
                fill="none"
                stroke={steel.light}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={cn(
                  "transition-opacity duration-150 ease-out",
                  way !== WAYS[found] && "opacity-15",
                )}
              />
            ))}
          </svg>
          <div
            role="slider"
            data-sound="none"
            tabIndex={0}
            aria-label="Dial"
            aria-valuemin={0}
            aria-valuemax={MARKS - 1}
            aria-valuenow={number}
            aria-valuetext={
              open
                ? "Open. Press Enter to close it."
                : `${number}, ${found} of 3 found, turn ${WAYS[found] === 1 ? "right" : "left"}`
            }
            className={cn(styles.grip, "focus-visible:halo")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") close();
              const by = {
                ArrowRight: 1,
                ArrowUp: 1,
                ArrowLeft: -1,
                ArrowDown: -1,
              }[e.key];
              if (by && !live.current.open)
                turnTo(Math.floor(live.current.turned + 0.5) + by);
              else if (!by && e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              wake.current();
            }}
            onPointerDown={(e) => {
              const now = live.current;
              if (e.button || now.open) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              now.speed = 0;
              now.drag = {
                pointer: e.pointerId,
                angle: angleAt(e),
                time: e.timeStamp,
              };
              wake.current();
            }}
            onPointerMove={(e) => {
              const now = live.current;
              if (now.drag?.pointer !== e.pointerId) return;
              // Let go of where the page couldn't see it.
              if (!e.buttons) {
                now.drag = null;
                return;
              }
              const angle = angleAt(e);
              const by = ((angle - now.drag.angle + 540) % 360) - 180;
              const time = Math.max(e.timeStamp - now.drag.time, 1) / 1000;
              now.speed = now.speed * 0.6 + (by / MARK / time) * 0.4;
              now.drag.angle = angle;
              now.drag.time = e.timeStamp;
              turnTo(now.turned + by / MARK);
            }}
            onPointerUp={(e) => {
              const now = live.current;
              // Held still before it's let go, it stays there.
              if (now.drag && e.timeStamp - now.drag.time > 60) now.speed = 0;
              now.speed = Math.min(Math.max(now.speed, -160), 160);
              now.drag = null;
              wake.current();
            }}
            onPointerCancel={() => {
              live.current.drag = null;
            }}
          />
        </div>
      </Inner>
    </div>
  );
}
