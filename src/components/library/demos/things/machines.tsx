"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { useLater } from "@/components/home/examples/shared";
import {
  IconCamera1,
  IconCheckmark2Medium,
  IconChevronLeftMedium,
  IconChevronRightMedium,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../kinds";
import { angleOf, between, move } from "./kit";

const TOP = 20;
/** How far it turns, from its lowest to its highest. */
const SWEEP = 270;

export function Knob({ play }: DemoProps) {
  const [value, setValue] = useState(8);
  const held = useRef<{ angle: number; value: number } | null>(null);
  const isAtEnd = useRef(false);
  const knob = useRef<HTMLDivElement>(null);
  const angle = (at: number) => `${(at / TOP - 0.5) * SWEEP}deg`;
  // Multiplied first: 11 / 20 * 100 is 55.00000000000001.
  const percent = (value * 100) / TOP;
  const set = (wanted: number) => {
    const next = Math.min(Math.max(Math.round(wanted), 0), TOP);
    // Said once, however long it's pushed against.
    const isPast = wanted < -0.6 || wanted > TOP + 0.6;
    if (isPast && !isAtEnd.current) {
      play("knob-end");
      const by = wanted < 0 ? -5 : 5;
      move(knob.current, [{ rotate: `${by}deg` }, { rotate: "0deg" }], 180);
    } else if (next !== value) play("knob-tick");
    isAtEnd.current = isPast;
    setValue(next);
  };
  return (
    <div className="relative size-46">
      {Array.from({ length: TOP + 1 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute inset-0"
          style={{ rotate: angle(i) }}
        >
          <span
            className={cn(
              "mx-auto block h-4 w-1 origin-bottom rounded-full transition-[scale,background-color] duration-150 ease-out",
              i <= value ? "bg-foreground" : "bg-fill",
              i !== value && "scale-y-75",
            )}
          />
        </span>
      ))}
      <div
        ref={knob}
        role="slider"
        tabIndex={0}
        aria-label="Volume"
        aria-valuemin={0}
        aria-valuemax={TOP}
        aria-valuenow={value}
        aria-valuetext={`${percent}%`}
        onKeyDown={(e) => {
          const by = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1,
          }[e.key];
          if (!by) return;
          e.preventDefault();
          isAtEnd.current = false;
          set(value + by);
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = { angle: angleOf(e.currentTarget, e), value };
        }}
        onPointerMove={(e) => {
          if (!held.current) return;
          const now = angleOf(e.currentTarget, e);
          held.current.value +=
            (between(held.current.angle, now) / SWEEP) * TOP;
          held.current.angle = now;
          set(held.current.value);
        }}
        onLostPointerCapture={() => {
          held.current = null;
          isAtEnd.current = false;
        }}
        className="absolute inset-7 flex cursor-grab touch-none items-center justify-center rounded-full bg-control inner-ring select-none active:cursor-grabbing"
      >
        <span
          aria-hidden
          className="absolute inset-0 transition-[rotate] duration-100 ease-out"
          style={{ rotate: angle(value) }}
        >
          <span className="mx-auto mt-3 block size-2 rounded-full bg-foreground" />
        </span>
        <span className="text-4xl/none font-[525] tracking-[-0.02em] tabular-nums">
          {percent}
        </span>
      </div>
    </div>
  );
}

/** In seconds, as nobody waits here for minutes. */
const TIMERS = [
  { name: "Eggs", long: 4 },
  { name: "Tea", long: 6 },
  { name: "Pasta", long: 9 },
];

