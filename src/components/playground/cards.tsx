"use client";

import { useEffect, useRef, useState } from "react";
import { Back, cardName, Face } from "@/components/playground/card-faces";
import styles from "@/components/playground/cards.module.css";
import { isStill, Spring, useLoop } from "@/components/playground/loop";
import {
  Inner,
  note,
  sceneClass,
  useStage,
} from "@/components/playground/scene";
import { sound } from "@/lib/site/playground";
import { cn } from "@/lib/utils";

const HAND = 7;
const LAYERS = 12;
// The deck, and the point far below that the hand turns around.
const DECK = { x: -182, y: 4 };
const PIVOT = { x: 68, y: 372 };
const REACH = 366;
const STEP = 7.4;

const spots = [...Array(HAND).keys()];
const layers = [...Array(LAYERS).keys()];
const angleOf = (i: number) => (i - (HAND - 1) / 2) * STEP;

interface Laid {
  card: number;
  up: boolean;
}

// Before anything is shuffled, the same for everyone.
const FIRST: Laid[] = [12, 22, 48, 5, 37, 0, 19].map((card) => ({
  card,
  up: true,
}));

const makeCard = () => ({
  x: new Spring(0, 0.36, 0.86),
  y: new Spring(0, 0.36, 0.86),
  turn: new Spring(0, 0.36, 0.86),
  flip: new Spring(180, 0.42, 0.78),
});

interface Todo {
  at: number;
  run: () => void;
}

