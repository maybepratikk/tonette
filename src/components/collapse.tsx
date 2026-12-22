import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Opens to the height of what's in it, and closes to nothing. */
export function Collapse({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 transition-[grid-template-rows,opacity,visibility] ease-out",
        open
          ? "grid-rows-[1fr] duration-250"
          : "invisible grid-rows-[0fr] opacity-0 duration-200",
      )}
    >
      {/* Only cuts above and below: a slider gives a little to the sides. The
          room below is for the halo around the last row. */}
      <div className="-mb-1 min-h-0 overflow-y-clip pb-1">{children}</div>
    </div>
  );
}
