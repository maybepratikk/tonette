"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { useLater } from "@/components/home/examples/shared";
import {
  IconArrowUndoUp,
  IconCheckmark2Medium,
  IconDotGrid2x3,
  IconFileText,
  IconHeart,
  IconPlusMedium,
  IconShoppingBag1,
  IconSquareBehindSquare1,
  IconTrashCan,
} from "@/components/icons";
import { Swap } from "@/components/swap";
import { useReorder } from "@/components/use-reorder";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const SONGS = ["Slow morning", "Two lamps", "Paper boats"];
/** A row and the gap under it, in pixels. */
const ROW = 52;

export function Reorder({ play }: DemoProps) {
  const item = useReorder(SONGS, {
    size: ROW,
    onLift: () => play("lift"),
    onDrop: () => play("drop"),
  });
  return (
    <ul
      className="relative w-full max-w-64"
      style={{ height: SONGS.length * ROW - 6 }}
    >
      {SONGS.map((song) => {
        const { at, lifted, offset, handle } = item(song);
        return (
          <li
            key={song}
            className={cn(
              "absolute inset-x-0 top-0 flex h-11.5 items-center gap-3 rounded-full pr-1.5 pl-4 text-sm inner-ring transition-[translate,scale,background-color] duration-200 ease-out",
              lifted
                ? "z-10 scale-[1.04] bg-toast-edge transition-[scale,background-color]"
                : "bg-control",
            )}
            style={{ translate: `0 ${offset}px` }}
          >
            <span className="w-3 text-muted-foreground tabular-nums">
              {at + 1}
            </span>
            <span className="flex-1">{song}</span>
            <button
              type="button"
              aria-label={`Move ${song}, ${at + 1} of ${SONGS.length}`}
              {...handle}
              className="flex size-9 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground active:cursor-grabbing"
            >
              <IconDotGrid2x3 size={18} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Bag({ play }: DemoProps) {
  const [count, setCount] = useState(0);
  const bag = useRef<HTMLSpanElement>(null);
  return (
    <div className="flex w-full max-w-60 flex-col items-center gap-7">
      <span ref={bag} className="relative">
        <IconShoppingBag1 mode="raw" size={64} className="fill-fill" />
        <span
          aria-live="polite"
          aria-label={`${count} in the bag`}
          className={cn(
            "absolute -top-1 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-[525] text-primary-foreground tabular-nums transition-[opacity,scale] duration-200 ease-out",
            !count && "scale-75 opacity-0",
          )}
        >
          {count}
        </span>
      </span>
      <div className="flex w-full items-center justify-between">
        <p className="text-sm/[1.5]">
          Coffee beans
          <span className="block text-[13px]/[1.5] text-muted-foreground">
            250 g, $14
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            setCount(count === 99 ? 1 : count + 1);
            play("add");
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
              bag.current?.animate(
                { scale: ["1", "1.08", "1"], translate: ["0", "0 3px", "0"] },
                { duration: 260, easing: "ease-out" },
              );
          }}
          className={buttonClass("primary", "pl-2.5")}
        >
          <IconPlusMedium size={18} />
          Add
        </button>
      </div>
    </div>
  );
}

const FILES = ["Notes.txt", "Budget.csv", "Letter.pdf"];
/** A file and the gap under it, in pixels. */
const FILE = 44;

export function Files({ play }: DemoProps) {
  const [gone, setGone] = useState<string[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const left = FILES.filter((file) => !gone.includes(file));
  return (
    <div className="flex h-47 w-full max-w-64 flex-col justify-between">
      <ul ref={list} className="relative h-33">
        {FILES.map((file) => {
          const isGone = gone.includes(file);
          const at = isGone ? FILES.indexOf(file) : left.indexOf(file);
          return (
            <li
              key={file}
              inert={isGone}
              className={cn(
                "absolute inset-x-0 top-0 flex h-11 items-center gap-3 text-sm transition-[translate,opacity,scale] ease-out motion-reduce:transition-opacity",
                isGone ? "scale-95 opacity-0 duration-150" : "duration-250",
              )}
              style={{ translate: `0 ${at * FILE}px` }}
            >
              <IconFileText size={18} className="text-muted-foreground" />
              <span className="flex-1">{file}</span>
              <button
                type="button"
                aria-label={`Delete ${file}`}
                onClick={() => {
                  setGone([...gone, file]);
                  play("delete");
                }}
                className={buttonClass("icon", "-mr-2")}
              >
                <IconTrashCan size={18} />
              </button>
            </li>
          );
        })}
        <li
          aria-hidden={left.length > 0}
          className={cn(
            "pointer-events-none flex h-full items-center justify-center text-body transition-opacity duration-200 ease-out",
            left.length > 0 && "opacity-0",
          )}
        >
          All gone
        </li>
      </ul>
      <button
        type="button"
        aria-disabled={!gone.length}
        onClick={() => {
          if (!gone.length) return;
          setGone(gone.slice(0, -1));
          play("undo");
        }}
        className={buttonClass(
          "quiet",
          "self-center pl-2.5 aria-disabled:text-label",
        )}
      >
        <IconArrowUndoUp size={18} />
        Undo
      </button>
    </div>
  );
}

export function Copy({ play }: DemoProps) {
  const [copied, setCopied] = useState(false);
  const { later, clear } = useLater();
  return (
    <div className="flex w-full max-w-64 flex-col items-center gap-5">
      <p className="text-center text-[13px]/[1.5] text-muted-foreground">
        Your code
        <span className="block font-mono text-2xl/[1.5] tracking-[0.08em] text-foreground">
          H7K-29F
        </span>
      </p>
      <button
        type="button"
        onClick={() => {
          // An example: it leaves what people have copied alone.
          setCopied(true);
          play("copy");
          clear();
          later(1600, () => setCopied(false));
        }}
        className={buttonClass("quiet", "h-10 pl-3 text-sm")}
      >
        <Swap
          swapped={copied}
          to={
            <>
              <IconCheckmark2Medium size={18} />
              Copied
            </>
          }
        >
          <IconSquareBehindSquare1 size={18} />
          Copy it
        </Swap>
      </button>
    </div>
  );
}

export function Like({ play }: DemoProps) {
  const [liked, setLiked] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label="Like"
      onClick={() => {
        setLiked(!liked);
        play(liked ? "uncheck" : "like");
      }}
      className="flex flex-col items-center gap-3 rounded-3xl px-8 py-5 text-sm transition-[scale] duration-150 ease-out active:scale-[0.94]"
    >
      <IconHeart
        // Drawn as plain shapes, which can be filled.
        mode="raw"
        size={64}
        className={cn(
          "transition-[fill,scale] duration-200 ease-out",
          liked ? "scale-108 fill-current" : "fill-fill",
        )}
      />
      <span className="tabular-nums">{liked ? "1,204" : "1,203"}</span>
    </button>
  );
}
