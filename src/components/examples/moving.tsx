"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconCheckmark2Medium,
  IconChevronLeftMedium,
  IconChevronRightMedium,
  IconDotGrid2x3,
  IconPlusMedium,
} from "@/components/icons";
import { Swap } from "@/components/swap";
import { down } from "@/lib/sounds";
import { trigger } from "@/lib/store";
import { cn } from "@/lib/utils";

const PARTS = ["Intro", "Verse", "Chorus"];
// A row and the gap under it.
const ROW = 44;

const moved = (order: string[], part: string, to: number) =>
  order.filter((other) => other !== part).toSpliced(to, 0, part);

export function Reorder() {
  const [order, setOrder] = useState(PARTS);
  const [held, setHeld] = useState<{
    part: string;
    pointer: number;
    from: number;
    startY: number;
    by: number;
  } | null>(null);

  const release = (e: React.PointerEvent) => {
    if (held?.pointer !== e.pointerId) return;
    setHeld(null);
    trigger("drop");
  };

  return (
    <ul
      className="relative w-full max-w-60"
      style={{ height: PARTS.length * ROW - 4 }}
    >
      {PARTS.map((part) => {
        const at = order.indexOf(part);
        const lifted = held?.part === part;
        return (
          <li
            key={part}
            className={cn(
              "absolute inset-x-0 top-0 flex h-10 items-center justify-between rounded-full pr-1 pl-4 text-sm text-foreground inner-ring transition-[translate,scale,background-color] duration-200 ease-out",
              lifted
                ? "z-10 scale-[1.03] bg-toast transition-[scale,background-color]"
                : "bg-control",
            )}
            style={{
              translate: `0 ${lifted ? held.from * ROW + held.by : at * ROW}px`,
            }}
          >
            {part}
            <button
              type="button"
              aria-label={`Move ${part}, ${at + 1} of ${PARTS.length}`}
              onPointerDown={(e) => {
                if (e.button !== 0 || held) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld({
                  part,
                  pointer: e.pointerId,
                  from: at,
                  startY: e.clientY,
                  by: 0,
                });
                trigger("lift");
              }}
              onPointerMove={(e) => {
                if (held?.pointer !== e.pointerId) return;
                const top = -held.from * ROW;
                const bottom = top + (PARTS.length - 1) * ROW;
                const by = Math.min(
                  Math.max(e.clientY - held.startY, top),
                  bottom,
                );
                setHeld({ ...held, by });
                const to = held.from + Math.round(by / ROW);
                if (to !== at) setOrder(moved(order, part, to));
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onKeyDown={(e) => {
                const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
                if (!step) return;
                e.preventDefault();
                const to = at + step;
                if (to < 0 || to >= PARTS.length) return;
                setOrder(moved(order, part, to));
                trigger("drop");
              }}
              className="flex size-8 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground active:cursor-grabbing"
            >
              <IconDotGrid2x3 size={18} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const TIPS = [
  "Keep it short",
  "Keep it quiet",
  "Let people mute it",
  "Never say it with sound alone",
];

export function Carousel() {
  const [at, setAt] = useState(0);
  const go = (next: number) => {
    // The arrows aren't `disabled`, which would drop the focus at the end.
    if (!TIPS[next]) return;
    trigger("swipe", next < at ? down("swipe") : undefined);
    setAt(next);
  };
  return (
    <div className="flex w-full max-w-72 flex-col gap-3">
      <div className="overflow-hidden rounded-[20px] bg-control inner-ring">
        <ul
          className="flex transition-[translate] duration-300 ease-drawer"
          style={{ translate: `${at * -100}%` }}
        >
          {TIPS.map((tip, i) => (
            <li
              key={tip}
              aria-hidden={i !== at}
              className="flex h-20 w-full shrink-0 items-center justify-center text-sm text-foreground"
            >
              {tip}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous"
          aria-disabled={at === 0}
          onClick={() => go(at - 1)}
          className={buttonClass(
            "quiet",
            "w-8 px-0 aria-disabled:text-label pointer-coarse:w-10",
          )}
        >
          <IconChevronLeftMedium size={18} />
        </button>
        <span className="text-xs text-muted-foreground tabular-nums">
          {at + 1} of {TIPS.length}
        </span>
        <button
          type="button"
          aria-label="Next"
          aria-disabled={at === TIPS.length - 1}
          onClick={() => go(at + 1)}
          className={buttonClass(
            "quiet",
            "w-8 px-0 aria-disabled:text-label pointer-coarse:w-10",
          )}
        >
          <IconChevronRightMedium size={18} />
        </button>
      </div>
    </div>
  );
}

const GOODS = [
  { name: "Tray", price: 38 },
  { name: "Bowl", price: 26 },
];

export function Bag() {
  const [bag, setBag] = useState<string[]>([]);
  const total = GOODS.filter(({ name }) => bag.includes(name)).reduce(
    (sum, { price }) => sum + price,
    0,
  );
  return (
    <div className="flex w-full max-w-60 flex-col gap-2 text-sm">
      {GOODS.map(({ name, price }) => {
        const added = bag.includes(name);
        return (
          <div key={name} className="flex items-center justify-between">
            <span className="text-foreground">
              {name}
              <span className="ml-2 text-muted-foreground">${price}</span>
            </span>
            <button
              type="button"
              aria-pressed={added}
              aria-label={`Add ${name}`}
              onClick={() => {
                setBag(added ? bag.filter((n) => n !== name) : [...bag, name]);
                trigger("add", added ? down("add") : undefined);
              }}
              className={buttonClass("quiet")}
            >
              <Swap
                swapped={added}
                to={
                  <>
                    <IconCheckmark2Medium size={18} />
                    Added
                  </>
                }
              >
                <IconPlusMedium size={18} />
                Add
              </Swap>
            </button>
          </div>
        );
      })}
      <p
        aria-live="polite"
        className="flex justify-between border-t pt-3 text-muted-foreground"
      >
        Bag
        <span className="text-foreground tabular-nums">${total}</span>
      </p>
    </div>
  );
}
