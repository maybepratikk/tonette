"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import styles from "./melted-name.module.css";

// The letters and the stickers are those of docs/images/hero.svg, with their
// own colours. The letters are on whole numbers, as they're 62px wide here.
const LETTERS =
  "M39 206c0 28 11 28 35 28 6 0 13 0 20 0 20 0 23-4 23 18 0 55 0 109 0 164 0 25 3 33 30 33 23 0 30-5 32-29 1-5 2-29 9-30 4 0 26 28 30 32 19 18 45 30 71 30 21 0 41-7 59-19 6-4 23-21 31-21 9 0 10 21 13 27 5 10 18 10 28 10 24 0 29-7 29-30 0-21 0-41 0-62 0-23 4-49 33-49 25 0 31 19 31 41 0 20 0 41 0 61 0 26-2 39 29 39 10 0 22 0 28-9 3-6 5-27 12-27 8 0 24 16 30 20 17 11 37 19 57 19 23 0 49-6 69-19 6-4 16-10 16-18 0-8-13-24-21-24-10 0-25 17-55 17-16 0-32-5-41-19-3-4-5-9-5-14 0-9 12-7 18-7 28 0 55 0 82 0 14 0 31-1 31-19 0-13-6-29 8-36 3-2 7-3 11-3 1 0 3 0 4 2 2 3 0 30 0 37 0 13 2 27 2 40 0 8-1 15 1 23 9 38 53 39 85 39 10 0 19-4 29-4 15 0 29 3 45 3 9 0 22 2 30-4 6-5 6-20 15-20 9 0 19 9 27 13 14 7 31 13 48 13 26 0 55-8 75-23 4-4 9-8 9-14 0-8-12-24-20-24-11 0-25 17-54 17-18 0-34-5-43-21-2-4-4-8-4-12 0-9 13-7 19-7 20 0 41 0 61 0 17 0 48 6 48-19 0-25-10-49-27-65-16-17-39-28-64-28-32 0-61 23-71 23-11 0-10-18-32-18-5 0-21 2-24-2-9-9 10-53-17-59-4-1-9-1-14-1-10 0-23 0-28 11-6 12 3 42-18 42-22 0-13-29-19-42-4-11-18-11-27-11-26 0-30 8-30 33 0 5 2 24-2 28-2 1-4 1-7 1-8 0-18-2-25 2-7 4-10 12-18 12-12 0-40-19-67-19-22 0-42 8-59 21-7 6-23 25-32 25-8 0-18-17-23-23-12-13-29-22-47-22-13 0-26 4-37 11-4 2-13 12-17 12-7 0-7-12-11-16-7-6-17-5-25-5-10 0-22 1-26 12-3 5-5 26-12 26-9 0-25-17-32-22-18-12-39-19-59-19-31 0-50 11-72 32-5 4-24 30-28 30-6 0-8-12-8-16-3-19-3-38-3-56 0-11 1-12 12-12 13 0 27 1 41 1 20 0 24-7 24-26 0-29-9-29-34-29-24 0-48 0-72 0-24 0-48 0-71 0-25 0-39-3-39 27zM669 296c15 0 28 8 35 22 1 2 3 6 3 10 0 9-19 6-26 6-7 0-14 0-21 0-6 0-27 3-27-6 0-17 20-32 36-32zM1068 296c15 0 28 8 35 22 1 3 3 6 3 10 0 8-13 6-18 6-7 0-14 0-21 0-6 0-29 1-33-1-2-1-2-3-2-5 0-18 21-32 36-32zM289 306c27 0 42 23 42 48 0 24-15 48-41 48-27 0-42-22-42-48 0-24 15-48 41-48zM946 309c18 0 28 7 28 25 0 9-1 17-1 25 0 8 2 16 2 23 0 14-9 21-22 21-11 0-14-7-14-16 0-11 1-22 1-33 0-12-1-24-1-36 0-5 1-9 7-9zM863 318c3 0 6-1 9 1 9 6 8 28 8 37 0 15 1 33-13 42-3 2-6 3-9 3-12 0-11-14-11-22 0-7 0-14 0-21 0-12-3-40 16-40z";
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

/** How long it stays after a tap, in ms. */
const STAY = 1600;

interface Placed {
  x: number;
  y: number;
  turn: number;
  /** Where it starts, on the letters. */
  from: string;
  /** When it comes, in ms. */
  at: number;
}

function Sticker({
  x,
  y,
  turn,
  from,
  at,
  children,
}: Placed & { children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <g
        className={styles.sticker}
        style={{ "--from": from, "--at": `${at}ms` } as CSSProperties}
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
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <h1
      className={cn("relative text-title", styles.name)}
      data-out={out || undefined}
      onPointerEnter={(e) => e.pointerType !== "touch" && setOut(true)}
      onPointerLeave={(e) => e.pointerType !== "touch" && setOut(false)}
      // A finger can't point. A scroll that starts here never gets this far.
      onPointerUp={(e) => {
        if (e.pointerType !== "touch") return;
        clearTimeout(timer.current);
        setOut(true);
        timer.current = setTimeout(() => setOut(false), STAY);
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
        <g className={styles.letters}>
          <path
            transform="translate(-3 2.5) scale(0.05536) translate(-39 -177)"
            d={LETTERS}
            fillRule="evenodd"
            className="fill-heading"
          />
        </g>
        <Sticker x={17} y={-2} turn={-8} from="4px, 9px" at={60}>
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
        <Sticker x={36} y={-2.5} turn={10} from="-2px, 10px" at={110}>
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
        <Sticker x={59} y={1} turn={0} from="-9px, 8px" at={160}>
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
        <Sticker x={2.5} y={21} turn={-8} from="8px, -8px" at={30}>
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
