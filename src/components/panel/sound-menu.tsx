"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { IconCheckmark2Medium } from "@/components/icons";
import { cn, inertWhen } from "@/lib/utils";

// How long typed letters add up to one word, in milliseconds.
const TYPING = 600;
// What stays in view above an option, so a group's first keeps its title.
const ABOVE = 36;
const BELOW = 4;
// How far the list stays from the panel's edges.
const EDGE = 8;
// With this much room it can stay under its button. That's seven of them.
const ROOM = 240;

export interface MenuGroup<T extends string> {
  title?: string;
  /** Set apart, for what only leads to more. */
  quiet?: boolean;
  items: readonly T[];
}

/**
 * A button with a list, for picking a sound. The focus stays on the button,
 * and the arrows, letters and Enter work as they do in the device's own menus.
 */
export function SoundMenu<T extends string>({
  label,
  value,
  groups,
  nameOf,
  afterName,
  onChange,
  onPoint,
  onClose,
  inert = false,
  over = false,
  below = false,
  className,
  buttonClassName,
  menuClassName,
  listLabel = "Sounds",
  children,
}: {
  /** What it picks, for screen readers. */
  label: string;
  value: T;
  groups: readonly MenuGroup<T>[];
  nameOf: (choice: T) => string;
  afterName?: (choice: T) => ReactNode;
  /** Gives true to stay open, with other groups. */
  onChange: (choice: T) => boolean | void;
  /** The option pointed at or reached with the arrows, and null for none. */
  onPoint?: (choice: T | null) => void;
  onClose?: () => void;
  inert?: boolean;
  /**
   * Lies over the panel, wherever it fits, and as wide as its button. The panel
   * scrolls, so it can't be inside with the button. Otherwise it's below.
   */
  over?: boolean;
  /** Over the panel, but only from its button down, if there's any room. */
  below?: boolean;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  /** What's in the list, for screen readers. */
  listLabel?: string;
  children: (state: { open: boolean; instant: boolean }) => ReactNode;
}) {
  const order = groups.flatMap(({ items }) => items);
  const [open, setOpen] = useState(false);
  // Opened or closed from the keyboard, the list doesn't animate.
  const [instant, setInstant] = useState(false);
  const [at, setAt] = useState<T>(value);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const id = useId();
  const optionId = (choice: T) => `${id}-${choice}`;

  const show = (next: boolean, keyboard: boolean) => {
    setInstant(keyboard);
    // Nothing may be chosen yet.
    if (next) setAt(order.includes(value) ? value : order[0]);
    else {
      onPoint?.(null);
      onClose?.();
    }
    setOpen(next);
  };
  const choose = (choice: T, keyboard: boolean) => {
    if (onChange(choice)) return;
    show(false, keyboard);
  };

  const scrollTo = (choice: T, center = false) => {
    const box = list.current!;
    const option = box.querySelector<HTMLElement>(
      `#${CSS.escape(optionId(choice))}`,
    );
    if (!option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (center) box.scrollTop = (top + bottom - box.clientHeight) / 2;
    else if (top - ABOVE < box.scrollTop) box.scrollTop = top - ABOVE;
    else if (bottom + BELOW > box.scrollTop + box.clientHeight)
      box.scrollTop = bottom + BELOW - box.clientHeight;
  };

  // Opens on what's chosen, and does so again when it has other groups.
  const amount = order.length;
  const [had, setHad] = useState(amount);
  if (had !== amount) {
    setHad(amount);
    if (!order.includes(at)) setAt(order.includes(value) ? value : order[0]);
  }
  // What it lies over is only there once this is on the page.
  const [room, setRoom] = useState<Element | null>(null);
  useLayoutEffect(() => {
    if (over) setRoom(root.current!.closest("[data-menu-room]"));
  }, [over]);
  useLayoutEffect(() => {
    if (!open) return;
    if (room) {
      const { style } = box.current!;
      const all = room.getBoundingClientRect();
      const own = root.current!.getBoundingClientRect();
      // Also as it's cut off, which is less than the room it has.
      const under = all.bottom - own.bottom - 6 - EDGE;
      const height = Math.min(
        list.current!.scrollHeight,
        below && under >= ROOM ? under : all.height - EDGE * 2,
      );
      const lowest = all.height - EDGE - height;
      const top = Math.max(Math.min(own.bottom - all.top + 6, lowest), EDGE);
      const middle = own.top - all.top + own.height / 2;
      style.top = `${top}px`;
      style.left = `${own.left - all.left}px`;
      style.width = `${own.width}px`;
      style.transformOrigin = `50% ${Math.max(middle - top, 0)}px`;
      list.current!.style.maxHeight = `${height}px`;
    }
    scrollTo(value, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, amount]);

  const close = useRef(show);
  useEffect(() => {
    close.current = show;
  });
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      const path = e.composedPath();
      if (!path.includes(root.current!) && !path.includes(box.current!))
        close.current(false, false);
    };
    document.addEventListener("pointerdown", away, true);
    room?.addEventListener("scroll", away, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      room?.removeEventListener("scroll", away, true);
    };
  }, [open, room]);

  const point = (choice: T) => {
    if (choice === at) return;
    setAt(choice);
    onPoint?.(choice);
  };
  const move = (index: number) => {
    const next = order[Math.min(Math.max(index, 0), order.length - 1)];
    point(next);
    scrollTo(next);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const typing = e.timeStamp - typed.current.time < TYPING;
    const letter = e.key.length === 1 && (e.key !== " " || (open && typing));
    const press = e.key === "Enter" || e.key === " ";

    if (!open) {
      if (!press && e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      show(true, true);
      return;
    }
    const index = order.indexOf(at);
    if (letter) {
      const text =
        (typing ? typed.current.text : "") + e.key.toLocaleLowerCase();
      typed.current = { text, time: e.timeStamp };
      // One letter goes on to the next match, more narrow it down.
      const from = text.length === 1 ? index + 1 : index;
      const match = order.findIndex((_, i) =>
        nameOf(order[(from + i) % order.length])
          .toLocaleLowerCase()
          .startsWith(text),
      );
      if (match >= 0) move((from + match) % order.length);
    } else if (press) choose(at, true);
    else if (e.key === "Escape") show(false, true);
    else if (e.key === "ArrowDown") move(index + 1);
    else if (e.key === "ArrowUp") move(index - 1);
    else if (e.key === "PageDown") move(index + 8);
    else if (e.key === "PageUp") move(index - 8);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(order.length - 1);
    else return;
    e.preventDefault();
  };

  const option = (choice: T, quiet = false) => (
    <div
      key={choice}
      id={optionId(choice)}
      role="option"
      aria-selected={choice === value}
      onPointerMove={(e) => {
        // Not when the list scrolls under a still pointer.
        if (e.movementX || e.movementY) point(choice);
      }}
      onClick={() => choose(choice, false)}
      className={cn(
        "flex h-8 cursor-pointer items-center gap-2 rounded-2xl pr-1 pl-2.5 text-[13px] text-foreground select-none pointer-coarse:h-10",
        quiet && "text-muted-foreground",
        choice === at && "bg-fill",
      )}
    >
      {nameOf(choice)}
      {afterName?.(choice)}
      {choice === value && (
        <IconCheckmark2Medium
          size={18}
          className="ml-auto text-muted-foreground"
        />
      )}
    </div>
  );

  const menu = (
    <div
      ref={box}
      // Keeps the focus on the button.
      onMouseDown={(e) => e.preventDefault()}
      className={cn(
        "absolute overflow-hidden rounded-[20px] bg-toast inner-ring ease-out",
        room ? "z-20" : "top-full left-0 mt-1.5 w-52 origin-top-left",
        instant
          ? "transition-none"
          : "transition-[opacity,scale,display] transition-discrete",
        open
          ? "duration-180 starting:scale-95 starting:opacity-0"
          : "hidden scale-95 opacity-0 duration-120",
        menuClassName,
      )}
    >
      <div
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={listLabel}
        className={cn(
          "relative quiet-scrollbar overflow-y-auto overscroll-contain p-1",
          !over && "max-h-[min(22rem,calc(100cqh-4.5rem))]",
        )}
      >
        {groups.map(({ title, items, quiet }, i) =>
          title ? (
            <div key={title} role="group" aria-label={title} className="mt-2">
              <div
                aria-hidden
                className="flex h-7 items-center px-2.5 text-xs text-muted-foreground"
              >
                {title}
              </div>
              {items.map((choice) => option(choice))}
            </div>
          ) : (
            <div key={i} role="presentation" className={cn(quiet && "mt-1")}>
              {items.map((choice) => option(choice, quiet))}
            </div>
          ),
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={root}
      {...inertWhen(inert)}
      className={cn("relative", open && "z-20", className)}
    >
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? optionId(at) : undefined}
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
        className={buttonClassName}
      >
        {children({ open, instant })}
      </button>

      {room ? createPortal(menu, room) : menu}
    </div>
  );
}
