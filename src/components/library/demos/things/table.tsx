"use client";

import { useId, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { useLater } from "@/components/home/examples/shared";
import {
  IconBell,
  IconBubble3,
  IconBubbleQuotes,
  IconCalendar1,
  IconEmail1,
  IconGift1,
  IconHeadline,
  IconHeart,
  IconImages1,
  IconPlusMedium,
  IconReceptionBell,
  IconShuffle,
  IconStar,
  IconText1,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../kinds";
import { FALL, leaves, move } from "./kit";

const SIDES = ["Heads", "Tails"];

export function CoinToss({ play }: DemoProps) {
  const [side, setSide] = useState(0);
  const [isUp, setUp] = useState(false);
  const [tally, setTally] = useState([0, 0]);
  const { later } = useLater();
  const coin = useRef<HTMLDivElement>(null);
  const toss = () => {
    if (isUp) return;
    setUp(true);
    play("coin-toss");
    const next = Math.random() < 0.5 ? 0 : 1;
    const long = 640;
    move(
      coin.current,
      [
        { translate: "0 0", easing: "cubic-bezier(0.2, 0.7, 0.5, 1)" },
        { translate: "0 -30px", offset: 0.5, easing: FALL },
        { translate: "0 0" },
      ],
      long,
    );
    move(
      coin.current!.firstElementChild,
      Array.from({ length: 13 }, (_, i) => ({
        scale: `1 ${i % 2 ? 0.04 : 1}`,
      })),
      long,
      { easing: "linear" },
    );
    later(long / 2, () => setSide(next));
    later(long, () => {
      setUp(false);
      setTally((now) => now.with(next, now[next] + 1));
      play("coin-land");
      move(
        coin.current,
        [0, -7, 0, -2, 0].map((y) => ({ translate: `0 ${y}px` })),
        340,
      );
    });
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <div ref={coin} aria-hidden>
        <div className="flex size-26 items-center justify-center rounded-full bg-primary text-xl font-[525] tracking-[-0.01em] text-primary-foreground">
          {SIDES[side]}
        </div>
      </div>
      <p
        role="status"
        className="flex gap-4 text-[13px] text-muted-foreground tabular-nums"
      >
        {SIDES.map((name, i) => (
          <span key={name}>
            {name} <span className="text-foreground">{tally[i]}</span>
          </span>
        ))}
      </p>
      <button
        type="button"
        onClick={toss}
        className={buttonClass("quiet", "h-10 min-w-26 text-sm")}
      >
        Toss
      </button>
    </div>
  );
}

const CARDS = [
  { front: "la bicyclette", back: "the bicycle" },
  { front: "le crayon", back: "the pencil" },
  { front: "la pluie", back: "the rain" },
  { front: "le bateau", back: "the boat" },
  { front: "la bougie", back: "the candle" },
];

export function Deck({ play }: DemoProps) {
  const [deck, setDeck] = useState(CARDS);
  const [isTurned, setTurned] = useState(false);
  const { later, clear } = useLater();
  const card = useRef<HTMLButtonElement>(null);
  const pile = useRef<HTMLDivElement>(null);
  const { front, back } = deck[0];
  const turn = () => {
    clear();
    play("card-flip");
    move(card.current, [{ scale: "1 1" }, { scale: "0.04 1" }], 70, {
      easing: "linear",
    });
    later(70, () => {
      setTurned(!isTurned);
      move(card.current, [{ scale: "0.04 1" }, { scale: "1 1" }], 130);
    });
  };
  const deal = () => {
    clear();
    play("card-deal");
    setTurned(false);
    setDeck([...deck.slice(1), deck[0]]);
    move(
      card.current,
      [
        { translate: "56px 0", rotate: "4deg", opacity: 0 },
        { translate: "0 0", rotate: "0deg", opacity: 1 },
      ],
      200,
    );
  };
  const shuffle = () => {
    clear();
    play("card-shuffle");
    setTurned(false);
    later(320, () =>
      setDeck((now) => {
        const mixed = now.toSorted(() => Math.random() - 0.5);
        // Never the one that was on top, or nothing seems to have happened.
        return mixed[0] === now[0] ? mixed.toReversed() : mixed;
      }),
    );
    [...pile.current!.children].forEach((one, i) => {
      const out = {
        translate: `${[-22, 22, 0][i]}px 0`,
        rotate: `${[-5, 5, 0][i]}deg`,
      };
      const home = { translate: "0 0", rotate: "0deg" };
      move(
        one,
        [
          home,
          { ...out, offset: 0.25 },
          { ...home, offset: 0.5 },
          { ...out, offset: 0.72 },
          home,
        ],
        720,
      );
    });
  };
  return (
    <div className="flex flex-col items-center gap-7">
      <div ref={pile} className="relative h-32 w-58">
        {/* The rest of them, under the one on top. */}
        <span className="absolute inset-x-6 inset-y-0 translate-y-3.5 rounded-3xl bg-control" />
        <span className="absolute inset-x-3 inset-y-0 translate-y-1.75 rounded-3xl bg-toast inner-ring" />
        <button
          ref={card}
          type="button"
          aria-label={`${isTurned ? back : front}. Turn it over`}
          onClick={turn}
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-3xl text-xl font-[525] tracking-[-0.01em]",
            isTurned
              ? "bg-primary text-primary-foreground"
              : "bg-toast-edge inner-ring",
          )}
        >
          {isTurned ? back : front}
        </button>
      </div>
      <div className="flex gap-1.5">
        <button
          type="button"
          aria-label="Shuffle"
          onClick={shuffle}
          className={buttonClass("quiet", "size-10 px-0")}
        >
          <IconShuffle size={18} />
        </button>
        <button
          type="button"
          onClick={deal}
          className={buttonClass("quiet", "h-10 min-w-26 text-sm")}
        >
          Next card
        </button>
      </div>
    </div>
  );
}

