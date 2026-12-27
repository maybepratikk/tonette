"use client";

import { useEffect, useRef, useState } from "react";
import { covers } from "@/components/playground/cd-covers";
import styles from "@/components/playground/cds.module.css";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import {
  Inner,
  note,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import { sound } from "@/lib/site/playground";
import { cn } from "@/lib/utils";

const LAST = covers.length - 1;
// How far apart they stand, and where the first one's spine is.
const GAP = 54;
const FIRST = -(LAST * GAP + 112) / 2;
// A case, in the scene's pixels. The stylesheet has the same.
const CASE = 178;
const TURNED = 56;
// How far the disc comes out, and how fast it turns, in degrees a second.
const OUT = 92;
const SPEED = 420;

interface Pose {
  x: number;
  y: number;
  z: number;
  turn: number;
}

/** Where each case wants to be, with one pointed at or one taken out. */
function pose(i: number, at: number | null, open: number | null): Pose {
  if (open !== null) {
    if (i === open) return { x: -(CASE + OUT) / 2, y: 0, z: 110, turn: 0 };
    // The rest close up on both sides of it.
    const x = i < open ? -304 + i * 14 : 176 + (i - open - 1) * 14;
    return { x, y: 0, z: -30, turn: 74 };
  }
  const slot = FIRST + i * GAP;
  if (at === null) return { x: slot, y: 0, z: 0, turn: TURNED };
  if (i === at) return { x: slot - 46, y: -12, z: 46, turn: 20 };
  // Its neighbours lean away a little more the closer they are.
  const near = Math.max(0, 3 - Math.abs(i - at));
  return {
    x: slot + (i > at ? 60 : -46),
    y: 0,
    z: 0,
    turn: TURNED + (i > at ? near : -near) * 2,
  };
}

const makeSprings = () =>
  covers.map(() => ({
    x: new Spring(0, 0.38, 0.88),
    y: new Spring(0, 0.34, 0.8),
    z: new Spring(0, 0.38, 0.95),
    turn: new Spring(TURNED, 0.4, 0.86),
    out: new Spring(0, 0.5, 0.9),
    speed: new Spring(0, 1.4, 1),
    angle: 0,
  }));

export function Cds() {
  const { box, inner, locate } = useStage(560);
  const [at, setAt] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const springs = useRef<ReturnType<typeof makeSprings>>(null);
  const cases = useRef<(HTMLDivElement | null)[]>([]);
  const discs = useRef<(HTMLDivElement | null)[]>([]);
  const prints = useRef<(HTMLDivElement | null)[]>([]);
  const press = useRef<{ x: number; at: number | null } | null>(null);

  const wake = useLoop(box, (seconds) => {
    let moving = false;
    springs.current?.forEach((spring, i) => {
      const { x, y, z, turn, out, speed } = spring;
      // The case is out before the disc leaves it, and the disc is back in
      // before the case goes.
      const steps = [x, y, z, turn, out, speed].map((s) => s.step(seconds));
      if (steps.some(Boolean) || speed.value > 0) moving = true;
      spring.angle = (spring.angle + speed.value * seconds) % 360;
      cases.current[i]!.style.transform =
        `translate3d(${x.value}px, ${y.value}px, ${z.value}px) rotateY(${turn.value}deg)`;
      const disc = discs.current[i]!;
      disc.style.visibility = out.value > 0.5 ? "visible" : "hidden";
      disc.style.transform = `translate3d(${out.value}px, 0, -5px)`;
      prints.current[i]!.style.transform = `rotate(${spring.angle}deg)`;
    });
    return moving;
  });

  useEffect(() => {
    const first = !springs.current;
    springs.current ??= makeSprings();
    const still = isStill();
    springs.current.forEach((spring, i) => {
      const to = pose(i, at, open);
      const isOpen = open === i;
      for (const key of ["x", "y", "z", "turn"] as const)
        if (first || still) spring[key].jump(to[key]);
        else spring[key].target = to[key];
      spring.speed.response = isOpen ? 1.4 : 0.5;
      spring.speed.target = isOpen && !still ? SPEED : 0;
      if (still) spring.out.jump(isOpen ? OUT : 0);
      else spring.out.target = isOpen ? OUT : 0;
    });
    wake.current();
  }, [at, open, wake]);

  /** The case under a pointer, by where it stands rather than where it is. */
  const under = ({ x, y }: { x: number; y: number }) => {
    if (Math.abs(y) > 112) return null;
    if (open !== null) {
      if (Math.abs(x) < 158) return open;
      if (x < 0)
        return open > 0
          ? Math.min(Math.max(Math.round((x + 304) / 14), 0), open - 1)
          : null;
      return open < LAST
        ? Math.min(open + 1 + Math.max(Math.round((x - 200) / 14), 0), LAST)
        : null;
    }
    const slot = (x - FIRST - 24) / GAP;
    return slot < -1.2 || slot > LAST + 1.4
      ? null
      : Math.min(Math.max(Math.round(slot), 0), LAST);
  };

  const point = (next: number | null) => {
    if (next === at) return;
    setAt(next);
    if (next !== null && open === null)
      sound("cds", "flick", { up: note(next), at: (next - LAST / 2) / LAST });
  };

  const toggle = (i: number) => {
    const closing = open === i;
    setAt(i);
    setOpen(closing ? null : i);
    sound("cds", "open", { up: closing ? -4 : 0 });
    if (!closing) sound("cds", "spin");
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="CDs. The arrow keys go through them, and Enter plays one."
      className={cn(sceneClass, "cursor-pointer touch-pan-y")}
      onPointerDown={(e) => {
        if (e.button) return;
        const found = under(locate(e));
        press.current = { x: e.clientX, at: found };
        if (e.pointerType !== "mouse") point(found);
      }}
      onPointerMove={(e) => point(under(locate(e)))}
      onPointerLeave={() => {
        press.current = null;
        point(null);
      }}
      onPointerUp={(e) => {
        const from = press.current;
        press.current = null;
        // Riffled with a finger, it only lets go.
        if (!from || Math.abs(e.clientX - from.x) > 8) return;
        if (from.at !== null) toggle(from.at);
        else if (open !== null) toggle(open);
      }}
    >
      <Inner ref={inner} className={styles.stage}>
        <div className={styles.floor} />
        {covers.map(({ title, ground, ink, art }, i) => (
          <div
            key={title}
            ref={(el) => {
              cases.current[i] = el;
            }}
            className={styles.case}
          >
            <div
              ref={(el) => {
                discs.current[i] = el;
              }}
              className={styles.disc}
            >
              <div
                ref={(el) => {
                  prints.current[i] = el;
                }}
                className={styles.print}
                style={{ background: ground, color: ink }}
              >
                <svg viewBox="0 0 150 150" fill="currentColor">
                  <circle
                    cx="75"
                    cy="75"
                    r="66"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <text x="75" y="38" textAnchor="middle" fontSize="9">
                    {title}
                  </text>
                  <rect x="60" y="112" width="30" height="1.5" />
                  <rect x="66" y="117" width="18" height="1.5" />
                </svg>
              </div>
              <div className={styles.shine} />
              <div className={styles.hub} />
            </div>
            <div className={styles.back} />
            <div
              className={styles.spine}
              style={{ background: ground, color: ink }}
            >
              <span>{title}</span>
            </div>
            <div className={styles.top} />
            <div className={styles.front}>
              <div className={styles.hinge} />
              <svg
                viewBox="0 0 160 160"
                className={styles.cover}
                style={{ background: ground }}
              >
                {art}
                <text x="10" y="17" fontSize="8.5" fill={ink}>
                  {title}
                </text>
              </svg>
              <div className={styles.plastic} />
              <button
                type="button"
                data-sound="none"
                tabIndex={i === (at ?? open ?? 0) ? 0 : -1}
                aria-label={title}
                aria-pressed={open === i}
                onClick={(e) => {
                  // The scene answers to the pointer; this is the keyboard.
                  if (e.detail === 0) toggle(i);
                }}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) point(i);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && open !== null) toggle(open);
                  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                  if (!by) return;
                  e.preventDefault();
                  const next = i + by;
                  if (next < 0 || next > LAST) return;
                  if (open !== null) setOpen(null);
                  cases.current[next]
                    ?.querySelector("button")
                    ?.focus({ preventScroll: true });
                }}
                className={cn(styles.button, "focus-visible:halo")}
              />
            </div>
          </div>
        ))}
      </Inner>
    </div>
  );
}
