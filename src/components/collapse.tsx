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
        "grid transition-[grid-template-rows,opacity,visibility] ease-out",
        open
          ? "grid-rows-[1fr] duration-250"
          : "invisible grid-rows-[0fr] opacity-0 duration-200",
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