const BLOCKS = [
  { name: "Title", Icon: IconHeadline },
  { name: "Pictures", Icon: IconImages1 },
  { name: "Text", Icon: IconText1 },
  { name: "Quote", Icon: IconBubbleQuotes },
];

export function Blocks({ play }: DemoProps) {
  const [count, setCount] = useState(2);
  const [isFalling, setFalling] = useState(false);
  const { later } = useLater();
  const page = useRef<HTMLUListElement>(null);
  const isFull = count === BLOCKS.length;
  const add = () => {
    if (isFull || isFalling) return;
    setCount(count + 1);
    later(110, () => play("block-place"));
  };
  const clear = () => {
    if (!count || isFalling) return;
    setFalling(true);
    play("block-fall");
    [...page.current!.children].forEach((block, i, all) =>
      move(
        block,
        [
          { translate: "0 0", rotate: "0deg", opacity: 1 },
          {
            translate: `${i % 2 ? 10 : -10}px 70px`,
            rotate: `${i % 2 ? 5 : -5}deg`,
            opacity: 0,
          },
        ],
        360,
        {
          easing: FALL,
          fill: "forwards",
          // The lowest one first, as the others stand on it.
          delay: (all.length - 1 - i) * 90,
        },
      ),
    );
    later(360 + count * 90, () => {
      setCount(0);
      setFalling(false);
    });
  };
  return (
    <div className="flex w-full max-w-60 flex-col items-center gap-3">
      <div className="relative h-37 w-full">
        <ul ref={page} className="flex flex-col gap-1.5">
          {BLOCKS.slice(0, count).map(({ name, Icon }) => (
            <li
              key={name}
              ref={placed}
              className="flex h-8 items-center gap-2.5 rounded-full bg-control px-3 text-[13px] inner-ring"
            >
              <Icon size={18} className="text-muted-foreground" />
              {name}
            </li>
          ))}
        </ul>
        {!count && (
          <p className="absolute inset-0 flex items-center justify-center text-[13px] text-muted-foreground">
            An empty page
          </p>
        )}
      </div>
      <div className="flex gap-1.5">
        <button
          type="button"
          aria-disabled={isFull || isFalling}
          onPointerDown={() => {
            if (!isFull && !isFalling) play("block-lift");
          }}
          onClick={add}
          className={buttonClass("quiet", "pl-2.5 aria-disabled:text-label")}
        >
          <IconPlusMedium size={18} />
          Add a block
        </button>
        <button
          type="button"
          aria-disabled={!count || isFalling}
          onClick={clear}
          className={buttonClass("quiet", "aria-disabled:text-label")}
        >
          Clear
        </button>
      </div>
      <p role="status" className="sr-only">
        {count} on the page
      </p>
    </div>
  );
}

/** From above, for as long as it takes to be heard. */
const placed = (block: HTMLElement | null) =>
  move(
    block,
    [
      { translate: "0 -26px", opacity: 0 },
      { opacity: 1, offset: 0.4 },
      { translate: "0 0" },
    ],
    130,
    { easing: FALL },
  );

