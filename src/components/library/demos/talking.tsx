"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { useLater } from "@/components/home/examples/shared";
import {
  IconCall,
  IconCallCancel,
  IconMicrophone,
  IconMicrophoneOff,
  IconMinusMedium,
  IconPlusMedium,
  IconStop,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const ASKED = [
  {
    ask: "Who invented the pencil?",
    says: "Nobody knows for sure. The first one anyone wrote about is from 1565, with a stick of graphite in wood.",
  },
  {
    ask: "Why do cats purr?",
    says: "Often because they’re happy. They also do it when they’re hurt, so it may simply calm them.",
  },
  {
    ask: "How far away is the moon?",
    says: "About 384,400 kilometres. All the other planets would just about fit in between.",
  },
].map(({ ask, says }) => ({ ask, words: says.split(" ") }));

export function Assistant({ play }: DemoProps) {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(ASKED[0].words.length);
  const [doing, setDoing] = useState<"nothing" | "thinking" | "writing">(
    "nothing",
  );
  const { later, clear } = useLater();
  const { ask, words } = ASKED[at];
  const busy = doing !== "nothing";

  const start = () => {
    const next = (at + 1) % ASKED.length;
    const count = ASKED[next].words.length;
    setAt(next);
    setShown(0);
    setDoing("thinking");
    play("thinking");
    later(900, () => play("thinking"));
    later(1800, () => {
      setDoing("writing");
      play("answer");
    });
    for (let i = 1; i <= count; i++)
      later(1900 + i * 90, () => {
        setShown(i);
        if (i < count) return;
        setDoing("nothing");
        play("answer-done");
      });
  };
  const stop = () => {
    clear();
    setDoing("nothing");
    play("stop");
  };
  return (
    <div className="flex w-full max-w-72 flex-col items-start gap-4">
      <p
        key={at}
        className="max-w-full origin-bottom-right self-end truncate rounded-full bg-control px-4 text-sm/9 inner-ring transition-[opacity,scale] duration-250 ease-out starting:scale-95 starting:opacity-0"
      >
        {ask}
      </p>
      <div className="h-21 w-full text-sm/[1.5]">
        {doing === "thinking" ? (
          <span role="status" aria-label="Thinking" className="flex gap-1 py-2">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-1.5 animate-pulse rounded-full bg-muted-foreground"
                style={{ animationDelay: `${i * 160}ms` }}
              />
            ))}
          </span>
        ) : (
          <p>{words.slice(0, shown).join(" ")}</p>
        )}
      </div>
      <button
        type="button"
        onClick={busy ? stop : start}
        className={buttonClass("quiet", "h-10 min-w-28 self-center text-sm")}
      >
        {busy && <IconStop size={18} />}
        {busy ? "Stop" : "Ask another"}
      </button>
    </div>
  );
}

const LINES = [
  ["I’ll be there", " by half past six"],
  ["Thanks for the", " lovely evening"],
  ["Shall we meet at", " the usual place?"],
];

export function Autocomplete({ play }: DemoProps) {
  const [at, setAt] = useState(0);
  const [taken, setTaken] = useState(false);
  const { later } = useLater();
  const [typed, rest] = LINES[at];
  const take = () => {
    if (taken) return;
    setTaken(true);
    play("accept");
    later(1300, () => {
      setAt((at + 1) % LINES.length);
      setTaken(false);
      play("suggestion");
    });
  };
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-7">
      <p
        key={at}
        className="text-center text-xl/[1.4] font-[525] text-balance transition-opacity duration-250 ease-out starting:opacity-0"
      >
        {typed}
        <span
          className={cn(
            "transition-colors duration-200 ease-out",
            !taken && "text-label",
          )}
        >
          {rest}
        </span>
      </p>
      <button
        type="button"
        aria-label="Accept the suggestion"
        aria-disabled={taken}
        onClick={take}
        className={buttonClass(
          "quiet",
          "h-10 px-5 text-sm aria-disabled:text-label",
        )}
      >
        Tab
      </button>
    </div>
  );
}

const BARS = 11;