export function KitchenTimer({ play }: DemoProps) {
  const [chosen, setChosen] = useState(1);
  const [left, setLeft] = useState(TIMERS[1].long);
  const [state, setState] = useState<"still" | "running" | "ringing">("still");
  const { later, clear } = useLater();
  const time = useRef<HTMLParagraphElement>(null);
  const silence = useRef(() => {});
  const { name, long } = TIMERS[chosen];
  const start = (i: number) => {
    clear();
    silence.current();
    const seconds = TIMERS[i].long;
    const wasOn = i === chosen && state !== "still";
    setChosen(i);
    setLeft(seconds);
    if (wasOn) {
      setState("still");
      return void play("knob-end");
    }
    setState("running");
    play("timer-wind");
    for (let k = 1; k <= seconds; k++)
      later(400 + k * 1000, () => {
        setLeft(seconds - k);
        if (k < seconds) return play("timer-tick");
        setState("ringing");
        silence.current = play("timer-ring");
        move(
          time.current,
          Array.from({ length: 23 }, (_, n) => ({
            translate: `${n % 22 ? (n % 2 ? 2 : -2) : 0}px 0`,
          })),
          1100,
          { easing: "linear" },
        );
        later(2600, () => {
          setState("still");
          setLeft(seconds);
        });
      });
  };
  return (
    <div className="flex w-full max-w-60 flex-col items-center gap-6">
      <div className="text-center">
        <p
          ref={time}
          className="text-6xl/none font-[525] tracking-[-0.01em] tabular-nums"
        >
          0:0{left}
        </p>
        <p role="status" className="pt-2 text-[13px] text-muted-foreground">
          {state === "ringing"
            ? `${name}, ready`
            : state === "running"
              ? "Not yet"
              : "Press one to wind it up"}
        </p>
      </div>
      <div aria-hidden className="flex w-full gap-1.5">
        {Array.from({ length: long }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-[background-color] duration-150 ease-out",
              i < left ? "bg-foreground" : "bg-fill",
            )}
          />
        ))}
      </div>
      <div className="flex gap-1.5">
        {TIMERS.map((timer, i) => (
          <button
            key={timer.name}
            type="button"
            aria-pressed={i === chosen && state !== "still"}
            onClick={() => start(i)}
            className={buttonClass(
              i === chosen && state !== "still" ? "primary" : "quiet",
              "px-4",
            )}
          >
            {timer.name}
          </button>
        ))}
      </div>
    </div>
  );
}

const ROLL = 10;