export function FrontDesk({ play }: DemoProps) {
  const [rings, setRings] = useState(0);
  const { later, clear } = useLater();
  const ring = useRef<HTMLSpanElement>(null);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative">
        <span
          ref={ring}
          aria-hidden
          className="absolute inset-0 rounded-full bg-fill opacity-0"
        />
        <button
          type="button"
          aria-label="Ring the front desk"
          onClick={() => {
            clear();
            play("desk-bell");
            setRings(rings + 1);
            move(
              ring.current,
              [
                { scale: 1, opacity: 1 },
                { scale: 1.7, opacity: 0 },
              ],
              700,
            );
            later(3200, () => setRings(0));
          }}
          className={cn(
            "relative flex size-24 items-center justify-center rounded-full transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.96]",
            rings
              ? "bg-primary text-primary-foreground"
              : "bg-toast inner-ring hover:bg-toast-edge",
          )}
        >
          <IconReceptionBell size={32} />
        </button>
      </div>
      <p role="status" className="text-center text-sm/[1.5]">
        Front desk
        <span className="block text-[13px]/[1.5] text-muted-foreground">
          {rings === 0
            ? "Ring for a hand"
            : rings > 2
              ? "All right, all right"
              : "Someone’s on their way"}
        </span>
      </p>
    </div>
  );
}

/** How long it's held before it's out. */
const HOLD = 1000;

export function Launch({ play }: DemoProps) {
  const [version, setVersion] = useState(2);
  const [state, setState] = useState<"ready" | "held" | "out">("ready");
  const { later, clear } = useLater();
  const title = useRef<HTMLParagraphElement>(null);
  const isHeld = state === "held";
  const hold = () => {
    if (state !== "ready") return;
    setState("held");
    play("cork-twist");
    later(HOLD / 2, () => play("cork-twist"));
    later(HOLD, () => {
      setState("out");
      play("cork-pop");
      move(title.current, [{ scale: 1.14 }, { scale: 1 }], 280);
    });
  };
  const release = () => {
    if (!isHeld) return;
    clear();
    setState("ready");
  };
  return (
    <div className="flex w-full max-w-56 flex-col items-center gap-6">
      <div className="text-center">
        <p
          ref={title}
          className="text-6xl/none font-[525] tracking-[-0.03em] tabular-nums"
        >
          {version}.0
        </p>
        <p role="status" className="pt-2 text-[13px] text-muted-foreground">
          {state === "out" ? "It’s out" : isHeld ? "Nearly…" : "Ready to go"}
        </p>
      </div>
      {state === "out" ? (
        <button
          type="button"
          onClick={() => {
            setVersion(version + 1);
            setState("ready");
          }}
          className={buttonClass("quiet", "h-11 w-full text-sm")}
        >
          Start on the next one
        </button>
      ) : (
        <button
          type="button"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            hold();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            hold();
          }}
          onKeyUp={release}
          onBlur={release}
          onContextMenu={(e) => e.preventDefault()}
          className="relative h-11 w-full touch-none overflow-hidden rounded-full bg-control text-sm inner-ring"
        >
          Hold to launch
          {/* The same, the other way round, from the left as it's held. */}
          <span
            aria-hidden
            data-progress
            className={cn(
              "absolute inset-0 flex items-center justify-center bg-primary text-primary-foreground transition-[clip-path]",
              isHeld
                ? "ease-linear [clip-path:inset(0)]"
                : "duration-200 ease-out [clip-path:inset(0_100%_0_0)]",
            )}
            style={{ transitionDuration: isHeld ? `${HOLD}ms` : undefined }}
          >
            Hold to launch
          </span>
        </button>
      )}
    </div>
  );
}

const GLASSES = 6;

