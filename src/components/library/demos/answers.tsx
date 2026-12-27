"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { FIELD, Meter, useLater } from "@/components/home/examples/shared";
import {
  IconArrowUp,
  IconBell,
  IconCheckmark2Medium,
  IconCircleInfo,
  IconCircleX,
  IconExclamationTriangle,
  IconLock,
  IconUnlocked,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const ANSWERS = [
  { id: "success", name: "Payment sent", Icon: IconCheckmark2Medium },
  { id: "error", name: "Card declined", Icon: IconCircleX },
  {
    id: "warning",
    name: "Storage is almost full",
    Icon: IconExclamationTriangle,
  },
  { id: "info", name: "A new version is out", Icon: IconCircleInfo },
];

export function Toasts({ play }: DemoProps) {
  const [shown, setShown] = useState({ at: 0, id: 0 });
  const { Icon, name } = ANSWERS[shown.at];
  return (
    <div className="flex flex-col items-center gap-7">
      <p
        key={shown.id}
        role="status"
        className="flex h-11 items-center gap-2.5 rounded-full bg-toast pr-5 pl-3.5 text-sm inner-ring transition-[opacity,translate,scale] duration-250 ease-out motion-reduce:transition-opacity starting:-translate-y-3 starting:scale-95 starting:opacity-0"
      >
        <Icon size={18} />
        {name}
      </p>
      <div className="flex gap-2">
        {ANSWERS.map(({ id, name, Icon }, at) => (
          <button
            key={id}
            type="button"
            aria-label={`Show “${name}”`}
            onClick={() => {
              setShown({ at, id: shown.id + 1 });
              play(id);
            }}
            className={buttonClass("quiet", "size-11 px-0 pointer-coarse:h-11")}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}

const PARTS = 8;
const STEP = 220;

export function Upload({ play }: DemoProps) {
  const [part, setPart] = useState<number | null>(null);
  const { later } = useLater();
  const done = part === PARTS;
  const busy = part !== null && !done;
  const start = () => {
    if (busy) return;
    setPart(0);
    play("progress");
    for (let i = 1; i <= PARTS; i++)
      later(i * STEP, () => {
        setPart(i);
        play(i < PARTS ? "progress" : "complete");
      });
  };
  return (
    <div className="flex w-full max-w-64 flex-col gap-5">
      <p className="flex items-end justify-between text-[13px]/[1.5] text-muted-foreground">
        <span>
          <span className="block text-sm/[1.5] text-foreground">
            Rehearsal.mov
          </span>
          {done ? "Uploaded" : busy ? "Uploading…" : "248 MB"}
        </span>
        <span className="text-4xl/none font-[525] tracking-[-0.02em] text-foreground tabular-nums">
          {Math.round(((part ?? 0) / PARTS) * 100)}%
        </span>
      </p>
      <Meter label="Upload" value={(part ?? 0) / PARTS} step={STEP} />
      <button
        type="button"
        aria-disabled={busy}
        onClick={start}
        className={buttonClass(
          "quiet",
          "h-10 text-sm aria-disabled:text-label",
        )}
      >
        {done ? "Upload again" : "Upload"}
      </button>
    </div>
  );
}

const NEWS = [
  ["Mira", "Are you nearly here?"],
  ["Theo", "Shared an album with you"],
  ["Calendar", "Rehearsal in ten minutes"],
];

export function Notification({ play }: DemoProps) {
  const [id, setId] = useState(0);
  const [who, what] = NEWS[id % NEWS.length];
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-7">
      <div
        key={id}
        role="status"
        className="flex w-full items-center gap-3 rounded-full bg-toast p-3 pr-5 inner-ring transition-[opacity,translate,scale] duration-300 ease-drawer motion-reduce:transition-opacity starting:-translate-y-6 starting:scale-95 starting:opacity-0"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fill text-sm font-[525]">
          {who[0]}
        </span>
        <p className="min-w-0 flex-1 text-[13px]/[1.5] text-muted-foreground">
          <span className="block text-foreground">{who}</span>
          <span className="block truncate">{what}</span>
        </p>
        <span className="self-start text-xs/[19.5px] text-muted-foreground">
          now
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          setId(id + 1);
          play("notify");
        }}
        className={buttonClass("quiet", "h-10 pl-3 text-sm")}
      >
        <IconBell size={18} />
        Notify me
      </button>
    </div>
  );
}

const REPLIES = ["On my way", "Ha, of course", "Save me a seat"];
/** The ones that fit above the field, and a line with its gap in pixels. */
const VISIBLE = 3;
const LINE = 42;

export function Messages({ play }: DemoProps) {
  const [messages, setMessages] = useState([
    { id: -1, mine: true, text: "Front row?" },
    { id: 0, mine: false, text: "Always" },
  ]);
  const [draft, setDraft] = useState("See you there");
  const { later } = useLater();
  const count = useRef(0);
  const say = (mine: boolean, text: string) => {
    count.current += 1;
    const id = count.current;
    setMessages((now) => [...now, { id, mine, text }].slice(-VISIBLE - 1));
  };
  return (
    <div className="flex w-full max-w-72 flex-col gap-3">
      <ul aria-live="polite" className="relative h-31 overflow-hidden text-sm">
        {messages.map(({ id, mine, text }, i) => {
          const line = messages.length - 1 - i;
          return (
            <li
              key={id}
              aria-hidden={line >= VISIBLE}
              style={{ translate: `0 ${line * -LINE}px` }}
              className={cn(
                "absolute bottom-0 h-9 max-w-[80%] truncate rounded-full px-4 leading-9 transition-[opacity,scale,translate] duration-250 ease-out starting:scale-95 starting:opacity-0",
                mine
                  ? "right-0 origin-bottom-right bg-primary text-primary-foreground"
                  : "left-0 origin-bottom-left bg-control inner-ring",
                line >= VISIBLE && "opacity-0",
              )}
            >
              {text}
            </li>
          );
        })}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          say(true, draft.trim());
          setDraft("");
          play("send");
          const reply = REPLIES[count.current % REPLIES.length];
          later(1000, () => {
            say(false, reply);
            play("receive");
          });
        }}
        className="relative"
      >
        <input
          aria-label="Message"
          placeholder="Message"
          maxLength={80}
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={cn(FIELD, "h-11 rounded-full pr-12")}
        />
        <button
          type="submit"
          aria-label="Send"
          className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-primary-hover active:scale-[0.94]"
        >
          <IconArrowUp size={18} />
        </button>
      </form>
    </div>
  );
}