export function Cards() {
  const { box, inner, locate } = useStage(590);
  const [hand, setHand] = useState(FIRST);
  const [at, setAt] = useState<number | null>(null);
  // In the hand, or on the way to and from the deck.
  const [away, setAway] = useState<boolean[]>(() => spots.map(() => false));
  const [busy, setBusy] = useState(false);
  const springs = useRef<ReturnType<typeof makeCard>[]>(null);
  const pile = useRef<ReturnType<typeof makeCard>[]>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const sheets = useRef<(HTMLElement | null)[]>([]);
  const todo = useRef<Todo[]>([]);
  const clock = useRef(0);
  const press = useRef<{ x: number; at: number | null } | null>(null);

  const wake = useLoop(box, (seconds) => {
    clock.current += seconds * 1000;
    while (todo.current[0]?.at <= clock.current) todo.current.shift()!.run();
    let moving = todo.current.length > 0;
    springs.current?.forEach(({ x, y, turn, flip }, i) => {
      for (const s of [x, y, turn, flip]) if (s.step(seconds)) moving = true;
      // It comes up off the table as it turns over.
      const over = Math.sin((flip.value * Math.PI) / 180);
      cards.current[i]!.style.transform =
        `translate(${x.value}px, ${y.value - Math.abs(over) * 14}px) rotate(${turn.value}deg) perspective(700px) rotateY(${flip.value}deg)`;
    });
    pile.current?.forEach(({ x, y, turn }, i) => {
      for (const s of [x, y, turn]) if (s.step(seconds)) moving = true;
      sheets.current[i]!.style.transform =
        `translate(${x.value}px, ${y.value}px) rotate(${turn.value}deg)`;
    });
    return moving;
  });

  useEffect(() => {
    const first = !springs.current;
    springs.current ??= spots.map(makeCard);
    pile.current ??= layers.map((i) => {
      const sheet = makeCard();
      sheet.x.jump(DECK.x - i * 0.25);
      sheet.y.jump(DECK.y - i * 0.9);
      return sheet;
    });
    const still = first || isStill();
    springs.current.forEach((spring, i) => {
      let to = { x: DECK.x - 3, y: DECK.y - LAYERS * 0.9, turn: 0, flip: 180 };
      if (!away[i]) {
        const lean = at === null || at === i ? 0 : Math.sign(i - at) * 2.1;
        const turn = angleOf(i) + lean;
        const reach = REACH + (at === i ? 24 : 0);
        const angle = (turn * Math.PI) / 180;
        to = {
          x: PIVOT.x + Math.sin(angle) * reach,
          y: PIVOT.y - Math.cos(angle) * reach,
          turn,
          flip: hand[i].up ? 0 : 180,
        };
      }
      for (const key of ["x", "y", "turn", "flip"] as const)
        if (still) spring[key].jump(to[key]);
        else spring[key].target = to[key];
    });
    wake.current();
  }, [hand, at, away, wake]);

  const under = ({ x, y }: { x: number; y: number }) => {
    const [dx, dy] = [x - PIVOT.x, PIVOT.y - y];
    const far = Math.hypot(dx, dy);
    if (far < REACH - 74 || far > REACH + 98) return null;
    const spot = (Math.atan2(dx, dy) * 180) / Math.PI / STEP + (HAND - 1) / 2;
    // Each shows its left part, and the last one all of it.
    const i = Math.round(spot + 0.45);
    return spot < -1.1 || spot > HAND
      ? null
      : Math.min(Math.max(i, 0), HAND - 1);
  };

  const point = (next: number | null) => {
    if (next === at) return;
    setAt(next);
    if (next !== null && !busy)
      sound("cards", "fan", { up: note(next), at: (next - 2) / 6 });
  };

  const flip = (i: number) => {
    if (busy) return;
    setHand(
      hand.map((laid, j) => (j === i ? { ...laid, up: !laid.up } : laid)),
    );
    sound("cards", "flip", { up: hand[i].up ? -2 : 0, at: (i - 2) / 6 });
  };

  /** All back to the deck, one half through the other, and seven new ones. */
  const shuffle = () => {
    if (busy) return;
    setBusy(true);
    setAt(null);
    const still = isStill();
    const now = clock.current;
    const plan: Todo[] = [];
    const later = (ms: number, run: () => void) =>
      plan.push({ at: now + ms, run });
    spots.forEach((n) => {
      const i = HAND - 1 - n;
      later(n * 45, () => {
        setAway((from) => from.map((was, j) => was || j === i));
        sound("cards", "deal", { up: -3 - n * 0.4, force: 0.6, at: -0.4 });
      });
    });
    const sheets = pile.current!;
    const put = (i: number, x: number, y: number, turn: number) => {
      const spring = sheets[i];
      const to = { x: DECK.x + x, y: DECK.y - i * 0.9 + y, turn };
      for (const key of ["x", "y", "turn"] as const)
        if (still) spring[key].jump(to[key]);
        else spring[key].target = to[key];
    };
    later(560, () =>
      layers.forEach((i) => {
        const half = i % 2 ? 1 : -1;
        put(i, half * 36, -Math.floor(i / 2) * 1.6, half * 9);
      }),
    );
    layers.forEach((i) =>
      later(800 + i * 42, () => {
        put(i, -i * 0.25, 0, 0);
        sound("cards", "shuffle", {
          up: i * 0.5,
          at: -0.45 + (i % 2) * 0.12,
        });
      }),
    );
    later(1380, () => {
      const rest = [...Array(52).keys()];
      setHand(
        spots.map(() => ({
          card: rest.splice(Math.floor(Math.random() * rest.length), 1)[0],
          up: true,
        })),
      );
    });
    spots.forEach((i) =>
      later(1420 + i * 95, () => {
        setAway((from) => from.map((was, j) => was && j !== i));
        sound("cards", "deal", { up: note(i) / 2, at: (i - 2) / 6 });
      }),
    );
    later(1420 + HAND * 95, () => setBusy(false));
    todo.current = plan.sort((a, b) => a.at - b.at);
    wake.current();
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label="Cards. The arrow keys go through the hand, and Enter turns one over."
      className={cn(sceneClass, "touch-pan-y", at !== null && "cursor-pointer")}
      onPointerDown={(e) => {
        if (e.button || (e.target as Element).closest("[data-deck]")) return;
        const found = under(locate(e));
        press.current = { x: e.clientX, at: found };
        if (e.pointerType !== "mouse") point(found);
      }}
      onPointerMove={(e) => point(under(locate(e)))}
      onPointerLeave={() => {
        press.current = null;
        point(null);
      }}
      onPointerUp={(e) => {
        const from = press.current;
        press.current = null;
        if (!from || from.at === null || Math.abs(e.clientX - from.x) > 8)
          return;
        flip(from.at);
      }}
    >
      <Inner ref={inner}>
        <div
          className={styles.shade}
          style={{ left: DECK.x - 70, top: DECK.y + 40 }}
        />
        {layers.map((i) => (
          <div
            key={i}
            ref={(el) => {
              sheets.current[i] = el;
            }}
            className={cn(styles.card, styles.sheet)}
          >
            {i > LAYERS - 3 && <Back />}
          </div>
        ))}
        <button
          type="button"
          data-sound="none"
          data-deck=""
          aria-label="Shuffle and deal"
          aria-disabled={busy}
          onClick={shuffle}
          className={cn(styles.deck, "focus-visible:halo")}
          style={{ left: DECK.x - 53, top: DECK.y - 84 }}
        />
        {hand.map(({ card, up }, i) => (
          <div
            key={i}
            ref={(el) => {
              cards.current[i] = el;
            }}
            className={cn(styles.card, styles.solid)}
            style={{ zIndex: i + 1 }}
          >
            <div className={styles.front}>
              <Face card={card} />
            </div>
            <div className={styles.back}>
              <Back />
            </div>
            <button
              type="button"
              data-sound="none"
              tabIndex={i === (at ?? 0) ? 0 : -1}
              aria-label={up ? cardName(card) : "A card, face down"}
              onClick={(e) => {
                if (e.detail === 0) flip(i);
              }}
              onFocus={(e) => {
                if (e.target.matches(":focus-visible")) point(i);
              }}
              onBlur={() => setAt(null)}
              onKeyDown={(e) => {
                const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                if (!by) return;
                e.preventDefault();
                cards.current[i + by]
                  ?.querySelector("button")
                  ?.focus({ preventScroll: true });
              }}
              className={cn(styles.button, "focus-visible:halo")}
            />
          </div>
        ))}
      </Inner>
    </div>
  );
}
