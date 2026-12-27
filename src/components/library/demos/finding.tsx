"use client";

import { useId, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { FIELD, useLater } from "@/components/home/examples/shared";
import {
  IconCloud,
  IconCrossMedium,
  IconFileText,
  IconMacbook,
  IconMagnifyingGlass,
  IconShareOs,
  IconSortArrowUpDown,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const COMMANDS = [
  "New note",
  "Open settings",
  "Invite someone",
  "Empty the bin",
  "Change the theme",
  "Search in files",
];

export function CommandMenu({ play }: DemoProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const { later, clear } = useLater();
  const opener = useRef<HTMLButtonElement>(null);
  const asked = text.trim().toLowerCase();
  const matching = (asked: string) =>
    COMMANDS.filter((command) => command.toLowerCase().includes(asked));
  const found = matching(asked).slice(0, 3);
  const close = () => {
    clear();
    setOpen(false);
    setText("");
    play("close");
    // It's back once this is drawn.
    requestAnimationFrame(() => opener.current?.focus());
  };
  if (!open)
    return (
      <button
        ref={opener}
        type="button"
        onClick={() => {
          setOpen(true);
          play("command");
        }}
        className={buttonClass("quiet", "h-11 gap-2.5 pr-5 pl-4 text-sm")}
      >
        <IconMagnifyingGlass size={18} className="text-muted-foreground" />
        Do anything
      </button>
    );
  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      className="h-47 w-full max-w-72 rounded-card bg-toast p-1.5 inner-ring transition-[opacity,scale] duration-200 ease-out starting:scale-96 starting:opacity-0"
    >
      <div className="relative">
        <input
          autoFocus
          aria-label="What do you want to do?"
          placeholder="Type “theme”, or “banana”"
          maxLength={30}
          autoComplete="off"
          value={text}
          onChange={(e) => {
            const now = e.target.value;
            setText(now);
            // Once someone stops typing, not at every letter.
            clear();
            if (now.trim())
              later(320, () =>
                play(
                  matching(now.trim().toLowerCase()).length
                    ? "found"
                    : "not-found",
                ),
              );
          }}
          className={cn(FIELD, "h-11 rounded-full pr-12")}
        />
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className={buttonClass(
            "icon",
            "absolute top-1/2 right-1.5 -translate-y-1/2 pointer-coarse:right-0.5",
          )}
        >
          <IconCrossMedium size={18} />
        </button>
      </div>
      <ul aria-live="polite" className="pt-1.5 text-[13px]">
        {found.map((command) => (
          <li key={command} className="flex h-9 items-center px-4">
            {command}
          </li>
        ))}
        {!found.length && (
          <li className="px-4 pt-2.5 text-muted-foreground">
            Nothing by that name
          </li>
        )}
      </ul>
    </div>
  );
}

const KINDS = ["All", "Fruit", "Baked", "Dairy"];
const FOOD = [
  ["Pear", "Fruit"],
  ["Rye bread", "Baked"],
  ["Butter", "Dairy"],
  ["Plum", "Fruit"],
  ["Croissant", "Baked"],
  ["Gouda", "Dairy"],
  ["Fig", "Fruit"],
];

export function Filter({ play }: DemoProps) {
  const name = useId();
  const [kind, setKind] = useState("All");
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-6">
      <div
        role="radiogroup"
        aria-label="Show"
        className="flex rounded-full bg-control p-1 inner-ring"
      >
        {KINDS.map((one) => (
          <label
            key={one}
            className={cn(
              "flex h-8 items-center rounded-full px-3 text-[13px] transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] has-focus-visible:halo pointer-coarse:h-10",
              kind === one
                ? "bg-fill text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              checked={kind === one}
              onChange={() => setKind(one)}
              onClick={() => play("filter")}
              className="sr-only"
            />
            {one}
          </label>
        ))}
      </div>
      <ul className="flex flex-wrap justify-center gap-2 text-[13px]">
        {FOOD.map(([food, its]) => {
          const isIn = kind === "All" || kind === its;
          return (
            <li
              key={food}
              aria-hidden={!isIn}
              className={cn(
                "flex h-8 items-center rounded-full px-3 transition-[background-color,color,scale] duration-200 ease-out",
                isIn ? "bg-control inner-ring" : "scale-94 text-label",
              )}
            >
              {food}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const PLAYS = [
  { song: "Two lamps", count: 482 },
  { song: "Paper boats", count: 1290 },
  { song: "Slow morning", count: 77 },
  { song: "Almanac", count: 903 },
];
/** A row's height, in pixels. */
const LINE = 36;

export function Table({ play }: DemoProps) {
  const [by, setBy] = useState<"song" | "count">("count");
  const sorted = PLAYS.toSorted((a, b) =>
    by === "count" ? b.count - a.count : a.song.localeCompare(b.song),
  );
  const sort = (to: "song" | "count") => {
    if (to === by) return;
    setBy(to);
    play("sort");
  };
  const head = (column: "song" | "count", name: string) => (
    <button
      type="button"
      aria-label={`Sort by ${name.toLowerCase()}`}
      aria-pressed={by === column}
      onClick={() => sort(column)}
      className={buttonClass(
        "icon",
        cn(
          "w-auto px-3 pointer-coarse:w-auto",
          by === column && "text-foreground",
        ),
      )}
    >
      {name}
      <IconSortArrowUpDown size={16} />
    </button>
  );
  return (
    <div className="w-full max-w-64 text-sm">
      <div className="-mx-3 flex justify-between pb-1.5">
        {head("song", "Song")}
        {head("count", "Plays")}
      </div>
      <ul className="relative" style={{ height: PLAYS.length * LINE }}>
        {PLAYS.map(({ song, count }) => {
          const at = sorted.findIndex((row) => row.song === song);
          return (
            <li
              key={song}
              className="absolute inset-x-0 top-0 flex h-9 items-center justify-between transition-[translate] duration-280 ease-drawer motion-reduce:transition-none"
              style={{
                translate: `0 ${at * LINE}px`,
                transitionDelay: `${at * 22}ms`,
              }}
            >
              {song}
              <span className="text-muted-foreground tabular-nums">
                {count.toLocaleString("en")}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Cloud({ play }: DemoProps) {
  const [away, setAway] = useState(false);
  const place =
    "flex size-14 items-center justify-center rounded-full bg-control text-muted-foreground inner-ring";
  return (
    <div className="flex w-full max-w-64 flex-col items-center gap-7">
      <div className="relative flex w-full items-center justify-between">
        <span
          aria-hidden
          className="absolute inset-x-14 top-1/2 h-px bg-border"
        />
        <span className={place}>
          <IconMacbook size={22} />
        </span>
        <span className={place}>
          <IconCloud size={22} />
        </span>
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 -mt-4.5 -ml-4.5 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[translate] duration-300 ease-drawer motion-reduce:transition-none"
          style={{ translate: `${away ? 46 : -46}px 0` }}
        >
          <IconFileText size={18} />
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          setAway(!away);
          play(away ? "download" : "upload");
        }}
        className={buttonClass("quiet", "h-10 min-w-26 text-sm")}
      >
        {away ? "Download" : "Upload"}
      </button>
    </div>
  );
}

export function Sharing({ play }: DemoProps) {
  const [shared, setShared] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6">
      <div aria-hidden className="relative">
        {["M", "T"].map((who, i) => (
          <span
            key={who}
            className={cn(
              "absolute top-1/2 left-1/2 -mt-5.5 -ml-5.5 flex size-11 items-center justify-center rounded-full bg-fill text-sm font-[525] transition-[translate,opacity] duration-280 ease-drawer motion-reduce:transition-opacity",
              !shared && "opacity-0",
            )}
            style={{
              translate: shared ? `${i ? 78 : -78}px` : "0",
              transitionDelay: shared ? `${70 + i * 40}ms` : "0ms",
            }}
          >
            {who}
          </span>
        ))}
        <span className="relative flex size-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground">
          <IconFileText mode="raw" size={32} />
        </span>
      </div>
      <p aria-live="polite" className="text-sm">
        {shared ? "Mira and Theo can see it" : "Only you can see it"}
      </p>
      <button
        type="button"
        onClick={() => {
          setShared(!shared);
          play(shared ? "undo" : "share");
        }}
        className={buttonClass("quiet", "h-10 text-sm")}
      >
        {!shared && <IconShareOs size={18} />}
        {shared ? "Stop sharing" : "Share"}
      </button>
    </div>
  );
}