export function Microphone({ play }: DemoProps) {
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setBeat((beat) => beat + 1), 150);
    return () => clearInterval(timer);
  }, [on]);
  const Icon = on ? IconMicrophone : IconMicrophoneOff;
  return (
    <div className="flex flex-col items-center gap-6">
      <span aria-hidden className="flex h-14 items-center gap-1.5">
        {Array.from({ length: BARS }, (_, i) => {
          const middle = 1 - Math.abs(i - (BARS - 1) / 2) / BARS;
          const loud = Math.abs(Math.sin(beat * 1.7 + i * 2.3)) * middle;
          return (
            <span
              key={i}
              className={cn(
                "h-14 w-1 origin-center transition-[scale,background-color] duration-150 ease-out",
                on ? "bg-foreground" : "bg-fill",
              )}
              style={{ scale: `1 ${on ? 0.1 + 0.9 * loud : 0.075}` }}
            />
          );
        })}
      </span>
      <button
        type="button"
        aria-pressed={on}
        aria-label="Microphone"
        onClick={() => {
          setOn(!on);
          play(on ? "mic-off" : "mic-on");
        }}
        className={buttonClass(
          on ? "primary" : "quiet",
          "size-14 px-0 pointer-coarse:h-14",
        )}
      >
        <Icon size={22} />
      </button>
      <p className="text-[13px]/[1.5] text-muted-foreground">
        {on ? "They can hear you" : "You’re muted"}
      </p>
    </div>
  );
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function PhoneCall({ play }: DemoProps) {
  const [state, setState] = useState<"over" | "ringing" | "talking">("over");
  const [seconds, setSeconds] = useState(0);
  const { later, clear } = useLater();
  const silence = useRef(() => {});
  useEffect(() => {
    if (state !== "talking") return;
    const timer = setInterval(() => setSeconds((now) => now + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);

  const ring = () => {
    silence.current = play("ring");
  };
  const call = () => {
    setState("ringing");
    ring();
    later(2400, ring);
    later(4800, ring);
    later(7200, () => setState("over"));
  };
  const answer = () => {
    clear();
    silence.current();
    setSeconds(0);
    setState("talking");
    play("call-start");
  };
  const end = () => {
    clear();
    silence.current();
    setState("over");
    play("call-end");
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <span className="flex size-18 items-center justify-center rounded-full bg-fill text-2xl font-[525]">
        M
      </span>
      <p className="text-center text-sm/[1.5]">
        Mira
        <span
          aria-live={state === "talking" ? "off" : "polite"}
          className="block text-[13px]/[1.5] text-muted-foreground tabular-nums"
        >
          {state === "talking"
            ? clock(seconds)
            : state === "ringing"
              ? "Calling you…"
              : "Mobile"}
        </span>
      </p>
      <div className="flex h-11 gap-2">
        {state === "over" ? (
          <button
            type="button"
            onClick={call}
            className={buttonClass("quiet", "h-11 px-5 text-sm")}
          >
            Let it ring
          </button>
        ) : (
          <>
            <button
              type="button"
              aria-label={state === "ringing" ? "Decline" : "Hang up"}
              onClick={end}
              className={buttonClass(
                "quiet",
                "size-11 px-0 pointer-coarse:h-11",
              )}
            >
              <IconCallCancel size={18} />
            </button>
            {state === "ringing" && (
              <button
                type="button"
                aria-label="Answer"
                onClick={answer}
                className={buttonClass(
                  "primary",
                  "size-11 px-0 pointer-coarse:h-11",
                )}
              >
                <IconCall size={18} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const PEOPLE = ["Mira", "Theo", "Ana", "Jonas", "Lin"];
/** How much of a face is seen beside the next, in pixels. */
const FACE = 38;

export function Meeting({ play }: DemoProps) {
  const [count, setCount] = useState(3);
  const [said, setSaid] = useState("Three are here");
  const change = (by: 1 | -1) => {
    const next = count + by;
    if (next < 1 || next > PEOPLE.length) return;
    setCount(next);
    setSaid(
      by > 0 ? `${PEOPLE[count]} is here` : `${PEOPLE[next]} left the room`,
    );
    play(by > 0 ? "join" : "leave");
  };
  const button = "size-11 px-0 aria-disabled:text-label pointer-coarse:h-11";
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        aria-hidden
        className="relative h-14 transition-[translate] duration-250 ease-drawer"
        style={{
          width: FACE * (PEOPLE.length - 1) + 56,
          translate: `${((PEOPLE.length - count) * FACE) / 2}px`,
        }}
      >
        {PEOPLE.map((name, i) => (
          <span
            key={name}
            className={cn(
              "absolute top-0 flex size-14 items-center justify-center rounded-full border-4 border-card bg-toast-edge text-base font-[525] transition-[opacity,scale,translate] duration-250 ease-out",
              i >= count && "translate-x-4 scale-75 opacity-0",
            )}
            style={{ left: i * FACE }}
          >
            {name[0]}
          </span>
        ))}
      </div>
      <p role="status" className="text-sm">
        {said}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label="Someone leaves"
          aria-disabled={count === 1}
          onClick={() => change(-1)}
          className={buttonClass("quiet", button)}
        >
          <IconMinusMedium size={18} />
        </button>
        <button
          type="button"
          aria-label="Someone joins"
          aria-disabled={count === PEOPLE.length}
          onClick={() => change(1)}
          className={buttonClass("quiet", button)}
        >
          <IconPlusMedium size={18} />
        </button>
      </div>
    </div>
  );
}
