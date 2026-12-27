"use client";

import { useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import {
  IconCheckmark2Medium,
  IconCircleInfo,
  IconCircleX,
  IconExclamationTriangle,
  IconTrophy,
} from "@/components/icons";
import { Swap } from "@/components/swap";
import { down } from "@/lib/sound/sounds";
import { trigger } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { FIELD, Meter, useLater } from "./shared";

/** One line under what happened, that fades in when it changes. */
function Line({ name, children }: { name: string; children: ReactNode }) {
  return (
    <p aria-live="polite" className="h-5 text-[13px]/5 text-muted-foreground">
      <span
        key={name}
        className="flex items-center gap-1.5 transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-opacity starting:-translate-y-1 starting:opacity-0"
      >
        {children}
      </span>
    </p>
  );
}

export function Success() {
  const [state, setState] = useState<"idle" | "paying" | "paid">("idle");
  const { later } = useLater();
  return (
    <div className="flex w-full max-w-72 items-center justify-between">
      <p className="text-sm text-foreground">
        Pro plan
        <span className="block text-[13px] text-muted-foreground">
          $24 a month
        </span>
      </p>
      <button
        type="button"
        onClick={() => {
          if (state !== "idle") return;
          setState("paying");
          later(800, () => {
            setState("paid");
            trigger("success");
          });
          later(3000, () => setState("idle"));
        }}
        className={buttonClass("primary")}
      >
        <Swap
          swapped={state !== "idle"}
          to={
            <Swap
              swapped={state !== "paying"}
              to={
                <>
                  <IconCheckmark2Medium size={18} />
                  Paid
                </>
              }
            >
              Paying…
            </Swap>
          }
        >
          Pay $24
        </Swap>
      </button>
    </div>
  );
}

export function Failure() {
  const [state, setState] = useState<"idle" | "trying" | "failed">("idle");
  const { later } = useLater();
  return (
    <div className="flex w-full max-w-72 items-center justify-between">
      <div className="text-sm text-foreground">
        Holiday.mov
        <Line name={state}>
          {state === "idle" && "Not backed up"}
          {state === "trying" && "Backing up…"}
          {state === "failed" && (
            <>
              <IconCircleX size={18} className="text-foreground" />
              Couldn’t reach the server
            </>
          )}
        </Line>
      </div>
      <button
        type="button"
        onClick={() => {
          if (state === "trying") return;
          setState("trying");
          later(900, () => {
            setState("failed");
            trigger("failure");
          });
        }}
        className={buttonClass("quiet")}
      >
        <Swap swapped={state === "failed"} to="Try again">
          Back up
        </Swap>
      </button>
    </div>
  );
}

export function Warning() {
  const [full, setFull] = useState(false);
  return (
    <div className="flex w-full max-w-72 flex-col gap-4">
      <div className="flex flex-col gap-2 text-sm text-foreground">
        <span className="flex justify-between">
          Storage
          <span className="text-muted-foreground tabular-nums">
            {full ? 47 : 31} of 50 GB
          </span>
        </span>
        <Meter label="Storage used" value={full ? 0.94 : 0.62} />
        <Line name={String(full)}>
          {full ? (
            <>
              <IconExclamationTriangle size={18} className="text-foreground" />
              Almost full. New files may not fit.
            </>
          ) : (
            "19 GB left"
          )}
        </Line>
      </div>
      <button
        type="button"
        onClick={() => {
          setFull(!full);
          trigger("warning", full ? down("warning") : undefined);
        }}
        className={buttonClass("quiet", "self-start")}
      >
        <Swap swapped={full} to="Free up space">
          Add 16 GB
        </Swap>
      </button>
    </div>
  );
}

export function Information() {
  const [shown, setShown] = useState(false);
  const { later, clear } = useLater();
  return (
    <div className="flex h-24 w-full max-w-72 flex-col items-center justify-between">
      <p
        role="status"
        className={cn(
          "flex items-center gap-2 rounded-full bg-toast py-2.5 pr-4 pl-3 text-[13px] text-foreground inner-ring transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-opacity",
          !shown && "invisible -translate-y-1 opacity-0",
        )}
      >
        <IconCircleInfo size={18} className="text-muted-foreground" />
        You’re on the latest version
      </p>
      <button
        type="button"
        onClick={() => {
          setShown(true);
          trigger("info");
          clear();
          later(3000, () => setShown(false));
        }}
        className={buttonClass("quiet")}
      >
        Check for updates
      </button>
    </div>
  );
}

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

export function Achievement() {
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <div aria-hidden className="flex gap-1.5">
        {WEEK.map((day, i) => {
          const filled = done || i < WEEK.length - 1;
          return (
            <span
              key={i}
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs transition-[background-color,color,scale] duration-200 ease-out",
                filled
                  ? "bg-primary text-primary-foreground"
                  : "bg-control text-muted-foreground inner-ring",
              )}
              // They light up along with the five notes.
              style={{ transitionDelay: done ? `${i * 50}ms` : undefined }}
            >
              {day}
            </span>
          );
        })}
      </div>
      <Line name={String(done)}>
        {done ? (
          <>
            <IconTrophy size={18} className="text-foreground" />
            Your first full week
          </>
        ) : (
          "One day to go"
        )}
      </Line>
      <button
        type="button"
        onClick={() => {
          setDone(!done);
          trigger("achievement", done ? down("achievement") : undefined);
        }}
        className={buttonClass("quiet")}
      >
        <Swap swapped={done} to="Take it back">
          Finish today
        </Swap>
      </button>
    </div>
  );
}

export function Form() {
  const [email, setEmail] = useState("mira@example.com");
  const [result, setResult] = useState<"sent" | "invalid" | null>(null);
  const field = useRef<HTMLInputElement>(null);

  // A small shake of the head, along with the falling notes.
  const refuse = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    field.current?.animate(
      { translate: ["0", "-4px", "4px", "-3px", "2px", "0"] },
      { duration: 280, easing: "ease-out" },
    );
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const valid = /^\S+@\S+\.\S+$/.test(email);
        setResult(valid ? "sent" : "invalid");
        trigger(valid ? "accept" : "error");
        if (!valid) refuse();
      }}
      className="flex w-full max-w-80 flex-col gap-2"
    >
      <div className="flex gap-2">
        <input
          ref={field}
          type="email"
          aria-label="Email address"
          aria-invalid={result === "invalid"}
          aria-describedby="invite-result"
          autoComplete="off"
          spellCheck={false}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setResult(null);
          }}
          className={cn(FIELD, "h-9 rounded-full pointer-coarse:h-10")}
        />
        <button type="submit" className={buttonClass("primary", "h-9")}>
          Invite
        </button>
      </div>
      <p
        id="invite-result"
        aria-live="polite"
        className="h-5 px-4 text-xs/5 text-muted-foreground"
      >
        {result && (
          <span
            key={result}
            className="block transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-opacity starting:-translate-y-1 starting:opacity-0"
          >
            {result === "sent"
              ? "Invite sent."
              : "That address isn’t complete."}
          </span>
        )}
      </p>
    </form>
  );
}
