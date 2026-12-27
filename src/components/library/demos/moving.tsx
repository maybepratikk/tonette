"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/button";
import { FIELD, useLater } from "@/components/home/examples/shared";
import {
  IconArrowRotateClockwise,
  IconBell,
  IconChevronLeftMedium,
  IconChevronRightMedium,
  IconHeart,
  IconHome,
  IconMagnifyingGlass,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

export function Typing({ play }: DemoProps) {
  const [text, setText] = useState("");
  const [line, setLine] = useState({ id: 0, text: "Dear diary," });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        play("enter");
        if (!text.trim()) return;
        setLine({ id: line.id + 1, text: text.trim() });
        setText("");
      }}
      className="flex w-full max-w-64 flex-col gap-4"
    >
      <p
        key={line.id}
        aria-live="polite"
        className="truncate px-4 text-xl/[1.4] font-[525] transition-[opacity,translate] duration-250 ease-out motion-reduce:transition-opacity starting:translate-y-2 starting:opacity-0"
      >
        {line.text}
      </p>
      <input
        value={text}
        aria-label="Next line"
        placeholder="Type, then press Enter"
        maxLength={60}
        autoComplete="off"
        onChange={(e) => {
          play(e.target.value.length < text.length ? "backspace" : "key");
          setText(e.target.value);
        }}
        className={cn(FIELD, "h-11 rounded-full")}
      />
    </form>
  );
}

const PLACES = [
  { name: "Home", Icon: IconHome },
  { name: "Search", Icon: IconMagnifyingGlass },
  { name: "Saved", Icon: IconHeart },
  { name: "Activity", Icon: IconBell },
];
/** How wide one of them is, in pixels. */
const PLACE = 56;

export function TabBar({ play }: DemoProps) {
  const name = useId();
  const [at, setAt] = useState(0);
  return (
    <div className="flex flex-col items-center gap-6">
      <p
        key={at}
        aria-live="polite"
        className="text-xl/[1.4] font-[525] transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-opacity starting:translate-y-1 starting:opacity-0"
      >
        {PLACES[at].name}
      </p>
      <div
        role="radiogroup"
        aria-label="Go to"
        className="relative flex rounded-full bg-control p-1 inner-ring"
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 rounded-full bg-fill inner-ring transition-[translate] duration-250 ease-drawer motion-reduce:transition-none"
          style={{ width: PLACE, translate: `${at * PLACE}px` }}
        />
        {PLACES.map((place, i) => (
          <label
            key={place.name}
            style={{ width: PLACE }}
            className={cn(
              "relative flex h-11 items-center justify-center rounded-full transition-[color,scale] duration-150 ease-out active:scale-[0.94] has-focus-visible:halo",
              at === i
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              aria-label={place.name}
              checked={at === i}
              onChange={() => setAt(i)}
              onClick={() => play("tab")}
              className="sr-only"
            />
            <place.Icon size={18} />
          </label>
        ))}
      </div>
    </div>
  );
}

const DAYS = [
  { day: "Thu", date: 24, plan: "Trains home" },
  { day: "Fri", date: 25, plan: "Lunch at noon" },
  { day: "Sat", date: 26, plan: "Nothing at all" },
  { day: "Sun", date: 27, plan: "Walk with Theo" },
];

export function Days({ play }: DemoProps) {
  const [at, setAt] = useState(1);
  const go = (next: number) => {
    // The arrows aren't `disabled`, which would drop the focus at the end.
    if (!DAYS[next]) return;
    play(next > at ? "next" : "back");
    setAt(next);
  };
  const arrow = "size-9 px-0 aria-disabled:text-label pointer-coarse:w-10";
  return (
    <div className="flex w-full items-center justify-between gap-3">
      <button
        type="button"
        aria-label="Day before"
        aria-disabled={at === 0}
        onClick={() => go(at - 1)}
        className={buttonClass("quiet", arrow)}
      >
        <IconChevronLeftMedium size={18} />
      </button>
      <div className="w-44 overflow-hidden rounded-3xl bg-control inner-ring">
        <ul
          className="flex transition-[translate] duration-300 ease-drawer motion-reduce:transition-none"
          style={{ translate: `${at * -100}%` }}
        >
          {DAYS.map(({ day, date, plan }, i) => (
            <li
              key={date}
              aria-hidden={i !== at}
              className="flex h-40 w-full shrink-0 flex-col items-center justify-center gap-1.5 text-[13px]/[1.5] text-muted-foreground"
            >
              {day}
              <span className="text-5xl/none font-[525] tracking-[-0.02em] text-foreground tabular-nums">
                {date}
              </span>
              {plan}
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        aria-label="Day after"
        aria-disabled={at === DAYS.length - 1}
        onClick={() => go(at + 1)}
        className={buttonClass("quiet", arrow)}
      >
        <IconChevronRightMedium size={18} />
      </button>
    </div>
  );
}

const TEMPERATURES = [21, 22, 20, 23];

export function Refresh({ play }: DemoProps) {
  const [turns, setTurns] = useState(0);
  const [busy, setBusy] = useState(false);
  const { later } = useLater();
  return (
    <div className="flex w-full max-w-60 items-end justify-between">
      <p aria-live="polite" className="text-[13px]/[1.5] text-muted-foreground">
        Lisbon
        <span
          className={cn(
            "block text-6xl/[1.15] font-[525] tracking-[-0.03em] tabular-nums transition-colors duration-200 ease-out",
            busy ? "text-label" : "text-foreground",
          )}
        >
          {TEMPERATURES[turns % TEMPERATURES.length]}°
        </span>
        {busy ? "Updating…" : turns ? "Just now" : "An hour ago"}
      </p>
      <button
        type="button"
        aria-label="Refresh"
        onClick={() => {
          if (busy) return;
          setBusy(true);
          play("refresh");
          later(520, () => {
            setTurns(turns + 1);
            setBusy(false);
          });
        }}
        className={buttonClass("quiet", "size-11 px-0 pointer-coarse:h-11")}
      >
        <IconArrowRotateClockwise
          size={18}
          className="transition-[rotate] duration-700 ease-out motion-reduce:transition-none"
          style={{ rotate: `${(turns + (busy ? 1 : 0)) * 360}deg` }}
        />
      </button>
    </div>
  );
}
