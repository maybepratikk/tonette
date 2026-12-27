"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { outlineAt } from "@/components/home/melted-name-shapes";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import { site } from "@/lib/site/site";
import { cn } from "@/lib/utils";
import styles from "./melted-name.module.css";

// The stickers are those of docs/images/hero.svg, with their own colours.
const HEART =
  "M100 176C60 146 22 116 22 74C22 44 44 26 66 26C82 26 94 34 100 46C106 34 118 26 134 26C156 26 178 44 178 74C178 116 140 146 100 176Z";

const TRACK = "M-49-59H49a59 59 0 0 1 0 118H-49a59 59 0 0 1 0-118Z";

/** The gap around a sticker, in the page's own colour. */
const gap = {
  stroke: "var(--background)",
  strokeWidth: 26,
  strokeLinejoin: "round",
  paintOrder: "stroke",
} as const;

const STICKERS = 4;

/** How long it stays after a tap, in ms. */
const STAY = 1800;

/** How long the letters wait for the stickers to go back in, in seconds. */
const WAIT = 0.2;

/** When it's nearly all out, in ms. */
const ALL_OUT = 600;

interface Placed {
  x: number;
  y: number;
  turn: number;
  /** Where it starts, on the letters. */
  from: string;
  /** Its place in the order they come in, from 0. They go the other way. */
  order: number;
}

function Sticker({
  x,
  y,
  turn,
  from,
  order,
  children,
}: Placed & { children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <g
        className={styles.sticker}
        style={
          {
            "--from": from,
            "--in": `${110 + order * 70}ms`,
            "--out": `${(STICKERS - 1 - order) * 40}ms`,
          } as CSSProperties
        }
      >
        <g transform="scale(0.09)">{children}</g>
      </g>
    </g>
  );
}

/** What's on a sticker, and how it is before the sticker is pressed. */
function Mark({
  before = "scale(0)",
  children,
}: {
  before?: string;
  children: ReactNode;
}) {
  return (
    <g className={styles.mark} style={{ "--before": before } as CSSProperties}>
      {children}
    </g>
  );
}

/**
 * The home page's title. It's plain text, until you point at it or tap it. The
 * drawing goes over it, so nothing around it moves.
 */
export function MeltedName() {
  const [out, setOut] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const letters = useRef<SVGPathElement>(null);
  const melted = useRef(new Spring(0));
  const wait = useRef(0);
  const wake = useLoop(title, (seconds) => {
    const spring = melted.current;
    wait.current -= seconds;
    // Until then it finishes the way it was going, so it never stops short.
    if (wait.current <= 0) {
      spring.target = out ? 1 : 0;
      // It swells a little too far, but comes to rest gently as the text.
      spring.response = out ? 0.38 : 0.34;
      spring.damping = out ? 0.76 : 1;
    }
    if (isStill()) spring.jump(out ? 1 : 0);
    const moving = spring.step(seconds, 0.006);
    const at = Math.max(0, spring.value);
    letters.current!.setAttribute("d", outlineAt(at));
    title.current!.toggleAttribute("data-melting", at > 0);
    return moving || wait.current > 0;
  });
  useEffect(() => wake.current(), [out, wake]);

  const since = useRef(0);
  const turn = (next: boolean) => {
    if (next) since.current = performance.now();
    // There's less to wait for when it goes back before it's all out.
    const ready = Math.min(1, (performance.now() - since.current) / ALL_OUT);
    wait.current = next ? 0 : WAIT * ready;
    title.current!.style.setProperty("--ready", ready.toFixed(2));
    setOut(next);
  };
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <h1
      ref={title}
      className={cn(
        "relative cursor-default text-title select-none",
        styles.name,
      )}
      data-out={out || undefined}
      onPointerEnter={(e) => e.pointerType !== "touch" && turn(true)}
      onPointerLeave={(e) => e.pointerType !== "touch" && turn(false)}
      // A finger can't point. A scroll that starts here never gets this far.
      onPointerUp={(e) => {
        if (e.pointerType !== "touch") return;
        clearTimeout(timer.current);
        turn(true);
        timer.current = setTimeout(() => turn(false), STAY);
      }}
    >
      <span className={styles.text}>{site.name}</span>
      <svg
        aria-hidden
        width={50}
        height={21}
        viewBox="0 0 50 21"
        fill="none"
        className="pointer-events-none absolute top-0 left-0 overflow-visible"
      >
        <path
          ref={letters}
          transform="scale(0.025)"
          className={cn("fill-foreground", styles.letters)}
        />
        <Sticker x={17} y={-2} turn={-8} from="4px, 9px" order={1}>
          <path
            d="M-40-51H40a51 51 0 0 1 0 102H-40a51 51 0 0 1 0-102Z"
            fill="#FF8CC6"
            {...gap}
          />
          <Mark>
            <path
              transform="scale(0.5) translate(-100 -100)"
              d={HEART}
              fill="#171717"
            />
          </Mark>
        </Sticker>
        <Sticker x={36} y={-2.5} turn={10} from="-2px, 10px" order={2}>
          <path
            d="M-42-74H42a32 32 0 0 1 32 32V42a32 32 0 0 1-32 32H-42a32 32 0 0 1-32-32V-42a32 32 0 0 1 32-32Z"
            fill="#3D6BFF"
            {...gap}
          />
          <Mark>
            <path
              d="M-37 4L-11 30L39-25"
              stroke="#FAFAFA"
              strokeWidth={23}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Mark>
        </Sticker>
        <Sticker x={59} y={1} turn={0} from="-9px, 8px" order={3}>
          <circle r={56} fill="#FF4D2E" {...gap} />
          <Mark>
            <path
              d="M-9-14L5-25V26"
              stroke="#FAFAFA"
              strokeWidth={14}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Mark>
        </Sticker>
        <Sticker x={2.5} y={21} turn={-8} from="8px, -8px" order={0}>
          <path d={TRACK} className="fill-neutral-600" {...gap} />
          <path d={TRACK} fill="#22C873" className={styles.lit} />
          <Mark before="translateX(-98px)">
            <circle cx={49} r={45} fill="#FAFAFA" />
          </Mark>
        </Sticker>
      </svg>
    </h1>
  );
}
