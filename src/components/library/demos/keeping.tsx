"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Meter, useLater } from "@/components/home/examples/shared";
import {
  IconCamera1,
  IconHeart,
  IconLock,
  IconPause,
  IconPlay,
  IconStar,
  IconThumbsUp,
  IconUnlocked,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const CODE = "1234";

export function Passcode({ play }: DemoProps) {
  const [typed, setTyped] = useState("");
  const [state, setState] = useState<"locked" | "open">("locked");
  const [said, setSaid] = useState("It’s 1234");
  const { later, clear } = useLater();
  const dots = useRef<HTMLDivElement>(null);
  const press = (digit: string) => {
    if (typed.length === CODE.length) return;
    const now = typed + digit;
    setTyped(now);
    play("digit");
    if (now.length < CODE.length) return;
    later(260, () => {
      const isRight = now === CODE;
      play(isRight ? "verified" : "not-verified");
      setSaid(isRight ? "Hello again" : "Not that one. It’s 1234");
      if (isRight) return setState("open");
      setTyped("");
      if (!isStill())
        dots.current?.animate(
          { translate: ["0", "-7px", "6px", "-4px", "2px", "0"] },
          { duration: 300, easing: "ease-out" },
        );
    });
  };
  const Icon = state === "open" ? IconUnlocked : IconLock;
  return (
    <div
      onKeyDown={(e) => {
        if (/^[1-6]$/.test(e.key)) press(e.key);
      }}
      className="flex flex-col items-center gap-4"
    >
      <p
        role="status"
        className="flex items-center gap-2 text-[13px]/[1.5] text-muted-foreground"
      >
        <Icon size={16} />
        {said}
      </p>
      <div ref={dots} aria-hidden className="flex gap-3">
        {[...CODE].map((_, i) => (
          <span
            key={i}
            className={cn(
              "size-3 rounded-full transition-[background-color,scale] duration-150 ease-out",
              i < typed.length ? "scale-110 bg-foreground" : "bg-fill",
            )}
          />
        ))}
      </div>
      <div className="grid h-26 grid-cols-3 content-center gap-2">
        {state === "open" ? (
          <button
            type="button"
            onClick={() => {
              clear();
              setTyped("");
              setState("locked");
              setSaid("It’s 1234");
              play("lock");
            }}
            className={buttonClass("quiet", "col-span-3 h-10 text-sm")}
          >
            Lock it again
          </button>
        ) : (
          ["1", "2", "3", "4", "5", "6"].map((digit) => (
            <button
              key={digit}
              type="button"
              value={digit}
              onClick={(e) => press(e.currentTarget.value)}
              className={buttonClass(
                "quiet",
                "h-12 w-16 text-base font-[525] tabular-nums pointer-coarse:h-12",
              )}
            >
              {digit}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

const LONG = 24;

export function Player({ play }: DemoProps) {
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(7);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setAt((at) => (at + 1) % LONG), 1000);
    return () => clearInterval(timer);
  }, [on]);
  const Icon = on ? IconPause : IconPlay;
  return (
    <div className="flex w-full max-w-64 flex-col items-center gap-5">
      <button
        type="button"
        aria-label={on ? "Pause" : "Play"}
        onClick={() => {
          setOn(!on);
          play(on ? "pause" : "play");
        }}
        className={buttonClass(
          "primary",
          "size-18 px-0 pointer-coarse:h-18 pointer-coarse:w-18",
        )}
      >
        <Icon size={28} />
      </button>
      <p className="text-center text-sm/[1.5]">
        Paper boats
        <span className="block text-[13px]/[1.5] text-muted-foreground tabular-nums">
          {clock(at)} of {clock(LONG)}
        </span>
      </p>
      <Meter label="Paper boats" value={at / LONG} step={on ? 1000 : 1} />
    </div>
  );
}

export function Recorder({ play }: DemoProps) {
  const [on, setOn] = useState(false);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setSeconds((now) => now + 1), 1000);
    return () => clearInterval(timer);
  }, [on]);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-5xl/none font-[525] tracking-[-0.03em] tabular-nums">
        {clock(seconds)}
      </p>
      <button
        type="button"
        aria-pressed={on}
        aria-label="Record"
        onClick={() => {
          if (!on) setSeconds(0);
          setOn(!on);
          play(on ? "record-stop" : "record");
        }}
        className="flex size-16 items-center justify-center rounded-full bg-control inner-ring transition-[background-color,scale] duration-150 ease-out hover:bg-control-hover active:scale-[0.95]"
      >
        <span
          className={cn(
            "size-10 bg-primary transition-[border-radius,scale] duration-200 ease-out",
            on ? "scale-65 rounded-xl" : "rounded-[20px]",
          )}
        />
      </button>
      <p aria-live="polite" className="text-[13px]/[1.5] text-muted-foreground">
        {on ? "Recording" : seconds ? "Kept" : "A thought before you lose it"}
      </p>
    </div>
  );
}

