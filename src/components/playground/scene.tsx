"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Every scene is drawn in this space, and scaled to its box. */
const WIDTH = 640;
const HEIGHT = 360;

/**
 * The box a scene is in: 16 by 9, and 4 by 3 on phones, where the sides are
 * cut. So what matters stays within the middle 480 of its 640.
 */
export const sceneClass =
  "relative aspect-[4/3] w-full overflow-hidden select-none sm:aspect-video will-change-transform";

/**
 * A scene made of elements. The middle of the box is its zero. One that needs
 * more of the width than phones show says how much, and is smaller there.
 */
export function useStage(fit = 480) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const scale = useRef(1);
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const { width, height } = contentRect;
      scale.current = Math.min(height / HEIGHT, width / fit);
      // Can come in after the scene has gone.
      if (inner.current) inner.current.style.scale = `${scale.current}`;
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [fit]);
  /** Where a pointer is, in the scene's own space. */
  const locate = useCallback((e: { clientX: number; clientY: number }) => {
    const { left, top, width, height } = box.current!.getBoundingClientRect();
    return {
      x: (e.clientX - left - width / 2) / scale.current,
      y: (e.clientY - top - height / 2) / scale.current,
    };
  }, []);
  return { box, inner, locate };
}

/** The scene's own space, which `useStage` scales. */
export function Inner({
  ref,
  className,
  children,
}: {
  ref: React.Ref<HTMLDivElement>;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      ref={ref}
      className={cn("pointer-events-none absolute top-1/2 left-1/2", className)}
    >
      {children}
    </div>
  );
}

/** A drawing in the scene's own space, with zero in its middle. */
export function Drawing({
  className,
  children,
  ...props
}: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox={`${-WIDTH / 2} ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      className={cn("absolute overflow-visible", className)}
      style={{ left: -WIDTH / 2, top: -HEIGHT / 2 }}
      {...props}
    >
      {children}
    </svg>
  );
}

/** Semitones of a scale without a wrong note, however it's played. */
const SCALE = [0, 2, 4, 7, 9];
export const note = (step: number) =>
  SCALE[((step % 5) + 5) % 5] + Math.floor(step / 5) * 12;
