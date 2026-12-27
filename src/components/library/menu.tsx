"use client";

import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";

/** One of a few things to press in a list. 4px in from a menu's edge, or 8px in
    a card, its corners follow theirs. */
export const rowClass =
  "flex h-10 items-center gap-3 rounded-[20px] px-3.5 text-sm text-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-control active:scale-[0.98] in-[[popover]]:hover:bg-fill pointer-coarse:h-11";

/**
 * A button with a list under it. The browser opens it, closes it when someone
 * presses elsewhere, and does both before the page has loaded. One that can't
 * put it under the button has it in the middle.
 */
export function Menu({
  id,
  button,
  as,
  atEnd = false,
  className,
  note,
  children,
}: {
  id: string;
  /** What's in the button. */
  button: ReactNode;
  as: "primary" | "quiet";
  /** In line with the button's right edge, for one at the end of the page's head. */
  atEnd?: boolean;
  className?: string;
  /** What to know about it, or to do next. */
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className={buttonClass(as, className)}
        style={{ anchorName: `--${id}` }}
      >
        {button}
      </button>
      <div
        id={id}
        popover="auto"
        onToggle={(e) => {
          if (e.newState === "open") track("library_get", { way: id });
        }}
        style={{ positionAnchor: `--${id}` }}
        className={cn(
          "m-auto w-[min(300px,calc(100vw-2rem))] rounded-3xl bg-toast p-1 text-left text-foreground opacity-0 inner-ring transition-[opacity,scale,display,overlay] transition-discrete duration-120 ease-out not-open:scale-95 open:opacity-100 open:duration-180 supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:my-2 supports-[position-area:bottom]:[position-try-fallbacks:flip-block] open:starting:scale-95 open:starting:opacity-0",
          atEnd
            ? "supports-[position-area:bottom]:origin-top-right supports-[position-area:bottom]:[position-area:bottom_span-left]"
            : "supports-[position-area:bottom]:mx-4 supports-[position-area:bottom]:origin-top supports-[position-area:bottom]:[position-area:bottom]",
        )}
      >
        {children}
        <p className="px-3.5 pt-2 pb-3 text-[13px]/[1.5] text-balance text-muted-foreground">
          {note}
        </p>
      </div>
    </>
  );
}
