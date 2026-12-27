"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import {
  IconArrowUp,
  IconBell,
  IconCall,
  IconCrossMedium,
  IconWifiFull,
  IconWifiNoSignal,
} from "@/components/icons";
import { Swap } from "@/components/swap";
import { playAfter, trigger } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { FIELD, useLater } from "./shared";

const REPLIES = [
  ["Mira replied", "That one sounds right"],
  ["Theo joined", "Your sounds are shared"],
  ["Build finished", "Ready to listen to"],
];

// How many wait behind the newest before the oldest goes.
const STACK = 3;

export function Notifications() {
  // Newest first. They count up, so each has its own key.
  const [shown, setShown] = useState<number[]>([]);
  // The ones on their way out, kept until they've faded.
  const [leaving, setLeaving] = useState<number[]>([]);
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = useRef(0);

  const remove = (ids: number[]) => {
    setLeaving((now) => [...now, ...ids]);
    // What had the focus goes with it.
    setFocused(false);
    setTimeout(() => {
      setShown((now) => now.filter((id) => !ids.includes(id)));
      setLeaving((now) => now.filter((id) => !ids.includes(id)));
    }, 200);
  };

  // They all go after a while, unless someone is at them.
  useEffect(() => {
    if (held || focused || !shown.length || leaving.length) return;
    const leave = setTimeout(() => remove(shown), 5000);
    return () => clearTimeout(leave);
  }, [shown, leaving, held, focused]);

  const staying = shown.filter((id) => !leaving.includes(id));

  return (
    <div className="flex h-32 w-full max-w-72 flex-col items-center justify-between">
      <ul
        aria-live="polite"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
        className="grid w-full"
      >
        {shown.map((id) => {
          const gone = leaving.includes(id);
          const depth = Math.max(staying.indexOf(id), 0);
          const [title, text] = REPLIES[(id - 1) % REPLIES.length];
          return (
            <li
              key={id}
              inert={gone || depth > 0}
              className={cn(
                "col-start-1 row-start-1 flex items-center rounded-full bg-toast py-2 pr-3 pl-2 inner-ring transition-[opacity,translate,scale] ease-out motion-reduce:transition-opacity starting:-translate-y-full starting:opacity-0",
                gone
                  ? "-translate-y-1/2 opacity-0 duration-200"
                  : "duration-300",
              )}
              style={{
                zIndex: STACK - depth,
                ...(!gone &&
                  depth > 0 && {
                    translate: `0 ${depth * 9}px`,
                    scale: `${1 - depth * 0.06}`,
                  }),
              }}
            >
              <div
                className={cn(
                  "flex flex-1 items-center gap-3 transition-opacity duration-200 ease-out",
                  depth > 0 && "opacity-0",
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fill inner-ring">
                  <IconBell size={18} className="text-foreground" />
                </span>
                <p className="flex-1 text-[13px]/[1.4] text-muted-foreground">
                  <span className="block text-foreground">{title}</span>
                  {text}
                </p>
                <button
                  type="button"
                  data-usual="tap"
                  aria-label="Dismiss"
                  onClick={() => {
                    remove([id]);
                    trigger("tap");
                  }}
                  className={buttonClass("icon", "h-7 w-7")}
                >
                  <IconCrossMedium size={18} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => {
          count.current += 1;
          setShown((now) => [count.current, ...now]);
          if (staying.length >= STACK) remove(staying.slice(STACK - 1));
          trigger("notify");
        }}
        className={buttonClass("quiet")}
      >
        Send a notification
      </button>
    </div>
  );
}

const ANSWERS = ["Sounds good", "A little quieter?", "Love that one"];

// The ones that fit above the field, and a line with its gap in pixels.
const VISIBLE = 3;
const LINE = 40;

export function Messages() {
  const [messages, setMessages] = useState([
    { id: 0, mine: false, text: "How does it sound?" },
  ]);
  const [draft, setDraft] = useState("Listen to this");
  const { later } = useLater();
  const count = useRef(0);

  const say = (mine: boolean, text: string) => {
    count.current += 1;
    const id = count.current;
    setMessages((now) => [...now, { id, mine, text }].slice(-VISIBLE - 1));
  };

  return (
    <div className="flex w-full max-w-72 flex-col gap-4">
      <ul aria-live="polite" className="relative h-30 text-[13px]">
        {messages.map(({ id, mine, text }, i) => {
          // Each one moves up a line as the next arrives, and the last goes.
          const line = messages.length - 1 - i;
          return (
            <li
              key={id}
              aria-hidden={line >= VISIBLE}
              style={{ translate: `0 ${line * -LINE}px` }}
              className={cn(
                "absolute bottom-0 h-8.5 max-w-[80%] truncate rounded-full px-3.5 leading-8.5 transition-[opacity,scale,translate] duration-250 ease-out starting:scale-95 starting:opacity-0",
                mine
                  ? "right-0 origin-bottom-right bg-primary text-primary-foreground"
                  : "left-0 origin-bottom-left bg-control text-foreground inner-ring",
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
          trigger("send");
          const answer = ANSWERS[count.current % ANSWERS.length];
          later(1100, () => {
            say(false, answer);
            playAfter("receive");
          });
        }}
        className="flex gap-2"
      >
        <input
          aria-label="Message"
          placeholder="Message"
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={cn(FIELD, "h-9 rounded-full pointer-coarse:h-10")}
        />
        <button
          type="submit"
          aria-label="Send"
          className={buttonClass("primary", "h-9 w-9 px-0 pointer-coarse:w-10")}
        >
          <IconArrowUp size={18} />
        </button>
      </form>
    </div>
  );
}

const RINGS = 4;

export function Calls() {
  const [state, setState] = useState<"idle" | "ringing" | "talking">("idle");
  // What's pressed makes way for the next buttons, so the focus goes to them.
  const buttons = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (!pressed.current) return;
    pressed.current = false;
    buttons.current?.querySelector<HTMLElement>("button:last-child")?.focus();
  }, [state]);

  useEffect(() => {
    if (state !== "ringing") return;
    let rings = 1;
    const ring = setInterval(() => {
      rings += 1;
      if (rings > RINGS) setState("idle");
      else playAfter("ring");
    }, 2200);
    return () => clearInterval(ring);
  }, [state]);

  const about = {
    idle: "Not in a call",
    ringing: "Calling you…",
    talking: "On the line",
  };

  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-4">
      <p aria-live="polite" className="text-center text-sm text-foreground">
        Mira
        <span className="block text-[13px] text-muted-foreground">
          {about[state]}
        </span>
      </p>
      <div
        ref={buttons}
        onClickCapture={() => {
          pressed.current = true;
        }}
        className="flex gap-2"
      >
        {state === "ringing" ? (
          <>
            <button
              type="button"
              data-usual="hangup"
              onClick={() => {
                setState("idle");
                trigger("hangup");
              }}
              className={buttonClass("quiet")}
            >
              Decline
            </button>
            <button
              type="button"
              data-usual="answer"
              onClick={() => {
                setState("talking");
                trigger("answer");
              }}
              className={buttonClass("primary")}
            >
              <IconCall size={18} />
              Answer
            </button>
          </>
        ) : (
          <button
            type="button"
            data-usual={state === "talking" ? "hangup" : "ring"}
            onClick={() => {
              const talking = state === "talking";
              setState(talking ? "idle" : "ringing");
              trigger(talking ? "hangup" : "ring");
            }}
            className={buttonClass("quiet")}
          >
            {state === "talking" ? "Hang up" : "Get a call"}
          </button>
        )}
      </div>
    </div>
  );
}

export function Connection() {
  const [online, setOnline] = useState(true);
  return (
    <div className="flex w-full max-w-72 items-center justify-between">
      <span className="flex items-center gap-3 text-sm text-foreground">
        <Swap swapped={!online} to={<IconWifiNoSignal size={18} />}>
          <IconWifiFull size={18} />
        </Swap>
        <span aria-live="polite">{online ? "Connected" : "Offline"}</span>
      </span>
      <button
        type="button"
        onClick={() => {
          setOnline(!online);
          trigger(online ? "disconnect" : "connect");
        }}
        className={buttonClass("quiet")}
      >
        <Swap swapped={!online} to="Reconnect">
          Disconnect
        </Swap>
      </button>
    </div>
  );
}
