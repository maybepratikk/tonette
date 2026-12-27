"use client";

import { useRef, useState } from "react";
import { snap, toPosition, toValue, type Slider } from "@/lib/sound/controls";
import { cn } from "@/lib/utils";

// How far the pointer moves before it's a drag. A finger might be scrolling,
// and a press on the value might be to type one.
const DRAG_START = { touch: 6, mouse: 3 };

/** How far the row gives when it's dragged past an end, in pixels. */
const give = (past: number) =>
  Math.sign(past) * Math.min(Math.sqrt(Math.abs(past)) * 0.5, 5);

// Roughly how wide the row is at its narrowest, and its words, in pixels.
const ROW = 260;
const reach = (text: string) => 26 + text.length * 6.6;

/**
 * A slider as one full row: its name, its value, and the fill behind them.
 * Drag anywhere on it, press to jump, double-click to put it back, or click
 * the value to type one. A range input underneath gives it the keyboard and
 * screen readers.
 */
export function SliderRow({
  control,
  value,
  original,
  onChange,
  onReset = () => onChange(original),
  className,
}: {
  control: Slider;
  value: number;
  original: number;
  onChange: (value: number) => void;
  /** What a double-click does, when that's more than going back. */
  onReset?: () => void;
  className?: string;
}) {
  const { label, min, max, step, log, unit } = control;
  const row = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const press = useRef<{
    pointer: number;
    x: number;
    dragging: boolean;
    onValue: boolean;
  } | null>(null);
  // The fill glides to a new value, but stays with the pointer and the keys.
  const [instant, setInstant] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  // Pressed or dragged, it has the focus for the arrow keys, but no halo
  // until one is used.
  const [pointed, setPointed] = useState(false);

  const shown = unit.format(value);
  const position = toPosition(control, value);
  // The fill grows from the middle for controls that go both ways.
  const from = min < 0 ? toPosition(control, 0) : 0;
  const left = Math.min(from, position) * 100;
  const right = (1 - Math.max(from, position)) * 100;
  // The handle steps aside for the words.
  const at = position * ROW;
  const covered = at < reach(label) || at > ROW - reach(shown);

  const change = (next: number) => {
    if (next !== value) onChange(next);
  };

  const follow = (e: React.PointerEvent) => {
    const box = row.current!;
    const width = box.offsetWidth;
    const x = e.clientX - box.parentElement!.getBoundingClientRect().left;
    change(toValue(control, x / width));
    const past = Math.min(x, 0) || Math.max(x - width, 0);
    box.style.translate = past ? `${give(past)}px` : "";
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // A second finger waits its turn.
    if (e.button !== 0 || press.current || e.target === field.current) return;
    const touch = e.pointerType === "touch";
    const onValue = e.clientX > field.current!.getBoundingClientRect().left;
    press.current = {
      pointer: e.pointerId,
      x: e.clientX,
      dragging: false,
      onValue,
    };
    if (touch || onValue) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    follow(e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = press.current;
    if (now?.pointer !== e.pointerId) return;
    // Let go of outside the row, before it was a drag.
    if (!e.buttons) return onPointerEnd(e);
    if (!now.dragging) {
      const start = e.pointerType === "touch" ? "touch" : "mouse";
      if (Math.abs(e.clientX - now.x) < DRAG_START[start]) return;
      now.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setInstant(true);
    }
    follow(e);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const now = press.current;
    if (now?.pointer !== e.pointerId) return;
    press.current = null;
    if (e.type === "pointerup" && !now.dragging) {
      if (now.onValue) field.current!.focus();
      else if (e.pointerType === "touch") follow(e);
    }
    setInstant(false);
    row.current!.style.translate = "";
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (/^(Arrow|Page|Home|End)/.test(e.key)) setPointed(false);
    const direction = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
    }[e.key];
    if (!direction) return;
    e.preventDefault();
    setInstant(true);
    // About a hundred presses from end to end, ten with Shift.
    const size = e.shiftKey ? 0.1 : 0.01;
    const jump = toValue(control, position + direction * size);
    const next = jump === value ? value + direction * step : jump;
    change(Number(Math.min(Math.max(next, min), max).toFixed(3)));
  };

  const commit = () => {
    const typed = draft === null ? NaN : unit.parse(draft);
    if (Number.isFinite(typed)) change(snap(control, typed));
    setDraft(null);
  };

  const glide = instant
    ? "transition-none"
    : "duration-200 ease-out motion-reduce:transition-none";

  return (
    <div className={className}>
      <div
        ref={row}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDoubleClick={(e) => e.target !== field.current && onReset()}
        onClick={() => {
          if (field.current?.matches(":focus")) return;
          range.current?.focus({ preventScroll: true });
          setPointed(true);
        }}
        className={cn(
          "group relative flex h-9 cursor-ew-resize touch-pan-y items-center justify-between overflow-hidden rounded-full bg-control px-3.5 text-xs inner-ring transition-[background-color,translate] select-none hover:bg-control-hover motion-reduce:translate-none! pointer-coarse:h-11",
          !pointed && "has-[[type=range]:focus-visible]:halo",
          glide,
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 bg-fill transition-[clip-path]",
            glide,
          )}
          style={{ clipPath: `inset(0 ${right}% 0 ${left}%)` }}
        />
        <span
          aria-hidden
          className={cn("absolute inset-0 transition-[translate]", glide)}
          style={{ translate: `${position * 100}%` }}
        >
          <span
            className={cn(
              "absolute inset-y-2.5 -left-1.5 w-0.5 rounded-full bg-knob transition-[opacity,scale,background-color] duration-150 ease-out group-hover:bg-foreground group-active:scale-y-125",
              covered && "scale-y-50 opacity-0",
            )}
          />
        </span>
        <span aria-hidden className="relative text-foreground">
          {label}
        </span>
        <input
          ref={field}
          type="text"
          aria-label={`${control.name ?? label}, typed`}
          // The slider already covers the keyboard.
          tabIndex={-1}
          autoComplete="off"
          spellCheck={false}
          value={draft ?? shown}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key !== "Escape" || draft === null) return;
            e.preventDefault();
            setDraft(null);
          }}
          className={cn(
            "pointer-events-none relative h-full w-18 bg-transparent text-right tabular-nums transition-colors duration-150 ease-out focus:pointer-events-auto focus:cursor-text focus:text-foreground focus:select-text focus-visible:outline-0 pointer-coarse:focus:text-base",
            value === original ? "text-muted-foreground" : "text-foreground",
          )}
        />
        <input
          ref={range}
          type="range"
          // It's heard through what it changes.
          data-sound="none"
          aria-label={control.name ?? label}
          aria-valuetext={shown}
          min={min}
          max={max}
          step={log ? "any" : step}
          value={value}
          onKeyDown={onKeyDown}
          onBlur={(e) => {
            setInstant(false);
            // Going to another window and back isn't leaving it.
            const root = e.target.getRootNode() as Document | ShadowRoot;
            if (root.activeElement !== e.target) setPointed(false);
          }}
          onChange={(e) => change(snap(control, Number(e.target.value)))}
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      </div>
    </div>
  );
}
