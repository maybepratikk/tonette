import { cn } from "@/lib/utils";

/**
 * The track and thumb of a switch. The button around it carries the role, and
 * the `group/switch` class, so the thumb leans the way it's about to go.
 */
export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-5 w-8.5 shrink-0 rounded-full p-0.5 transition-colors duration-200 ease-out",
        on ? "bg-primary" : "bg-fill inner-ring",
      )}
    >
      <span
        className={cn(
          "size-4 rounded-full transition-[translate,scale,background-color] duration-200 ease-out group-active/switch:scale-x-115 motion-reduce:transition-colors",
          on
            ? "origin-right translate-x-3.5 bg-primary-foreground"
            : "origin-left bg-knob",
        )}
      />
    </span>
  );
}
