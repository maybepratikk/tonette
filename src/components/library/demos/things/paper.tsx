"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { useLater } from "@/components/home/examples/shared";
import {
  IconCheckmark2Medium,
  IconChevronLeftMedium,
  IconChevronRightMedium,
  IconTrashCan,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../kinds";
import { FALL, move } from "./kit";

const NOTES = [
  { day: "Monday", text: "More blue ink, and a thinner pen" },
  { day: "Tuesday", text: "The printer called. It’s ready on Friday" },
  { day: "Thursday", text: "Walked home the long way, along the river" },
  { day: "Friday", text: "It’s ready. It’s better than I thought" },
];

export function Notebook({ play }: DemoProps) {
  const [left, setLeft] = useState(NOTES);
  const [at, setAt] = useState(0);
  const page = useRef<HTMLDivElement>(null);
  const { day, text } = left[at];
  const comes = (from: string) =>
    move(
      page.current,
      [
        { translate: from, opacity: 0 },
        { translate: "0 0", opacity: 1 },
      ],
      260,
    );
  const turn = (by: 1 | -1) => {
    if (!left[at + by]) return;
    setAt(at + by);
    play(by > 0 ? "page-turn" : "page-back");
    comes(`${by * 32}px 0`);
  };
  const tear = () => {
    play("page-tear");
    const now = left.toSpliced(at, 1);
    setLeft(now.length ? now : NOTES);
    setAt(now.length ? Math.min(at, now.length - 1) : 0);
    comes("0 -14px");
  };
  return (
    <div className="flex h-48 w-full max-w-68 flex-col justify-between overflow-hidden rounded-3xl bg-control p-2 inner-ring pointer-coarse:rounded-card">
      <div ref={page} aria-live="polite" className="px-3 pt-3">
        <p className="text-[13px] text-muted-foreground">{day}</p>
        <p className="pt-1.5 text-xl/[1.3] font-[525] tracking-[-0.01em] text-balance">
          {text}
        </p>
      </div>
      <div className="flex items-center">
        <button
          type="button"
          aria-label="Last page"
          aria-disabled={at === 0}
          onClick={() => turn(-1)}
          className={buttonClass("icon", "aria-disabled:text-label")}
        >
          <IconChevronLeftMedium size={18} />
        </button>
        <span className="px-1 text-[13px] text-muted-foreground tabular-nums">
          {at + 1} of {left.length}
        </span>
        <button
          type="button"
          aria-label="Next page"
          aria-disabled={at === left.length - 1}
          onClick={() => turn(1)}
          className={buttonClass("icon", "aria-disabled:text-label")}
        >
          <IconChevronRightMedium size={18} />
        </button>
        <button
          type="button"
          aria-label="Tear it off"
          onClick={tear}
          className={buttonClass("icon", "ml-auto")}
        >
          <IconTrashCan size={18} />
        </button>
      </div>
    </div>
  );
}

const DRAFT = "It was a very, very dark and really quite stormy night.".split(
  " ",
);

export function Pencil({ play }: DemoProps) {
  const [crossed, setCrossed] = useState<number[]>([]);
  const [isDone, setDone] = useState(false);
  const words = DRAFT.length - crossed.length;
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="max-w-66 text-center text-xl/[1.6] font-[525] tracking-[-0.01em] text-balance">
        {DRAFT.map((word, i) => {
          const isOut = crossed.includes(i);
          if (isDone) return isOut ? null : `${word} `;
          return (
            <span key={i}>
              <button
                type="button"
                aria-pressed={isOut}
                aria-label={`Cross out ${word}`}
                onClick={() => {
                  play("pencil-line");
                  setCrossed(
                    isOut
                      ? crossed.filter((other) => other !== i)
                      : [...crossed, i],
                  );
                }}
                className={cn(
                  "relative rounded-md transition-[color] duration-200 ease-out",
                  isOut ? "text-label" : "hover:text-muted-foreground",
                )}
              >
                {word}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-0 top-[54%] h-0.5 origin-left rounded-full bg-foreground transition-[scale] duration-280 ease-out",
                    !isOut && "scale-x-0",
                  )}
                />
              </button>{" "}
            </span>
          );
        })}
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (isDone) setCrossed([]);
            else play("pencil-tick");
            setDone(!isDone);
          }}
          className={buttonClass(
            isDone ? "quiet" : "primary",
            isDone ? "" : "pl-2.5",
          )}
        >
          {!isDone && <IconCheckmark2Medium size={18} />}
          {isDone ? "Start again" : "Done"}
        </button>
        <p
          role="status"
          className="text-[13px] text-muted-foreground tabular-nums"
        >
          {crossed.length || isDone ? `${words} words` : "Press a word"}
        </p>
      </div>
    </div>
  );
}

