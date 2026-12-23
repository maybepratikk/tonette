"use client";

import { useRef } from "react";
import type { BallsWorld, Ball } from "@/components/playground/balls-world";
import { In3d } from "@/components/playground/in-3d";

const NAMES: { ball: Ball; label: string }[] = [
  { ball: "wood", label: "Drop the wooden ball" },
  { ball: "glass", label: "Drop the glass ball" },
  { ball: "steel", label: "Drop the steel ball" },
];

const load = async () =>
  (await import("@/components/playground/balls-world")).makeBalls;

export function Balls() {
  const world = useRef<BallsWorld>(null);
  return (
    <In3d load={load} world={world} label="Three balls in a tray">
      {NAMES.map(({ ball, label }) => (
        // They follow the balls, for the keyboard. The canvas has the pointer.
        <button
          key={ball}
          type="button"
          data-sound="none"
          aria-label={label}
          onClick={() => world.current?.toss(ball)}
          className="pointer-events-none absolute -top-8 -left-8 size-16 rounded-full focus-visible:halo"
        />
      ))}
    </In3d>
  );
}
