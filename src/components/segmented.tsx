"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/** One choice from a few, side by side. The highlight slides between them. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  onPress,
  bare = false,
  silent = false,
  className,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Every press, including on the one already chosen. */
  onPress?: () => void;
  /** Without its own track, for when it already sits on a control. */
  bare?: boolean;
  /** Without the page's own sound, for when choosing plays another. */
  silent?: boolean;
  className?: string;
}) {
  const name = useId();
  const chosen = options.findIndex((option) => option.value === value);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "text-xs",
        !bare && "rounded-full bg-control p-1 inner-ring",
        className,
      )}
    >
      <div className="relative flex">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full bg-fill inner-ring transition-[translate] duration-200 ease-out motion-reduce:transition-none"
          style={{
            width: `${100 / options.length}%`,
            translate: `${chosen * 100}%`,
          }}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative flex h-7 flex-1 basis-0 items-center justify-center rounded-full transition-[color,scale] duration-150 ease-out active:scale-[0.97] has-focus-visible:halo pointer-coarse:h-9",
              option.value === value
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              data-sound={silent ? "none" : undefined}
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              onClick={onPress}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
