"use client";

import { useEffect, useRef, useState } from "react";
import { sceneClass } from "@/components/playground/scene";
import { cn } from "@/lib/utils";

/** A scene the 3D library draws. */
export interface World {
  /** Moves everything on, and says whether anything still moves. */
  step: (seconds: number) => boolean;
  resize: () => void;
  dispose: () => void;
}

export interface Start {
  canvas: HTMLCanvasElement;
  box: HTMLElement;
  /** Starts the frames again, after they stopped. */
  wake: () => void;
}

/**
 * A box for a 3D scene. The library comes when the box is about to be seen,
 * frames are drawn only while it is and something moves, and both are given
 * back when the page is left.
 */
export function In3d<W extends World>({
  load,
  label,
  world,
  className = sceneClass,
  children,
}: {
  load: () => Promise<(start: Start) => W>;
  label: string;
  world: React.RefObject<W | null>;
  /** Its box, when it isn't one of the playground's. */
  className?: string;
  children?: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<
    "waiting" | "ready" | "missing" | "failed"
  >("waiting");

  useEffect(() => {
    let gone = false;
    let asked = false;
    let seen = false;
    let frame = 0;
    let before = 0;
    const run = (now: number) => {
      const seconds = before ? Math.min((now - before) / 1000, 0.05) : 1 / 60;
      before = now;
      const moving = world.current!.step(seconds);
      if (moving && seen) frame = requestAnimationFrame(run);
      else frame = before = 0;
    };
    const wake = () => {
      if (seen && !frame && world.current) frame = requestAnimationFrame(run);
    };
    const start = async () => {
      asked = true;
      let make: Awaited<ReturnType<typeof load>>;
      try {
        make = await load();
      } catch {
        // No connection, or the site has been updated since.
        setState("missing");
        return;
      }
      if (gone) return;
      try {
        world.current = make({
          canvas: canvas.current!,
          box: box.current!,
          wake,
        });
        world.current.resize();
        setState("ready");
        wake();
      } catch {
        setState("failed");
      }
    };
    const soon = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (isIntersecting && !asked) void start();
      },
      { rootMargin: "400px" },
    );
    const onScreen = new IntersectionObserver(([{ isIntersecting }]) => {
      seen = isIntersecting;
      if (seen) wake();
      else {
        cancelAnimationFrame(frame);
        frame = before = 0;
      }
    });
    const size = new ResizeObserver(() => {
      world.current?.resize();
      wake();
    });
    soon.observe(box.current!);
    onScreen.observe(box.current!);
    size.observe(box.current!);
    // After the world has put itself back together, which is asked first.
    const restored = () => setTimeout(wake);
    const drawn = canvas.current!;
    drawn.addEventListener("webglcontextrestored", restored);
    return () => {
      drawn.removeEventListener("webglcontextrestored", restored);
      gone = true;
      soon.disconnect();
      onScreen.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      world.current?.dispose();
      world.current = null;
    };
  }, [load, world]);

  return (
    <div ref={box} role="group" aria-label={label} className={className}>
      <canvas
        ref={canvas}
        aria-hidden
        className={cn(
          "absolute inset-0 size-full touch-pan-y transition-opacity duration-300 ease-out",
          state !== "ready" && "opacity-0",
        )}
      />
      {state === "failed" && (
        <p className="absolute inset-0 flex items-center justify-center text-body">
          This one needs WebGL, which is off in this browser.
        </p>
      )}
      {state === "missing" && (
        <p className="absolute inset-0 flex items-center justify-center text-body">
          This one didn’t load. Reload the page to try again.
        </p>
      )}
      {state !== "failed" && state !== "missing" && children}
    </div>
  );
}