export function Camera({ play }: DemoProps) {
  const [count, setCount] = useState(0);
  const flash = useRef<HTMLSpanElement>(null);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-32 w-48 overflow-hidden rounded-3xl bg-control inner-ring">
        {/* The sea, with the sun going down in it. */}
        <span className="absolute top-9 left-1/2 size-16 -translate-x-1/2 rounded-full bg-knob" />
        <span className="absolute inset-x-0 bottom-0 h-13 bg-fill" />
        <span
          ref={flash}
          aria-hidden
          className="absolute inset-0 bg-foreground opacity-0"
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setCount(count + 1);
          play("shutter");
          flash.current?.animate(
            { opacity: [0.9, 0] },
            { duration: 260, easing: "ease-out" },
          );
        }}
        className={buttonClass("primary", "h-10 pl-3 text-sm")}
      >
        <IconCamera1 size={18} />
        Take a picture
      </button>
      <p
        aria-live="polite"
        className="-mt-2 text-[13px]/[1.5] text-muted-foreground"
      >
        {count === 1 ? "1 picture" : `${count} pictures`}
      </p>
    </div>
  );
}

const FROM = 3;
const RADIUS = 52;
const ROUND = 2 * Math.PI * RADIUS;

export function Timer({ play }: DemoProps) {
  const [left, setLeft] = useState(FROM);
  const [state, setState] = useState<"ready" | "running" | "up">("ready");
  const { later, clear } = useLater();
  const silence = useRef(() => {});
  const start = () => {
    setLeft(FROM);
    setState("running");
    for (let i = 1; i <= FROM; i++)
      later(i * 1000, () => {
        setLeft(FROM - i);
        if (i < FROM) return;
        setState("up");
        silence.current = play("time-up");
      });
  };
  const press = () => {
    if (state === "ready") return start();
    clear();
    silence.current();
    setLeft(FROM);
    setState("ready");
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-32">
        <svg
          aria-hidden
          viewBox="0 0 120 120"
          fill="none"
          strokeWidth="6"
          className="size-full -rotate-90"
        >
          <circle cx="60" cy="60" r={RADIUS} className="stroke-fill" />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            strokeLinecap="round"
            strokeDasharray={ROUND}
            strokeDashoffset={state === "ready" ? 0 : ROUND}
            className="stroke-foreground transition-[stroke-dashoffset] ease-linear"
            style={{
              transitionDuration:
                state === "running" ? `${FROM * 1000}ms` : "200ms",
            }}
          />
        </svg>
        <p
          role="timer"
          className="absolute inset-0 flex items-center justify-center text-3xl font-[525] tracking-[-0.02em] tabular-nums"
        >
          {clock(left)}
        </p>
      </div>
      <button
        type="button"
        onClick={press}
        className={buttonClass(
          state === "up" ? "primary" : "quiet",
          "h-10 min-w-24 text-sm",
        )}
      >
        {state === "ready" ? "Start" : state === "up" ? "Time’s up" : "Stop"}
      </button>
    </div>
  );
}

const COMMENTS = [
  ["Theo", "Which blue is it, ", "?"],
  ["Ana", "Ask ", ", they were there"],
  ["Lin", "This is lovely, ", ""],
];

