"use client";

import { useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconArrowUndoUp,
  IconCheckmark2Medium,
  IconCrossMedium,
  IconLock,
  IconSquareBehindSquare1,
  IconUnlocked,
} from "@/components/icons";
import { Swap } from "@/components/swap";
import { down, up } from "@/lib/sound/sounds";
import { trigger } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { FIELD, useLater } from "./shared";

export function Typing() {
  return (
    <textarea
      rows={3}
      aria-label="Try typing"
      placeholder="Type something"
      // It plays its own, with a lower one for a new line.
      data-sound="none"
      onClick={() => trigger("type")}
      onInput={(e) => {
        const { inputType } = e.nativeEvent as InputEvent;
        if (inputType?.startsWith("delete")) trigger("type", down("type"));
        else if (inputType === "insertLineBreak")
          trigger("type", { ...up("type", -4), gain: 1.3 });
        else trigger("type");
      }}
      className={cn(FIELD, "resize-none rounded-[20px] py-3")}
    />
  );
}

const TASKS = ["Pick a pitch", "Shorten the decay", "Turn it down a little"];

export function Checklists() {
  const [done, setDone] = useState<string[]>([TASKS[0]]);
  return (
    <div className="flex w-full max-w-60 flex-col">
      {TASKS.map((task) => {
        const checked = done.includes(task);
        return (
          <label
            key={task}
            className="group/check flex items-center gap-3 rounded-full py-2 text-sm has-focus-visible:halo"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => {
                setDone(
                  checked ? done.filter((t) => t !== task) : [...done, task],
                );
                trigger("check", checked ? down("check") : undefined);
              }}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "flex size-5 items-center justify-center rounded-full transition-[background-color,scale] duration-150 ease-out group-active/check:scale-90",
                checked
                  ? "bg-primary text-primary-foreground"
                  : "bg-fill inner-ring",
              )}
            >
              <IconCheckmark2Medium
                size={16}
                className={cn(
                  "transition-[opacity,scale] duration-150 ease-out",
                  !checked && "scale-75 opacity-0",
                )}
              />
            </span>
            <span
              className={cn(
                "transition-colors duration-150 ease-out",
                checked ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {task}
            </span>
          </label>
        );
      })}
    </div>
  );
}

const CODE = 4;
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0];

export function Passcode() {
  const [entered, setEntered] = useState(0);
  const { later } = useLater();
  const open = entered === CODE;

  const press = (key: number) => {
    if (open) return;
    setEntered(entered + 1);
    trigger("digit", up("digit", key - 4));
    if (entered + 1 < CODE) return;
    later(140, () => trigger("unlock"));
    later(2000, () => setEntered(0));
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-3">
        <Swap swapped={open} to={<IconUnlocked size={18} />}>
          <IconLock size={18} />
        </Swap>
        <span
          role="status"
          aria-label={open ? "Unlocked" : `${entered} of ${CODE} entered`}
          className="flex gap-2"
        >
          {Array.from({ length: CODE }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-2 rounded-full transition-[background-color,scale] duration-150 ease-out",
                i < entered ? "scale-110 bg-primary" : "bg-fill",
              )}
            />
          ))}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {KEYS.map((key) =>
          key === null ? (
            <button
              key="clear"
              type="button"
              aria-label="Clear"
              disabled={entered === 0 || open}
              onClick={() => {
                setEntered(0);
                trigger("digit", down("digit"));
              }}
              className={buttonClass("icon", "h-9 w-14 disabled:invisible")}
            >
              <IconCrossMedium size={18} />
            </button>
          ) : (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              className={buttonClass("quiet", "h-9 w-14 tabular-nums")}
            >
              {key}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

const LINK = "example.com/i/9f3a";

export function Copying() {
  const [copied, setCopied] = useState(false);
  const { later, clear } = useLater();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(LINK);
    } catch {
      return trigger("error");
    }
    trigger("copy");
    setCopied(true);
    clear();
    later(1500, () => setCopied(false));
  };
  return (
    <div className="flex w-full max-w-72 items-center justify-between gap-3 rounded-full bg-control p-1 pl-4 inner-ring">
      <span className="truncate text-[13px] text-muted-foreground">{LINK}</span>
      <button
        type="button"
        // Heard once it's known whether it was copied.
        data-sound="none"
        onClick={copy}
        className={buttonClass("quiet")}
      >
        <Swap
          swapped={copied}
          to={
            <>
              <IconCheckmark2Medium size={18} />
              Copied
            </>
          }
        >
          <IconSquareBehindSquare1 size={18} />
          Copy link
        </Swap>
      </button>
    </div>
  );
}

const WORDS = ["Make", "it", "sound", "right"];

export function Undo() {
  const [count, setCount] = useState(WORDS.length);
  const go = (next: number) => {
    // Not `disabled`, which would drop the focus at either end.
    if (next < 0 || next > WORDS.length) return;
    // Redo is the same two notes, higher.
    trigger("undo", next > count ? up("undo", 2) : undefined);
    setCount(next);
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <p aria-live="polite" className="flex gap-1.5 text-sm text-foreground">
        {WORDS.map((word, i) => (
          <span
            key={word}
            aria-hidden={i >= count}
            className={cn(
              "transition-[opacity,filter] duration-200 ease-out",
              i >= count && "opacity-0 blur-[2px]",
            )}
          >
            {word}
          </span>
        ))}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-disabled={count === 0}
          onClick={() => go(count - 1)}
          className={buttonClass("quiet", "aria-disabled:text-label")}
        >
          <IconArrowUndoUp size={18} />
          Undo
        </button>
        <button
          type="button"
          aria-disabled={count === WORDS.length}
          onClick={() => go(count + 1)}
          className={buttonClass("quiet", "aria-disabled:text-label")}
        >
          <IconArrowUndoUp size={18} className="-scale-x-100" />
          Redo
        </button>
      </div>
    </div>
  );
}