const ASKED = [
  { who: "Ana", what: "A lens, for Paris", price: "$480" },
  { who: "Theo", what: "Two train tickets", price: "$96" },
  { who: "Mira", what: "A chair that doesn’t creak", price: "$210" },
];

export function Approval({ play }: DemoProps) {
  const [at, setAt] = useState(0);
  const [isOn, setOn] = useState(false);
  const { later } = useLater();
  const stamp = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const { who, what, price } = ASKED[at % ASKED.length];
  const press = () => {
    if (isOn) {
      setOn(false);
      setAt(at + 1);
      play("page-turn");
      return move(
        card.current,
        [
          { opacity: 0, translate: "28px 0" },
          { opacity: 1, translate: "0 0" },
        ],
        260,
      );
    }
    setOn(true);
    move(
      stamp.current,
      [
        { opacity: 0, scale: 1.8 },
        { opacity: 1, scale: 1 },
      ],
      100,
      { easing: FALL },
    );
    later(95, () => {
      play("stamp");
      move(card.current, [{ translate: "0 3px" }, { translate: "0 0" }], 220);
    });
  };
  return (
    <div className="flex w-full max-w-68 flex-col gap-2">
      <div
        ref={card}
        className="flex h-32 flex-col justify-between rounded-3xl bg-control p-5 inner-ring"
      >
        <div className="flex items-start justify-between">
          <span className="text-3xl/none font-[525] tracking-[-0.02em] tabular-nums">
            {price}
          </span>
          <span
            ref={stamp}
            className={cn(
              "flex h-6.5 items-center rounded-full text-xs",
              isOn
                ? "bg-primary px-2.5 text-primary-foreground"
                : "text-muted-foreground",
            )}
          >
            {isOn ? "Approved" : "Waiting"}
          </span>
        </div>
        <p role="status" className="text-sm/[1.5]">
          {what}
          <span className="block text-[13px]/[1.5] text-muted-foreground">
            {who}
            {isOn && " can buy it now"}
          </span>
        </p>
      </div>
      <button
        type="button"
        onPointerDown={() => {
          if (!isOn) play("stamp-ink");
        }}
        onClick={press}
        className={buttonClass(isOn ? "quiet" : "primary", "h-11 text-sm")}
      >
        {isOn ? "Next one" : "Approve"}
      </button>
    </div>
  );
}

const FULL = 24;
const NEARLY = 18;

export function Typewriter({ play }: DemoProps) {
  const [text, setText] = useState("");
  const [lines, setLines] = useState([
    { id: 0, text: "Dear Tonette," },
    { id: 1, text: "It rained all night," },
  ]);
  const page = useRef<HTMLDivElement>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        play("type-return");
        setLines([...lines, { id: lines.length, text }].slice(-3));
        setText("");
        move(
          page.current,
          [{ translate: "0 28px" }, { translate: "0 0" }],
          180,
        );
      }}
      className="flex w-full max-w-64 flex-col gap-5"
    >
      <div className="h-28 overflow-hidden mask-t-from-70%">
        <div
          ref={page}
          className="flex h-full flex-col justify-end font-mono text-[15px]/7"
        >
          {lines.map((line) => (
            <p
              key={line.id}
              className="h-7 shrink-0 truncate whitespace-pre text-muted-foreground"
            >
              {line.text}
            </p>
          ))}
          <input
            value={text}
            aria-label="The next line"
            placeholder="Type here…"
            maxLength={FULL}
            autoComplete="off"
            spellCheck={false}
            onChange={({ target: { value } }) => {
              play(value.endsWith(" ") ? "type-space" : "type-key");
              if (value.length === NEARLY && value.length > text.length)
                play("type-bell");
              setText(value);
            }}
            className="h-7 w-full shrink-0 rounded-none bg-transparent outline-none placeholder:text-label pointer-coarse:text-base"
          />
        </div>
      </div>
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden
          className="h-1 flex-1 overflow-hidden rounded-full bg-fill"
        >
          <span
            className="block h-full origin-left bg-foreground transition-[scale] duration-100 ease-out"
            style={{ scale: `${text.length / FULL} 1` }}
          />
        </span>
        <button type="submit" className={buttonClass("quiet")}>
          New line
        </button>
      </div>
    </form>
  );
}
