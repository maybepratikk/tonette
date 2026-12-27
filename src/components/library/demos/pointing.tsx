"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { useLater } from "@/components/home/examples/shared";
import {
  IconFolder1,
  IconHeart,
  IconMicrophone,
  IconStar,
  IconThumbsUp,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

export function Buttons({ play }: DemoProps) {
  const hover = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") play("hover");
  };
  return (
    <div className="flex w-full max-w-52 flex-col gap-2">
      <button
        type="button"
        onPointerEnter={hover}
        onClick={() => play("click")}
        className={buttonClass("primary", "h-10 text-sm")}
      >
        Get started
      </button>
      <button
        type="button"
        onPointerEnter={hover}
        onClick={() => play("click")}
        className={buttonClass("quiet", "h-10 text-sm")}
      >
        Learn more
      </button>
    </div>
  );
}

const LEVELS = [10, 18, 28, 16, 24, 34, 22, 30, 14, 20, 10];

export function Talk({ play }: DemoProps) {
  const [held, setHeld] = useState(false);
  const press = () => {
    if (held) return;
    setHeld(true);
    play("press");
  };
  const release = () => {
    if (!held) return;
    setHeld(false);
    play("release");
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <div aria-hidden className="flex h-9 items-center gap-1">
        {LEVELS.map((level, i) => (
          <span
            key={i}
            className={cn(
              "h-9 w-1 rounded-full transition-[clip-path,background-color] duration-200 ease-out",
              held ? "bg-foreground" : "bg-label",
            )}
            style={{
              clipPath: `inset(${held ? (36 - level) / 2 : 16}px 0 round 2px)`,
              transitionDelay: `${Math.abs(i - 5) * 18}ms`,
            }}
          />
        ))}
      </div>
      <button
        type="button"
        aria-label="Hold to talk"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          press();
        }}
        onKeyUp={release}
        onBlur={release}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          "flex size-16 touch-none items-center justify-center rounded-full transition-[background-color,color,scale] duration-150 ease-out",
          held
            ? "scale-[0.94] bg-primary text-primary-foreground"
            : "bg-control text-foreground inner-ring hover:bg-control-hover",
        )}
      >
        <IconMicrophone size={18} />
      </button>
    </div>
  );
}

/** Two presses this close together are one double click, in milliseconds. */
const TWICE = 450;

export function Rename({ play }: DemoProps) {
  const [name, setName] = useState("Holiday");
  const [draft, setDraft] = useState<string | null>(null);
  const last = useRef(0);
  const field = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLButtonElement>(null);
  const editing = draft !== null;
  useEffect(() => {
    if (editing) field.current?.select();
  }, [editing]);

  const rename = () => {
    setDraft(name);
    play("double-click");
  };
  const done = (keep: boolean) => {
    if (keep && draft?.trim()) setName(draft.trim());
    setDraft(null);
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        ref={folder}
        type="button"
        aria-label={`Rename ${name}`}
        onClick={(e) => {
          // A finger has no double click of its own everywhere.
          const now = e.timeStamp;
          if (e.detail === 0 || now - last.current < TWICE) {
            last.current = 0;
            rename();
          } else last.current = now;
        }}
        className="flex size-24 items-center justify-center rounded-[20px] text-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-control active:scale-[0.97]"
      >
        <IconFolder1 mode="raw" size={64} className="fill-fill" />
      </button>
      {editing ? (
        <input
          ref={field}
          value={draft}
          aria-label="Folder name"
          maxLength={18}
          autoComplete="off"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => done(true)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== "Escape") return;
            e.preventDefault();
            done(e.key === "Enter");
            folder.current?.focus();
          }}
          className="h-8 w-36 rounded-full bg-control text-center text-sm text-foreground inner-ring pointer-coarse:text-base"
        />
      ) : (
        <p className="flex h-8 items-center text-sm">{name}</p>
      )}
    </div>
  );
}

const REACTIONS = [
  { name: "Heart", Icon: IconHeart },
  { name: "Thumbs up", Icon: IconThumbsUp },
  { name: "Star", Icon: IconStar },
];

export function Hold({ play }: DemoProps) {
  const [open, setOpen] = useState(false);
  const [given, setGiven] = useState<number | null>(null);
  const { later, clear } = useLater();
  const stop = useRef(() => {});
  // Letting go of the press that opened it is a click too.
  const opened = useRef(false);

  // The sound builds up for a moment, then lands as the row opens.
  const start = () => {
    opened.current = false;
    if (open) return;
    later(140, () => {
      stop.current = play("long-press");
    });
    later(375, () => {
      stop.current = () => {};
      opened.current = true;
      setOpen(true);
    });
  };
  const cancel = () => {
    clear();
    stop.current();
    stop.current = () => {};
  };
  const Given = given === null ? null : REACTIONS[given].Icon;
  return (
    <div className="flex flex-col items-start gap-2">
      <div
        inert={!open}
        className={cn(
          "flex origin-bottom-left rounded-full bg-toast p-1 inner-ring transition-[opacity,scale] ease-out motion-reduce:transition-opacity",
          open ? "duration-180" : "scale-90 opacity-0 duration-120",
        )}
      >
        {REACTIONS.map(({ name, Icon }, i) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            onClick={() => {
              setGiven(given === i ? null : i);
              setOpen(false);
              play("click");
            }}
            className={buttonClass("icon", "text-foreground")}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="Dinner at eight? Hold to react"
        aria-expanded={open}
        onPointerDown={(e) => e.button === 0 && start()}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !e.repeat) start();
        }}
        onKeyUp={cancel}
        onClick={() => !opened.current && setOpen(false)}
        onContextMenu={(e) => e.preventDefault()}
        className="relative h-11 rounded-full bg-control px-5 text-sm inner-ring transition-[background-color,scale] duration-300 ease-out hover:bg-control-hover active:scale-[0.96]"
      >
        Dinner at eight?
        {Given && (
          <span className="absolute -right-2 -bottom-3 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[opacity,scale] duration-200 ease-out starting:scale-75 starting:opacity-0">
            <Given size={16} />
          </span>
        )}
      </button>
      <p className="pt-3 pl-5 text-[13px]/[1.5] text-muted-foreground">
        Hold it to react
      </p>
    </div>
  );
}