export function Lock({ play }: DemoProps) {
  const [locked, setLocked] = useState(true);
  const Icon = locked ? IconLock : IconUnlocked;
  return (
    <button
      type="button"
      aria-pressed={locked}
      aria-label="Front door, locked"
      onClick={() => {
        setLocked(!locked);
        play(locked ? "unlock" : "lock");
      }}
      className="group/lock flex flex-col items-center gap-4 rounded-3xl px-6 py-3 text-sm/[1.5]"
    >
      <span
        className={cn(
          "flex size-24 items-center justify-center rounded-full transition-[background-color,color,scale] duration-200 ease-out group-active/lock:scale-[0.95]",
          locked
            ? "bg-control inner-ring"
            : "bg-primary text-primary-foreground",
        )}
      >
        <Icon mode="raw" size={36} />
      </span>
      <span>
        Front door
        <span className="block text-[13px]/[1.5] text-muted-foreground">
          {locked ? "Locked" : "Open"}
        </span>
      </span>
    </button>
  );
}

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const SHADES = ["bg-foreground", "bg-knob", "bg-muted-foreground", "bg-label"];
/** Where each piece flies, in pixels: a fan, always the same. */
const PIECES = Array.from({ length: 26 }, (_, i) => {
  const angle = Math.PI * (1.08 + (0.84 * i) / 25);
  const far = 70 + ((i * 47) % 60);
  return {
    x: Math.cos(angle) * far * 1.35,
    y: Math.sin(angle) * far,
    turn: ((i * 83) % 360) - 180,
    shade: SHADES[i % SHADES.length],
    wide: i % 3 === 0,
  };
});

export function Streak({ play }: DemoProps) {
  const [done, setDone] = useState(false);
  const pieces = useRef<HTMLDivElement>(null);
  const finish = () => {
    setDone(true);
    play("celebrate");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    PIECES.forEach(({ x, y, turn }, i) => {
      pieces.current?.children[i].animate(
        [
          { translate: "0 0", rotate: "0deg", opacity: 1 },
          {
            translate: `${x}px ${y}px`,
            rotate: `${turn}deg`,
            opacity: 1,
            offset: 0.35,
            easing: "cubic-bezier(0.4, 0, 0.8, 0.6)",
          },
          {
            translate: `${x * 1.15}px ${y + 110}px`,
            rotate: `${turn * 2}deg`,
            opacity: 0,
          },
        ],
        {
          duration: 1250,
          delay: 260 + (i % 5) * 14,
          easing: "cubic-bezier(0.1, 0.8, 0.3, 1)",
        },
      );
    });
  };
  return (
    <div className="relative flex flex-col items-center gap-5">
      <div
        ref={pieces}
        aria-hidden
        className="pointer-events-none absolute top-24 left-1/2"
      >
        {PIECES.map(({ shade, wide }, i) => (
          <span
            key={i}
            className={cn(
              "absolute rounded-full opacity-0",
              wide ? "h-1.5 w-3" : "size-1.5",
              shade,
            )}
          />
        ))}
      </div>
      <div aria-hidden className="flex gap-1.5">
        {WEEK.map((day, i) => (
          <span
            key={i}
            className={cn(
              "flex size-8 items-center justify-center rounded-full text-xs transition-[background-color,color] duration-200 ease-out",
              done || i < WEEK.length - 1
                ? "bg-primary text-primary-foreground"
                : "bg-control text-muted-foreground inner-ring",
            )}
          >
            {day}
          </span>
        ))}
      </div>
      <p aria-live="polite" className="text-sm">
        {done ? "A full week" : "One day to go"}
      </p>
      <button
        type="button"
        onClick={() => {
          if (!done) return finish();
          setDone(false);
          play("uncheck");
        }}
        className={buttonClass(done ? "quiet" : "primary", "h-10 text-sm")}
      >
        {done ? "Start over" : "Finish today"}
      </button>
    </div>
  );
}
