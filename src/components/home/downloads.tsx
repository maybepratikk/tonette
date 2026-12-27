"use client";

import { useEffect, useState } from "react";
import { isStill } from "@/components/playground/loop";
import type { Downloaded } from "@/lib/site/counts";

const KEPT = "tonette-downloads";

/** Fewer than this are just said. */
const MANY = 1000;

/** About how many steps it takes in an hour, at one every 1.5 to 5 seconds. */
const STEPS = 1100;

function kept() {
  try {
    return Math.floor(Number(localStorage.getItem(KEPT))) || 0;
  } catch {
    return 0;
  }
}

function keep(count: number) {
  try {
    localStorage.setItem(KEPT, String(count));
  } catch {}
}

/**
 * The downloads from npm. npm only adds a day once it's over, so from a
 * thousand on, the newest ones are counted in while someone watches. It never
 * says more than npm does, and carries on where it was after a reload.
 */
export function Downloads({ from, total }: Downloaded) {
  const counts = total >= MANY;
  const [count, setCount] = useState(counts ? from : total);

  useEffect(() => {
    if (!counts) return;
    let timer: ReturnType<typeof setTimeout>;
    let now = isStill() ? total : Math.max(from, Math.min(kept(), total));
    const show = () => {
      setCount(now);
      if (now >= total) return;
      timer = setTimeout(step, 1500 + Math.random() * 3500);
    };
    const step = () => {
      if (!document.hidden) {
        const most = (2 * (total - from)) / STEPS;
        now = Math.min(total, now + 1 + Math.floor(Math.random() * most));
        keep(now);
      }
      show();
    };
    show();
    return () => clearTimeout(timer);
  }, [counts, from, total]);

  return (
    <p className="text-[13px]/[1.5] text-muted-foreground tabular-nums">
      {count.toLocaleString("en")} downloads
    </p>
  );
}