export function Mention({ play }: DemoProps) {
  const [id, setId] = useState(0);
  const [who, before, after] = COMMENTS[id % COMMENTS.length];
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-7">
      <div
        key={id}
        role="status"
        className="flex w-full items-start gap-3 transition-[opacity,translate] duration-250 ease-out motion-reduce:transition-opacity starting:translate-y-2 starting:opacity-0"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-sm font-[525]">
          {who[0]}
        </span>
        <p className="rounded-3xl rounded-tl-lg bg-control px-4 py-2.5 text-sm/[1.6] inner-ring">
          <span className="block text-[13px]/[1.5] text-muted-foreground">
            {who}
          </span>
          {before}
          <span className="rounded-full bg-primary px-2 py-0.5 text-[13px] font-[525] text-primary-foreground">
            @you
          </span>
          {after}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setId(id + 1);
          play("mention");
        }}
        className={buttonClass("quiet", "h-10 text-sm")}
      >
        Next comment
      </button>
    </div>
  );
}

const CHEERS = [
  { name: "Heart", Icon: IconHeart },
  { name: "Thumbs up", Icon: IconThumbsUp },
  { name: "Star", Icon: IconStar },
];

export function Applause({ play }: DemoProps) {
  const [counts, setCounts] = useState([12, 4, 7]);
  const floats = useRef<(HTMLSpanElement | null)[]>([]);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-center text-xl/[1.4] font-[525] text-balance">
        We’re live, everyone!
      </p>
      <div className="flex gap-2">
        {CHEERS.map(({ name, Icon }, i) => (
          <span key={name} className="relative">
            <span
              ref={(float) => {
                floats.current[i] = float;
              }}
              aria-hidden
              className="pointer-events-none absolute bottom-full left-1/2 -ml-2.5 opacity-0"
            >
              <Icon mode="raw" size={20} className="fill-current" />
            </span>
            <button
              type="button"
              aria-label={`${name}, ${counts[i]}`}
              onClick={() => {
                setCounts(counts.with(i, counts[i] + 1));
                play("reaction");
                if (isStill()) return;
                floats.current[i]?.animate(
                  [
                    { translate: "0 14px", scale: 0.7, opacity: 0 },
                    { opacity: 1, offset: 0.25 },
                    { translate: "0 -34px", scale: 1.1, opacity: 0 },
                  ],
                  { duration: 620, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
                );
              }}
              className={buttonClass(
                "quiet",
                "h-11 gap-2 px-4 text-sm tabular-nums pointer-coarse:h-11",
              )}
            >
              <Icon size={18} />
              {counts[i]}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

const PARTS = 3;

export function Goals({ play }: DemoProps) {
  const [level, setLevel] = useState(6);
  const [done, setDone] = useState(1);
  const isFull = done === PARTS;
  return (
    <div className="flex w-full max-w-60 flex-col items-center gap-6">
      <p
        aria-live="polite"
        className="text-center text-[13px]/[1.5] text-muted-foreground"
      >
        Level
        <span
          key={level}
          className="block text-6xl/[1.1] font-[525] tracking-[-0.03em] text-foreground tabular-nums transition-[opacity,scale] duration-250 ease-out starting:scale-90 starting:opacity-0"
        >
          {level}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Walks this week"
        aria-valuemax={PARTS}
        aria-valuenow={done}
        className="flex w-full gap-1.5"
      >
        {Array.from({ length: PARTS }, (_, i) => (
          <span key={i} className="h-1.5 flex-1 rounded-full bg-fill">
            <span
              className={cn(
                "block h-full rounded-full bg-primary transition-opacity duration-200 ease-out",
                i >= done && "opacity-0",
              )}
            />
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          if (isFull) {
            setLevel(level + 1);
            setDone(0);
            return play("level-up");
          }
          setDone(done + 1);
          play(done + 1 === PARTS ? "goal" : "check");
        }}
        className={buttonClass(isFull ? "primary" : "quiet", "h-10 text-sm")}
      >
        {isFull ? "Next level" : "Go for a walk"}
      </button>
    </div>
  );
}
