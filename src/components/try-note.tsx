"use client";

import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./try-note.module.css";
import { arrow, ink, words } from "./try-note-ink";

const SEEN = "tonette-note";
// The closed panel, and the note itself.
const OPENS = "[data-sound=open]";
// The page is there and read a little before anything moves on it.
const WAIT = 900;
// As long as the slowest part of leaving, in try-note.module.css.
const LEAVE = 260;

// For when storage is blocked: it's still known until the page is left.
let seen = false;

/** Whether it was here in this session: in this tab, until it's closed. */
function isSeen() {
  if (seen) return true;
  try {
    return sessionStorage.getItem(SEEN) !== null;
  } catch {
    // A reload doesn't bring it back then either.
    const [visit] = performance.getEntriesByType("navigation");
    return (visit as PerformanceNavigationTiming)?.type === "reload";
  }
}

function setSeen() {
  seen = true;
  try {
    sessionStorage.setItem(SEEN, "");
  } catch {}
}

/**
 * Each stroke once the one before it is done. They leave in the same order,
 * `apart` from each other.
 */
function strokes(
  paths: typeof words,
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
          paths === arrow && i === 0 && styles.shaft,
        )}
        style={style as React.CSSProperties}
      />
    );
  });
}

const written = words.reduce((sum, [, ms]) => sum + ms + 12, 90);
const pen = [...strokes(words, 0, 0, 5), ...strokes(arrow, written, 60, 35)];

/**
 * A note on the closed panel, once in every session. It's written when the
 * page has settled, and goes when the panel first opens.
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
  const mask = useId();
  // It leaves from the press on, as the panel is over it once that's let go.
  const [pressed, setPressed] = useState(false);
  if (open && (state === "waiting" || state === "here"))
    setState(state === "here" ? "leaving" : "gone");

  useEffect(() => {
    if (isSeen()) return;
    const timer = setTimeout(
      () => setState((now) => (now === "waiting" ? "here" : now)),
      WAIT,
    );
    return () => clearTimeout(timer);
  }, []);
  // Whoever opens the panel before it's written doesn't need it any more.
  useEffect(() => {
    if (open || state === "here") setSeen();
  }, [open, state]);
  useEffect(() => {
    try {
      // From when it came once and never again.
      localStorage.removeItem("tonette-tried");
    } catch {}
  }, []);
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
      width={160}
      height={58}
      viewBox="0 0 160 58"
      fill="currentColor"
      className={cn(
        styles.note,
        "cursor-pointer text-muted-foreground hover:text-foreground max-panel:hidden",
      )}
    >
      {/* The ink is there from the start, and shows where the pen has been. */}
      <mask
        id={mask}
        maskUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={160}
        height={58}
      >
        <g
          fill="none"
          stroke="white"
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {pen}
        </g>
      </mask>
      <rect width={160} height={58} fill="transparent" />
      <path d={ink} mask={`url(#${mask})`} />
    </svg>
  );
}
