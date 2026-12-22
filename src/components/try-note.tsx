"use client";

import { useEffect, useState } from "react";
import { hasWork } from "@/lib/store";
import { cn } from "@/lib/utils";
import styles from "./try-note.module.css";

const TRIED = "tonette-tried";
// The closed panel, and the note itself.
const OPENS = "[data-sound=open]";
// The page is there and read a little before anything moves on it.
const WAIT = 900;
// As long as the slowest part of leaving, in try-note.module.css.
const LEAVE = 260;

function isTried() {
  try {
    return localStorage.getItem(TRIED) !== null;
  } catch {
    return false;
  }
}

/** Whoever has made something already knows the panel. */
const isNew = () => !isTried() && !hasWork();

// "Try it out", one stroke of the pen after another, and how long each takes.
const WORDS: [path: string, ms: number][] = [
  ["M5 51.6C9.5 50.7 14 50.5 19 51.1", 60],
  ["M11.8 51.2C11.4 57.3 11.9 64 11.4 70.2", 70],
  ["M21.8 58.4C22.3 62.3 22 66.2 22.2 70.2C21.9 64 24.3 58.3 28.8 59", 80],
  ["M31.3 58.7C32.2 62.7 33.7 66 36.3 67.7", 45],
  ["M41 58.2C39.5 64.7 36.5 72.6 32 76.6", 65],
  ["M55.2 58.9C54.8 62.7 55 66.5 55.4 70.1", 45],
  ["M55.3 53.100L55.4 53.3", 20],
  ["M62.8 52.4C62.4 58 62 63.3 62.7 67.1C63.2 69.8 65.2 70.5 67.5 69.4", 70],
  ["M59 59C61.7 58.4 64.4 58.2 67.2 58.4", 35],
  [
    "M85.8 58.7C81.8 57.9 79 60.7 79.1 64.5C79.2 68.1 81.7 70.5 84.8 70.2C88.1 69.8 90.3 67 90 63.6C89.7 60.3 87.4 58.2 84.5 58.8",
    95,
  ],
  [
    "M94.8 58.6C94.2 62.5 94.1 66.1 95.8 68.7C97.9 71.5 102.4 69.6 103.4 58.3C103 62.7 103.4 66.7 104.6 70.1",
    95,
  ],
  [
    "M111.7 52.2C111.2 57.8 110.8 63.4 111.5 67.2C112 69.9 114 70.5 116.4 69.3",
    70,
  ],
  ["M107.8 58.9C110.5 58.2 113.3 58 116.1 58.3", 35],
];
// From the words to the button, and then its head.
const ARROW: [path: string, ms: number][] = [
  ["M127 63.5C140.5 63.8 150.5 52 148.7 10", 260],
  ["M141.9 18.3C144.7 15.9 146.9 13.1 148.6 9.7", 60],
  ["M148.7 9.9C150.5 12.9 152.9 15.7 155.9 17.7", 60],
];

/**
 * Each stroke once the one before it is done. They leave in the same order,
 * `apart` from each other.
 */
function strokes(
  paths: [string, number][],
  from: number,
  leaveFrom: number,
  apart: number,
) {
  let at = from;
  return paths.map(([d, ms], i) => {
    const style = {
      "--at": `${at}ms`,
      "--for": `${ms}ms`,
      "--leave": `${leaveFrom + i * apart}ms`,
    };
    at += ms + 12;
    return (
      <path
        key={d}
        d={d}
        pathLength={1}
        className={cn(
          styles.stroke,
          paths === ARROW && i === 0 && styles.shaft,
        )}
        style={style as React.CSSProperties}
      />
    );
  });
}

const words = strokes(WORDS, 0, 0, 5);
const written = WORDS.reduce((sum, [, ms]) => sum + ms + 12, 90);
const arrow = strokes(ARROW, written, 60, 35);

/**
 * A note on the closed panel for someone's first time here. It's written once
 * the page has settled, and goes for good when the panel first opens.
 */
export function TryNote({
  open,
  onOpen,
}: {
  open: boolean;
  onOpen: () => void;
}) {
  const [state, setState] = useState<"waiting" | "here" | "leaving" | "gone">(
    "waiting",
  );
  // It leaves from the press on, as the panel is over it once that's let go.
  const [pressed, setPressed] = useState(false);
  if (open && (state === "waiting" || state === "here"))
    setState(state === "here" ? "leaving" : "gone");

  useEffect(() => {
    if (!isNew()) return;
    const timer = setTimeout(
      () => setState((now) => (now === "waiting" ? "here" : now)),
      WAIT,
    );
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(TRIED, "");
    } catch {}
  }, [open]);
  useEffect(() => {
    if (state !== "here") return;
    const onDown = ({ target, button }: PointerEvent) =>
      setPressed(button === 0 && !!(target as Element).closest(OPENS));
    // After the click, if there is one. Otherwise it's written again.
    const onUp = () => setTimeout(() => setPressed(false));
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [state]);
  useEffect(() => {
    if (state !== "leaving") return;
    const timer = setTimeout(() => setState("gone"), LEAVE);
    return () => clearTimeout(timer);
  }, [state]);

  if (state !== "here" && state !== "leaving") return null;
  return (
    <svg
      // The button it points at says the same, and takes the keyboard.
      aria-hidden
      data-sound="open"
      data-leaving={pressed || state === "leaving" || undefined}
      data-over={open || undefined}
      onClick={onOpen}
      width={196}
      height={82}
      viewBox="0 0 196 82"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        styles.note,
        "cursor-pointer text-muted-foreground hover:text-foreground max-panel:hidden",
      )}
    >
      <rect width={196} height={82} stroke="none" fill="transparent" />
      {words}
      {arrow}
    </svg>
  );
}
