import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A button's content that gives way to another for a moment. Both take up
 * room, so the button keeps its size, and a slight blur turns the two into
 * one change instead of an overlap.
 */
export function Swap({
  swapped,
  children,
  to,
}: {
  swapped: boolean;
  children: ReactNode;
  to: ReactNode;
}) {
  return (
    <span className="grid place-items-center">
      {[children, to].map((content, i) => {
        const shown = swapped === (i === 1);
        return (
          <span
            key={i}
            aria-hidden={!shown}
            className={cn(
              "col-start-1 row-start-1 flex items-center gap-1.5 transition-[opacity,filter,scale] duration-200 ease-out motion-reduce:transition-opacity",
              !shown && "scale-95 opacity-0 blur-[2px]",
            )}
          >
            {content}
          </span>
        );
      })}
    </span>
  );
}
