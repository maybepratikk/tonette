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
import { IconCheckmark1Small, IconChevronDownSmall } from "@/components/icons";
import { soundGroups } from "@/lib/examples";
import { soundNames, type SoundId } from "@/lib/sounds";
import { useStudio } from "@/lib/store";
import { cn, inertWhen } from "@/lib/utils";

/** A sound, all of them, or a part of an app that has one of its own. */
export type Choice = SoundId | "all" | `part:${string}`;

const known = soundGroups.flatMap(({ sounds }) => sounds);

// How long typed letters add up to one word, in milliseconds.
const TYPING = 600;
// What stays in view above an option, so a group's first keeps its title.
const ABOVE = 36;
const BELOW = 4;

/**
 * Picks all sounds or one of them, from a list grouped like the page, with a
 * dot on the edited ones. The focus
 * stays on the button, and the arrows, letters and Enter work as they do in
 * the device's own menus.
 */
export function SoundPicker({
  value,
  onChange,
  fadeClass,
  inert,
  children,
}: {
  value: Choice;
  onChange: (choice: Choice) => void;
  /** For all but the name, which stays when the panel closes. */
  fadeClass: string;
  inert: boolean;
  /** The name. */
  children: ReactNode;
}) {
  const { detached, parts, picked } = useStudio();
  const inApp = new Map<Choice, string>(
    Object.entries({
      ...(picked && { [picked.key]: picked.part }),
      ...parts,
    }).map(([key, { label }]) => [`part:${key}`, label]),
  );
  const order: Choice[] = ["all", ...inApp.keys(), ...known];
  const nameOf = (choice: Choice) =>
    choice === "all"
      ? "All sounds"
      : (inApp.get(choice) ?? soundNames[choice as SoundId]);
  const [open, setOpen] = useState(false);
  // Opened or closed from the keyboard, the list doesn't animate.
  const [instant, setInstant] = useState(false);
  const [at, setAt] = useState<Choice>(value);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const id = useId();
  const optionId = (sound: Choice) => `${id}-${sound}`;

  const show = (next: boolean, keyboard: boolean) => {
    setInstant(keyboard);
    if (next) setAt(value);
    setOpen(next);
  };
  const choose = (sound: Choice, keyboard: boolean) => {
    show(false, keyboard);
    onChange(sound);
  };

  const scrollTo = (sound: Choice, center = false) => {
    const box = list.current!;
    const option = box.querySelector<HTMLElement>(
      `#${CSS.escape(optionId(sound))}`,
    )!;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (center) box.scrollTop = (top + bottom - box.clientHeight) / 2;
    else if (top - ABOVE < box.scrollTop) box.scrollTop = top - ABOVE;
    else if (bottom + BELOW > box.scrollTop + box.clientHeight)
      box.scrollTop = bottom + BELOW - box.clientHeight;
  };

  // Opens on the current sound.
  useLayoutEffect(() => {
    if (open) scrollTo(value, true);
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

  const move = (index: number) => {
    const next = order[Math.min(Math.max(index, 0), order.length - 1)];
    setAt(next);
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

  const option = (choice: Choice) => (
    <div
      key={choice}
      id={optionId(choice)}
      role="option"
      aria-selected={choice === value}
      onPointerMove={(e) => {
        // Not when the list scrolls under a still pointer.
        if (e.movementX || e.movementY) setAt(choice);
      }}
      onClick={() => choose(choice, false)}
      className={cn(
        "flex h-8 cursor-pointer items-center gap-2 rounded-full pr-2 pl-3 text-[13px] text-foreground select-none pointer-coarse:h-10",
        choice === at && "bg-fill",
      )}
    >
      {nameOf(choice)}
      {choice in detached && detached[choice as SoundId] && (
        <span className="size-1.5 rounded-full bg-muted-foreground">
          <span className="sr-only">, partly detached</span>
        </span>
      )}
      {choice === value && (
        <IconCheckmark1Small
          size={16}
          className="ml-auto text-muted-foreground"
        />
      )}
    </div>
  );

  return (
    <div
      ref={root}
      {...inertWhen(inert)}
      className="relative z-10 mr-auto min-w-0"
    >
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label="Sound to edit"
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
        className="group/picker relative flex h-8 max-w-full items-center gap-1.5 rounded-full pr-2.5 pl-3.5 text-sm font-[475] whitespace-nowrap text-foreground transition-[scale] duration-150 ease-out active:scale-[0.97] pointer-coarse:h-10"
      >
        <span
          aria-hidden
          className={cn(
            fadeClass,
            "absolute inset-0 rounded-full inner-ring transition-[background-color] duration-150 ease-out",
            open ? "bg-fill" : "bg-control group-hover/picker:bg-control-hover",
          )}
        />
        {children}
        <span
          aria-hidden
          className={cn(fadeClass, "shrink-0 text-muted-foreground")}
        >
          <IconChevronDownSmall
            size={16}
            className={cn(
              "transition-[rotate] ease-out",
              instant ? "duration-0" : open ? "duration-180" : "duration-120",
              open && "rotate-180",
            )}
          />
        </span>
      </button>

      <div
        // Keeps the focus on the button.
        onMouseDown={(e) => e.preventDefault()}
        className={cn(
          "absolute top-full left-0 mt-1.5 w-52 origin-top-left overflow-hidden rounded-[20px] bg-toast inner-ring ease-out",
          instant
            ? "transition-none"
            : "transition-[opacity,scale,display] transition-discrete",
          open
            ? "duration-180 starting:scale-95 starting:opacity-0"
            : "hidden scale-95 opacity-0 duration-120",
        )}
      >
        <div
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label="Sounds"
          className="relative max-h-[min(22rem,calc(100cqh-4.5rem))] quiet-scrollbar overflow-y-auto overscroll-contain p-1"
        >
          {option("all")}
          {[
            ...(inApp.size
              ? [{ title: "In your app", sounds: [...inApp.keys()] }]
              : []),
            ...soundGroups,
          ].map(({ title, sounds }) => (
            <div key={title} role="group" aria-label={title} className="mt-2">
              <div
                aria-hidden
                className="flex h-7 items-center px-3 text-xs text-muted-foreground"
              >
                {title}
              </div>
              {sounds.map(option)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