export function Water({ play }: DemoProps) {
  const [count, setCount] = useState(2);
  const { later } = useLater();
  const isFull = count === GLASSES;
  const press = () => {
    if (isFull) return setCount(0);
    play("water-drop", count + 1);
    setCount(count + 1);
    if (count + 1 === GLASSES) later(380, () => play("water-full"));
  };
  return (
    <div className="flex flex-col items-center gap-5">
      <div aria-hidden className="flex gap-2">
        {Array.from({ length: GLASSES }, (_, i) => (
          <span
            key={i}
            className="h-20 w-8 overflow-hidden rounded-full bg-control inner-ring"
          >
            <span
              className={cn(
                "block h-full rounded-full bg-primary transition-[translate] duration-280 ease-out",
                i >= count && "translate-y-[101%]",
              )}
            />
          </span>
        ))}
      </div>
      <p role="status" className="text-center text-sm/[1.5]">
        {isFull ? "That’s all for today" : "Water today"}
        <span className="block text-[13px]/[1.5] text-muted-foreground tabular-nums">
          {count} of {GLASSES} glasses
        </span>
      </p>
      <button
        type="button"
        onClick={press}
        className={buttonClass(
          isFull ? "quiet" : "primary",
          cn("h-10 min-w-30 text-sm", !isFull && "pl-3"),
        )}
      >
        {!isFull && <IconPlusMedium size={18} />}
        {isFull ? "Start again" : "A glass"}
      </button>
    </div>
  );
}

const UNREAD = [
  { name: "replies", count: 3, Icon: IconBubble3 },
  { name: "likes", count: 12, Icon: IconHeart },
  { name: "emails", count: 5, Icon: IconEmail1 },
  { name: "invites", count: 1, Icon: IconCalendar1 },
  { name: "alerts", count: 4, Icon: IconBell },
  { name: "gifts", count: 2, Icon: IconGift1 },
];
const popped = leaves(
  [
    { scale: 1, opacity: 1 },
    { scale: 1.5, opacity: 0 },
  ],
  140,
);
const risen = (bubble: HTMLElement | null) =>
  move(
    bubble,
    [
      { translate: "0 16px", scale: 0.6, opacity: 0 },
      { translate: "0 0", scale: 1, opacity: 1 },
    ],
    300,
  );

export function Bubbles({ play }: DemoProps) {
  const [read, setRead] = useState<string[]>([]);
  const left = UNREAD.reduce(
    (sum, { name, count }) => sum + (read.includes(name) ? 0 : count),
    0,
  );
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="grid grid-cols-3 gap-3">
        {UNREAD.map(({ name, count, Icon }) => {
          const isRead = read.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-label={isRead ? `No new ${name}` : `Clear ${count} ${name}`}
              aria-disabled={isRead}
              onClick={() => {
                if (isRead) return;
                setRead([...read, name]);
                play("bubble-pop");
              }}
              className={cn(
                "relative flex size-14 items-center justify-center rounded-[20px] bg-control inner-ring transition-[background-color,color,scale] duration-150 ease-out",
                isRead
                  ? "text-label"
                  : "hover:bg-control-hover active:scale-[0.96]",
              )}
            >
              <Icon size={22} />
              <span
                key={isRead ? "read" : "unread"}
                ref={isRead ? popped : risen}
                aria-hidden
                className="absolute -top-1.5 -right-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-[525] text-primary-foreground tabular-nums"
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex h-8 items-center">
        {left ? (
          <p
            role="status"
            className="text-[13px] text-muted-foreground tabular-nums"
          >
            {left} unread
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              setRead([]);
              play("bubble-more");
            }}
            className={buttonClass("quiet")}
          >
            Look for more
          </button>
        )}
      </div>
    </div>
  );
}

const WORDS = ["Oh dear", "It’s something", "Not bad", "Very good", "Lovely"];

export function Rating({ play }: DemoProps) {
  const name = useId();
  const [stars, setStars] = useState(0);
  return (
    <div className="flex flex-col items-center gap-5">
      <p aria-live="polite" className="text-xl/[1.4] font-[525]">
        {stars ? WORDS[stars - 1] : "How was it?"}
      </p>
      <div role="radiogroup" aria-label="Rating" className="flex">
        {WORDS.map((word, i) => (
          <label
            key={word}
            className="flex size-12 items-center justify-center rounded-full transition-[scale] duration-150 ease-out active:scale-[0.9] has-focus-visible:halo-inside"
          >
            <input
              type="radio"
              name={name}
              aria-label={i ? `${i + 1} stars` : "1 star"}
              checked={stars === i + 1}
              onChange={() => {
                setStars(i + 1);
                play("star", i + 1);
              }}
              className="sr-only"
            />
            <IconStar
              // Drawn as plain shapes, which can be filled.
              mode="raw"
              size={34}
              className={cn(
                "transition-[fill,color] duration-150 ease-out",
                i < stars ? "fill-current" : "fill-transparent text-label",
              )}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
