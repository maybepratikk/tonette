"use client";

import { useRef, type KeyboardEvent } from "react";
import type { BricksWorld } from "@/components/playground/bricks-world";
import { In3d } from "@/components/playground/in-3d";

const NAMES = [
  "Blue brick",
  "White brick",
  "Red brick",
  "Yellow brick",
  "Green brick",
  "Long white brick",
  "Small red brick",
];

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const load = async () =>
  (await import("@/components/playground/bricks-world")).makeBricks;

export function Bricks() {
  const world = useRef<BricksWorld>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    // With none up, the arrows scroll the page.
    if (!world.current?.isUp()) return;
    const arrow = ARROWS[e.key];
    if (arrow) world.current.nudge(...arrow);
    else if (e.key.toLowerCase() === "r") world.current.turn();
    else if (e.key === "Escape") world.current.cancel();
    else return;
    e.preventDefault();
  };
  return (
    <In3d
      load={load}
      world={world}
      label="Bricks on a plate. Enter picks one up and puts it down, the arrow keys move it, and R turns it."
    >
      {NAMES.map((name, i) => (
        <button
          key={name}
          type="button"
          data-sound="none"
          aria-label={name}
          onClick={() => world.current?.take(i)}
          onKeyDown={onKeyDown}
          onBlur={() => world.current?.leave()}
          className="pointer-events-none absolute -top-7 -left-7 size-14 rounded-full focus-visible:halo"
        />
      ))}
    </In3d>
  );
}
