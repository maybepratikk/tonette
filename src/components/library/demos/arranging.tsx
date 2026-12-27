"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconArchive1,
  IconHeart,
  IconLock,
  IconMinusMedium,
  IconMoon,
  IconPlusMedium,
  IconStar,
} from "@/components/icons";
import { useReorder } from "@/components/use-reorder";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const TILES = [
  { name: "Heart", Icon: IconHeart },
  { name: "Star", Icon: IconStar },
  { name: "Moon", Icon: IconMoon },
];
/** A place in the row and the gap beside it, in pixels. */
const PLACE = 64;

export function SnapToGrid({ play }: DemoProps) {
  const row = useRef<HTMLUListElement>(null);
  const refuse = () => {
    play("refuse");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    row.current?.animate(
      { translate: ["0", "5px", "-4px", "2px", "0"] },
      { duration: 260, easing: "ease-out" },
    );
  };
  const item = useReorder(TILES, {
    size: PLACE,
    across: true,
    // The last place isn't for them.
    closed: 1,
    onLift: () => play("lift"),
    onSwap: () => play("swap"),
    onDrop: () => play("snap"),
    onRefuse: refuse,
  });
  return (
    <div className="flex flex-col items-center gap-5">
      <ul
        ref={row}
        className="relative h-14"
        style={{ width: (TILES.length + 1) * PLACE - 8 }}
      >
        {[...TILES, null].map((tile, i) => (
          <li
            key={i}
            aria-hidden
            className="absolute top-0 flex size-14 items-center justify-center rounded-[20px] text-label inner-ring"
            style={{ left: i * PLACE }}
          >
            {!tile && <IconLock size={18} />}
          </li>
        ))}
        {TILES.map((tile) => {
          const { name, Icon } = tile;
          const { at, lifted, offset, handle } = item(tile);
          return (
            <li
              key={name}
              className={cn(
                "absolute top-0 left-0 transition-[translate,scale] duration-200 ease-out",
                lifted && "z-10 scale-[1.06] transition-[scale]",
              )}
              style={{ translate: `${offset}px` }}
            >
              <button
                type="button"
                aria-label={`Move ${name}, ${at + 1} of ${TILES.length}`}
                {...handle}
                className={cn(
                  "flex size-14 cursor-grab touch-none items-center justify-center rounded-[20px] text-foreground inner-ring transition-colors duration-150 ease-out active:cursor-grabbing",
                  lifted
                    ? "bg-toast-edge"
                    : "bg-control hover:bg-control-hover",
                )}
              >
                <Icon size={22} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-[13px]/[1.5] text-muted-foreground">
        Drag one somewhere else
      </p>
    </div>
  );
}

/** Where each is while they're apart, and when they're one, in pixels. */
const SHAPES = [
  { apart: [-84, 18], together: [-40, 0], look: "rounded-full bg-knob" },
  { apart: [6, -26], together: [0, 0], look: "rounded-[14px] bg-foreground" },
  {
    apart: [88, 24],
    together: [40, 0],
    look: "rounded-full rounded-tl-md bg-muted-foreground",
  },
];

export function Grouping({ play }: DemoProps) {
  const [one, setOne] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div aria-hidden className="relative h-28 w-56">
        <span
          className={cn(
            "absolute top-1/2 left-1/2 h-16 w-36 -translate-1/2 rounded-3xl inner-ring transition-[opacity,scale] duration-250 ease-out",
            !one && "scale-110 opacity-0",
          )}
        />
        {SHAPES.map(({ apart, together, look }, i) => {
          const [x, y] = one ? together : apart;
          return (
            <span
              key={i}
              className={cn(
                "absolute top-1/2 left-1/2 -mt-4.5 -ml-4.5 size-9 transition-[translate] duration-280 ease-drawer motion-reduce:transition-none",
                look,
              )}
              style={{ translate: `${x}px ${y}px` }}
            />
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          setOne(!one);
          play(one ? "ungroup" : "group");
        }}
        className={buttonClass("quiet", "h-10 min-w-24 text-sm")}
      >
        {one ? "Ungroup" : "Group"}
      </button>
    </div>
  );
}

const SCALES = [1, 1.6, 2.6, 4];

export function MapView({ play }: DemoProps) {
  const [at, setAt] = useState(0);
  const zoom = (by: 1 | -1) => {
    if (!SCALES[at + by]) return;
    setAt(at + by);
    play(by > 0 ? "zoom-in" : "zoom-out");
  };
  const button = "aria-disabled:text-label";
  return (
    <div className="relative h-44 w-full max-w-72 overflow-hidden rounded-card bg-control inner-ring">
      <svg
        role="img"
        aria-label={`A map, ${SCALES[at]} times as close`}
        viewBox="0 0 288 176"
        className="size-full stroke-fill transition-[scale] duration-280 ease-drawer motion-reduce:transition-none"
        style={{ scale: SCALES[at] }}
        fill="none"
        strokeLinecap="round"
      >
        <path
          strokeWidth="9"
          d="M-10 120C60 96 96 128 144 88S236 60 300 74M96 -10c14 60-10 90 6 200M214 -10c-24 52 16 110-6 200"
        />
        <path
          strokeWidth="4"
          d="M-10 44 104 30M106 150l100-14M150 86l-34-58M176 72l30-44M214 118l86 14M20 114 4 190M250 66l14-80"
        />
        <circle
          cx="144"
          cy="88"
          r="6"
          className="fill-foreground stroke-none"
        />
      </svg>
      <div className="absolute right-2 bottom-2 flex rounded-full bg-toast p-1 inner-ring pointer-coarse:p-0">
        <button
          type="button"
          aria-label="Zoom out"
          aria-disabled={at === 0}
          onClick={() => zoom(-1)}
          className={buttonClass("icon", button)}
        >
          <IconMinusMedium size={18} />
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          aria-disabled={at === SCALES.length - 1}
          onClick={() => zoom(1)}
          className={buttonClass("icon", button)}
        >
          <IconPlusMedium size={18} />
        </button>
      </div>
    </div>
  );
}

const LETTERS = [
  { from: "Theo", about: "Photos from Sunday" },
  { from: "The library", about: "Two books are due" },
  { from: "Ana", about: "Re: Re: The boat" },
];
/** A letter and the gap under it, in pixels. */
const LETTER = 52;
/** How far one has to be pushed before it goes. */
const FAR = 84;

export function Inbox({ play }: DemoProps) {
  const [kept, setKept] = useState<string[]>([]);
  const [held, setHeld] = useState<{
    from: string;
    pointer: number;
    startX: number;
    by: number;
  } | null>(null);
  const left = LETTERS.filter(({ from }) => !kept.includes(from));
  const archive = (from: string) => {
    setKept([...kept, from]);
    play("archive");
  };
  const release = (e: React.PointerEvent) => {
    if (held?.pointer !== e.pointerId) return;
    setHeld(null);
    if (e.type === "pointerup" && held.by > FAR) archive(held.from);
  };
  return (
    <div className="relative h-42 w-full max-w-72">
      <ul>
        {LETTERS.map(({ from, about }) => {
          const isKept = kept.includes(from);
          const at = left.findIndex((letter) => letter.from === from);
          const by = held?.from === from ? held.by : 0;
          return (
            <li
              key={from}
              inert={isKept}
              onPointerDown={(e) => {
                if (e.button !== 0 || held) return;
                if ((e.target as Element).closest("button")) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld({
                  from,
                  pointer: e.pointerId,
                  startX: e.clientX,
                  by: 0,
                });
              }}
              onPointerMove={(e) => {
                if (held?.pointer !== e.pointerId) return;
                setHeld({ ...held, by: Math.max(0, e.clientX - held.startX) });
              }}
              onPointerUp={release}
              onPointerCancel={release}
              className={cn(
                "absolute inset-x-0 top-0 flex h-11.5 cursor-grab touch-pan-y items-center rounded-full bg-control pr-1.75 pl-4.5 text-[13px] inner-ring select-none active:cursor-grabbing pointer-coarse:pr-0.75",
                by
                  ? "z-10"
                  : "transition-[translate,opacity] duration-250 ease-out",
                isKept && "opacity-0",
              )}
              style={{
                translate: `${isKept ? "60%" : `${by}px`} ${
                  (isKept
                    ? LETTERS.findIndex((letter) => letter.from === from)
                    : at) * LETTER
                }px`,
              }}
            >
              <p className="min-w-0 flex-1 truncate text-muted-foreground">
                <span className="text-foreground">{from}</span> {about}
              </p>
              <button
                type="button"
                aria-label={`Archive the one from ${from}`}
                onClick={() => archive(from)}
                className={buttonClass("icon")}
              >
                <IconArchive1 size={18} />
              </button>
            </li>
          );
        })}
      </ul>
      {!left.length && (
        <div className="flex h-full flex-col items-center justify-center gap-4 text-sm transition-opacity duration-250 ease-out starting:opacity-0">
          Nothing left to read
          <button
            type="button"
            onClick={() => {
              setKept([]);
              play("undo");
            }}
            className={buttonClass("quiet")}
          >
            Bring them back
          </button>
        </div>
      )}
    </div>
  );
}