export function FilmCamera({ play }: DemoProps) {
  const [taken, setTaken] = useState(0);
  /** The one that's next, once the film is wound on to it. */
  const [at, setAt] = useState(0);
  const [isBusy, setBusy] = useState(false);
  const { later } = useLater();
  const frames = useRef<HTMLOListElement>(null);
  const isFull = taken === ROLL;
  const press = () => {
    if (isBusy) return;
    if (isFull) {
      setTaken(0);
      setAt(0);
      return void play("film-wind");
    }
    setBusy(true);
    setTaken(taken + 1);
    play("film-shutter");
    move(frames.current!.children[taken], [{ scale: 1.18 }, { scale: 1 }], 260);
    later(420, () => {
      play("film-wind");
      // It's still for as long as the lever takes to catch.
      later(110, () => {
        setAt(taken + 1);
        setBusy(false);
      });
    });
  };
  return (
    <div className="flex flex-col items-center gap-6">
      <ol ref={frames} aria-hidden className="grid grid-cols-5 gap-2">
        {Array.from({ length: ROLL }, (_, i) => (
          <li
            key={i}
            className={cn(
              "flex size-10 items-center justify-center rounded-[14px] text-[13px] tabular-nums transition-[background-color,color] duration-150 ease-out",
              i < taken
                ? "bg-primary text-primary-foreground"
                : i === at
                  ? "bg-fill text-foreground"
                  : "bg-control text-label",
            )}
          >
            {i + 1}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={press}
        className={buttonClass(
          isFull ? "quiet" : "primary",
          cn("h-10 min-w-38 text-sm", !isFull && "pl-3"),
        )}
      >
        {!isFull && <IconCamera1 size={18} />}
        {isFull ? "New roll" : "Take a picture"}
      </button>
      <p
        role="status"
        className="-mt-3 text-[13px] text-muted-foreground tabular-nums"
      >
        {isFull ? "The roll is full" : `${ROLL - taken} left`}
      </p>
    </div>
  );
}

const STATIONS = [
  { at: 91.2, name: "Harbour weather" },
  { at: 96.4, name: "Night trains" },
  { at: 102.8, name: "Brass on Sundays" },
];
const FROM = 86;
const TO = 108;
/** Between two lines of the scale, in pixels, and how many there are to 1. */
const GAP = 10;
const LINES = 5;

export function Radio({ play }: DemoProps) {
  const [on, setOn] = useState(false);
  const [station, setStation] = useState(1);
  const { at, name } = STATIONS[station];
  const tune = (by: 1 | -1) => {
    setStation((station + by + STATIONS.length) % STATIONS.length);
    play("radio-tune");
  };
  return (
    <div className="flex w-full max-w-64 flex-col items-center gap-5">
      <p
        aria-live="polite"
        className="text-center text-[13px]/[1.5] text-muted-foreground"
      >
        <span
          className={cn(
            "block pb-1 text-5xl/none font-[525] tracking-[-0.03em] tabular-nums transition-[color] duration-150 ease-out",
            on ? "text-foreground" : "text-label",
          )}
        >
          {at.toFixed(1)}
        </span>
        {on ? name : "Off"}
      </p>
      <div
        aria-hidden
        className="relative h-9 w-full overflow-hidden mask-x-from-70%"
      >
        <div
          className="absolute inset-y-0 left-1/2 flex items-center transition-[translate] duration-280 ease-drawer"
          style={{
            gap: GAP - 2,
            translate: `${-(at - FROM) * LINES * GAP - 1}px 0`,
          }}
        >
          {Array.from({ length: (TO - FROM) * LINES + 1 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "w-0.5 shrink-0 rounded-full",
                i % LINES ? "h-3 bg-fill" : "h-5 bg-label",
              )}
            />
          ))}
        </div>
        <span
          className={cn(
            "absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 rounded-full transition-[background-color] duration-150 ease-out",
            on ? "bg-foreground" : "bg-label",
          )}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Last station"
          aria-disabled={!on}
          onClick={() => on && tune(-1)}
          className={buttonClass(
            "quiet",
            "size-10 px-0 aria-disabled:text-label",
          )}
        >
          <IconChevronLeftMedium size={18} />
        </button>
        <button
          type="button"
          aria-pressed={on}
          onClick={() => {
            setOn(!on);
            play(on ? "radio-off" : "radio-on");
          }}
          className={buttonClass(
            on ? "quiet" : "primary",
            "h-10 min-w-26 text-sm",
          )}
        >
          {on ? "Turn off" : "Turn on"}
        </button>
        <button
          type="button"
          aria-label="Next station"
          aria-disabled={!on}
          onClick={() => on && tune(1)}
          className={buttonClass(
            "quiet",
            "size-10 px-0 aria-disabled:text-label",
          )}
        >
          <IconChevronRightMedium size={18} />
        </button>
      </div>
    </div>
  );
}

/** Where to, when, and from which gate: nine letters, seven and three. */
const FLIGHTS = [
  "Lisbon   09:40  B12",
  "Oslo     10:15  A04",
  "Kyoto    11:30  C07",
  "Nairobi  12:05  B03",
  "Berlin   12:50  A11",
  "Hanoi    13:20  C02",
];
const SHOWN = [0, 1, 2];
const LETTERS = "abcdefghijklmnopqrstuvwxyz0123456789";
/** How long the whole board takes, as long as its sound does. */
const BOARD = 850;
const FLAP = 48;

export function Departures({ play }: DemoProps) {
  const [first, setFirst] = useState(0);
  const flights = (from: number) =>
    SHOWN.map((row) => FLIGHTS[(from + row) % FLIGHTS.length]);
  const [board, setBoard] = useState(flights(0));
  const { later, clear } = useLater();
  const press = () => {
    clear();
    const next = (first + 1) % FLIGHTS.length;
    const from = flights(first);
    const to = flights(next);
    setFirst(next);
    play("flap-run");
    for (let ms = 0; ms <= BOARD; ms += FLAP)
      later(ms, () =>
        setBoard(
          to.map((flight, row) =>
            [...flight]
              .map((letter, i) => {
                if (letter === from[row][i]) return letter;
                // From left to right, and the last one as the sound ends.
                const end = BOARD * (0.3 + 0.1 * row + (0.5 * i) / 18);
                const flaps = Math.ceil((end - ms) / FLAP);
                if (flaps <= 0) return letter;
                return LETTERS[(flaps * 5 + i * 11 + row) % LETTERS.length];
              })
              .join(""),
          ),
        ),
      );
  };
  return (
    <div className="flex w-full max-w-68 flex-col items-center gap-5">
      <div aria-hidden className="w-full divide-y font-mono text-[15px]">
        {board.map((flight, row) => (
          <p key={row} className="flex h-11.5 items-center whitespace-pre">
            <span className="flex-1">{flight.slice(0, 9)}</span>
            <span className="text-muted-foreground">{flight.slice(9)}</span>
          </p>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        Next is {FLIGHTS[first].replaceAll(/ +/g, " ")}
      </p>
      <button
        type="button"
        onClick={press}
        className={buttonClass("quiet", "px-4")}
      >
        Next departure
      </button>
    </div>
  );
}

const PEOPLE = [
  { name: "Grandpa", number: "417" },
  { name: "The bakery", number: "620" },
  { name: "The night porter", number: "903" },
];
/** How long the dial takes to come back from a number. */
const DIAL = 690;

export function RotaryPhone({ play }: DemoProps) {
  const [who, setWho] = useState(0);
  const [dialled, setDialled] = useState(0);
  const [state, setState] = useState<"still" | "dialling" | "talking">("still");
  const { later, clear } = useLater();
  const { name, number } = PEOPLE[who];
  const press = () => {
    clear();
    if (state !== "still") {
      play("phone-down");
      setState("still");
      setDialled(0);
      if (state === "talking") setWho((who + 1) % PEOPLE.length);
      return;
    }
    setState("dialling");
    [...number].forEach((_, i) =>
      later(i * DIAL, () => {
        setDialled(i + 1);
        play("phone-dial");
      }),
    );
    later(number.length * DIAL + 350, () => {
      setState("talking");
      play("phone-lift");
    });
  };
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-center">
        <p
          aria-label={number}
          className="flex justify-center gap-2 text-6xl/none font-[525] tabular-nums"
        >
          {[...number].map((digit, i) => (
            <span
              key={i}
              aria-hidden
              className={cn(
                "transition-[color,translate] duration-200 ease-out",
                i < dialled ? "text-foreground" : "text-label",
                i === dialled - 1 && state === "dialling" && "-translate-y-1",
              )}
            >
              {digit}
            </span>
          ))}
        </p>
        <p role="status" className="pt-3 text-sm/[1.5]">
          {name}
          <span className="block text-[13px]/[1.5] text-muted-foreground">
            {state === "talking"
              ? "Picked up"
              : state === "dialling"
                ? "Dialling…"
                : "At home"}
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={press}
        className={buttonClass(
          state === "still" ? "primary" : "quiet",
          "h-10 min-w-26 text-sm",
        )}
      >
        {state === "still" ? "Call" : "Hang up"}
      </button>
    </div>
  );
}

const MENU = [
  { name: "Espresso", price: 3 },
  { name: "Bun", price: 4 },
  { name: "Juice", price: 5 },
];

export function Till({ play }: DemoProps) {
  const [total, setTotal] = useState(0);
  const [isPaid, setPaid] = useState(false);
  return (
    <div className="flex w-full max-w-68 flex-col items-center gap-5">
      <p
        role="status"
        className="text-5xl/none font-[525] tracking-[-0.03em] tabular-nums"
      >
        ${total}
      </p>
      <div className="flex w-full flex-col gap-2">
        <div className="flex gap-2">
          {MENU.map(({ name, price }) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                play("till-key");
                setTotal((isPaid ? 0 : total) + price);
                setPaid(false);
              }}
              className="flex h-16 flex-1 flex-col items-center justify-center rounded-[20px] bg-control text-sm/[1.45] inner-ring transition-[background-color,scale] duration-150 ease-out hover:bg-control-hover active:scale-[0.97]"
            >
              {name}
              <span className="text-[13px]/[1.45] text-muted-foreground tabular-nums">
                ${price}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-disabled={!total || isPaid}
          onClick={() => {
            if (!total || isPaid) return;
            play("till-open");
            setPaid(true);
          }}
          className={buttonClass(
            isPaid || !total ? "quiet" : "primary",
            cn("h-11 text-sm", !total && "text-label"),
          )}
        >
          {isPaid && <IconCheckmark2Medium size={18} />}
          {isPaid ? "Paid" : "Charge"}
        </button>
      </div>
    </div>
  );
}
