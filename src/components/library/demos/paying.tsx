"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/button";
import { FIELD, useLater } from "@/components/home/examples/shared";
import {
  IconCheckmark2Medium,
  IconCrossMedium,
  IconTicket,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DemoProps } from "./kinds";

const CARDS = [
  { name: "Everyday card", digits: "4242", works: true },
  { name: "Expired card", digits: "0019", works: false },
];

export function Checkout({ play }: DemoProps) {
  const name = useId();
  const [card, setCard] = useState(0);
  const [state, setState] = useState<"ready" | "busy" | "paid" | "declined">(
    "ready",
  );
  const { later } = useLater();
  const pay = () => {
    if (state === "busy") return;
    if (state === "paid") return setState("ready");
    setState("busy");
    later(700, () => {
      const { works } = CARDS[card];
      setState(works ? "paid" : "declined");
      play(works ? "paid" : "declined");
    });
  };
  return (
    <div className="flex w-full max-w-64 flex-col gap-4">
      <div role="radiogroup" aria-label="Pay with">
        {CARDS.map(({ name: label, digits }, i) => (
          <label
            key={digits}
            className="group/card flex h-11 items-center gap-3 rounded-full text-sm has-focus-visible:halo"
          >
            <input
              type="radio"
              name={name}
              checked={card === i}
              onChange={() => {
                setCard(i);
                setState("ready");
              }}
              onClick={() => play("select")}
              className="sr-only"
            />
            <span
              className={cn(
                "flex size-5 items-center justify-center rounded-full transition-[background-color,scale] duration-150 ease-out group-active/card:scale-90",
                card === i ? "bg-primary" : "bg-control inner-ring",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full bg-primary-foreground transition-[scale,opacity] duration-150 ease-out",
                  card !== i && "scale-50 opacity-0",
                )}
              />
            </span>
            <span className="flex-1">{label}</span>
            <span className="text-muted-foreground tabular-nums">{digits}</span>
          </label>
        ))}
      </div>
      <button
        type="button"
        aria-disabled={state === "busy"}
        onClick={pay}
        className={buttonClass(
          state === "paid" ? "quiet" : "primary",
          "h-11 text-sm",
        )}
      >
        {state === "paid" && <IconCheckmark2Medium size={18} />}
        {state === "busy" ? "Paying…" : state === "paid" ? "Paid" : "Pay $42"}
      </button>
      <p
        role="status"
        className="h-5 text-center text-[13px]/[1.5] text-muted-foreground"
      >
        {state === "declined" && "Declined. Try the other one."}
      </p>
    </div>
  );
}

export function PromoCode({ play }: DemoProps) {
  const [code, setCode] = useState("LETITSNOW");
  const [used, setUsed] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-64 flex-col items-center gap-6">
      <p
        aria-live="polite"
        className="flex items-baseline gap-2.5 text-5xl/none font-[525] tracking-[-0.03em] tabular-nums"
      >
        {used ? "$36" : "$48"}
        <span
          className={cn(
            "text-xl/none font-normal tracking-normal text-label line-through",
            !used && "hidden",
          )}
        >
          $48
        </span>
      </p>
      {used ? (
        <p className="flex h-11 items-center gap-2 rounded-full bg-control pr-1.5 pl-4 text-sm inner-ring transition-[opacity,scale] duration-200 ease-out starting:scale-95 starting:opacity-0 pointer-coarse:pr-0.5">
          <IconTicket size={18} className="text-muted-foreground" />
          {used}
          <button
            type="button"
            aria-label="Take the code off"
            onClick={() => {
              setUsed(null);
              play("uncheck");
            }}
            className={buttonClass("icon")}
          >
            <IconCrossMedium size={18} />
          </button>
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim()) return;
            setUsed(code.trim().toUpperCase());
            play("coupon");
          }}
          className="relative w-full"
        >
          <input
            aria-label="Promo code"
            placeholder="Any code will do"
            maxLength={14}
            autoComplete="off"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={cn(FIELD, "h-11 rounded-full pr-20 uppercase")}
          />
          <button
            type="submit"
            className={buttonClass(
              "primary",
              "absolute top-1.5 right-1.5 pointer-coarse:h-8",
            )}
          >
            Apply
          </button>
        </form>
      )}
    </div>
  );
}
