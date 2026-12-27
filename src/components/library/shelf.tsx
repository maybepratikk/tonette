"use client";

import { useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { track } from "@/lib/site/track";

/** A grid of cards, with the first few in view and a button for the rest. */
export function Shelf<T>({
  items,
  keyOf,
  first,
  isOpen,
  what,
  isLate = false,
  children,
}: {
  items: T[];
  keyOf: (item: T) => string;
  /** How many are in view at first. */
  first: number;
  /** All of them, as when someone searched. */
  isOpen: boolean;
  /** What they are, in the button. */
  what: string;
  /** The rest aren't in the page until they're asked for, as nothing finds them. */
  isLate?: boolean;
  children: (item: T) => ReactNode;
}) {
  const [isAll, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const isWhole = isOpen || isAll;
  return (
    <div ref={top} className="scroll-mt-20">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(isLate && !isWhole ? items.slice(0, first) : items).map((item, i) => (
          <div
            key={keyOf(item)}
            hidden={!isWhole && i >= first}
            className="contents"
          >
            {children(item)}
          </div>
        ))}
      </div>
      {!isOpen && items.length > first && (
        <div className="flex justify-center pt-6">
          <button
            type="button"
            aria-expanded={isAll}
            onClick={() => {
              if (!isAll) track("library_show_all", { what });
              setAll(!isAll);
              // Or the page would end somewhere far below it.
              if (isAll) top.current!.scrollIntoView();
            }}
            className={buttonClass("quiet")}
          >
            {isAll ? "Show fewer" : `Show all ${items.length} ${what}`}
          </button>
        </div>
      )}
    </div>
  );
}
