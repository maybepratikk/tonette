"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  IconCheckmark2Medium,
  IconChevronDownMedium,
} from "@/components/icons";
import type { ChoiceControl } from "@/lib/sound/controls";
import { cn } from "@/lib/utils";

/**
 * A setting with more options than fit side by side. It reads like a slider's
 * row, and opens a list that works as the sound picker's does.
 */
export function MenuRow({
  control,
  value,
  original,
  onChange,
}: {
  control: Pick<ChoiceControl, "label" | "name" | "options">;
  value: string;
  original?: string;
  onChange: (value: string) => void;
}) {
  const { options } = control;
  const chosen = options.findIndex((option) => option.value === value);
  const [open, setOpen] = useState(false);
  // Opened or closed from the keyboard, the list doesn't animate.
  const [instant, setInstant] = useState(false);
  const [at, setAt] = useState(chosen);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  const show = (next: boolean, keyboard: boolean) => {
    setInstant(keyboard);
    if (next) setAt(chosen);
    setOpen(next);
  };
  const choose = (index: number, keyboard: boolean) => {
    show(false, keyboard);
    if (index !== chosen) onChange(options[index].value);
  };

  // Scrolls just enough to show the whole list, if the panel's end cuts it.
  useLayoutEffect(() => {
    if (!open) return;
    const panel = root.current!.closest(".overflow-y-auto");
    if (!panel) return;
    const end =
      root.current!.getBoundingClientRect().bottom +
      list.current!.offsetHeight +
      14;
    const over = end - panel.getBoundingClientRect().bottom;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (over > 0)
      panel.scrollBy({
        top: over,
        behavior: instant || still ? "instant" : "smooth",
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.composedPath().includes(root.current!)) return;
      setInstant(false);
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const press = e.key === "Enter" || e.key === " ";
    const last = options.length - 1;
    if (!open) {
      if (!press && e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      show(true, true);
    } else if (press) choose(at, true);
    else if (e.key === "Escape") show(false, true);
    else if (e.key === "ArrowDown") setAt(Math.min(at + 1, last));
    else if (e.key === "ArrowUp") setAt(Math.max(at - 1, 0));
    else if (e.key === "Home") setAt(0);
    else if (e.key === "End") setAt(last);
    else {
      const match = options.findIndex((_, i) =>
        options[(at + 1 + i) % options.length].label
          .toLowerCase()
          .startsWith(e.key.toLowerCase()),
      );
      if (match < 0) return;
      setAt((at + 1 + match) % options.length);
    }
    e.preventDefault();
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={control.name ?? control.label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${at}` : undefined}
        onClick={(e) => {
          // Safari doesn't focus a button that's clicked.
          button.current?.focus({ preventScroll: true });
          show(!open, e.detail === 0);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          // Already closing if a press outside took the focus.
          if (open) show(false, true);
        }}
        className={cn(
          "flex h-9 w-full items-center justify-between rounded-full pr-2 pl-3.5 text-xs inner-ring transition-[background-color] duration-150 ease-out pointer-coarse:h-11",
          open ? "bg-control-hover" : "bg-control hover:bg-control-hover",
        )}
      >
        <span className="text-foreground">{control.label}</span>
        <span
          className={cn(
            "flex items-center gap-1",
            value === original ? "text-muted-foreground" : "text-foreground",
          )}
        >
          {options[chosen]?.label}
          <IconChevronDownMedium
            size={18}
            className={cn(
              "text-muted-foreground transition-[rotate] ease-out",
              instant ? "duration-0" : open ? "duration-180" : "duration-120",
              open && "rotate-180",
            )}
          />
        </span>
      </button>

      <div
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={control.name ?? control.label}
        // Keeps the focus on the button.
        onMouseDown={(e) => e.preventDefault()}
        className={cn(
          "absolute top-full right-0 z-10 mt-1.5 w-40 origin-top-right rounded-[20px] bg-toast p-1 inner-ring ease-out",
          instant
            ? "transition-none"
            : "transition-[opacity,scale,display] transition-discrete",
          open
            ? "duration-180 starting:scale-95 starting:opacity-0"
            : "hidden scale-95 opacity-0 duration-120",
        )}
      >
        {options.map((option, i) => (
          <div
            key={option.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === chosen}
            onPointerMove={(e) => {
              // Not when the panel scrolls under a still pointer.
              if (e.movementX || e.movementY) setAt(i);
            }}
            onClick={() => choose(i, false)}
            className={cn(
              "flex h-8 cursor-pointer items-center justify-between rounded-2xl pr-2 pl-3 text-xs text-foreground select-none pointer-coarse:h-10",
              i === at && "bg-fill",
            )}
          >
            {option.label}
            {i === chosen && (
              <IconCheckmark2Medium
                size={18}
                className="text-muted-foreground"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
