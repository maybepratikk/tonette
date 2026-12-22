"use client";

import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export const FIELD =
  "w-full bg-control px-4 inner-ring text-base text-foreground placeholder:text-muted-foreground sm:text-sm";

/** How far "off", "close" and "delete" drop below the sound they undo. */
export const LOWER = { transpose: -5 };

/** Things to do in a while, dropped if the example goes away or `clear`s. */
export function useLater() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);
  const later = useCallback((ms: number, action: () => void) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      action();
    }, ms);
    timers.current.add(timer);
  }, []);
  useEffect(() => clear, [clear]);
  return { later, clear };
}

/** A bar filled from 0 to 1. */
export function Meter({
  label,
  value,
  step,
}: {
  label: string;
  value: number;
  /** For one that fills in steps: how far apart they are, in milliseconds. */
  step?: number;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value * 100)}
      className="h-1.5 w-full overflow-hidden rounded-full bg-fill"
    >
      <div
        className={cn(
          "h-full rounded-full bg-primary transition-[translate]",
          // Steps run into each other, and starting over doesn't rewind.
          step ? "ease-linear" : "duration-250 ease-out",
        )}
        style={{
          translate: `${(value - 1) * 100}%`,
          transitionDuration: step ? `${value ? step : 0}ms` : undefined,
        }}
      />
    </div>
  );
}
