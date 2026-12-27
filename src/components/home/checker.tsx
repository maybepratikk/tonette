"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconPlay } from "@/components/icons";
import { check, fixAll, pause, type Problem } from "@/lib/sound/check";
import type { Sounds } from "@/lib/sound/match";
import { soundNames } from "@/lib/sound/about";
import { soundIds } from "@/lib/sound/sounds";
import {
  applyFix,
  playAfter,
  trigger,
  undo,
  useStudio,
} from "@/lib/studio/store";
import { useLater } from "@/components/home/examples/shared";

const FEW = 6;

/** Listens to the whole set and says what would bother people. */
export function Checker() {
  const { sounds, past } = useStudio();
  const section = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const [near, setNear] = useState(false);
  const [result, setResult] = useState<{
    sounds: Sounds;
    problems: Problem[];
  }>();
  const [failed, setFailed] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [all, setAll] = useState(false);
  const { later, clear } = useLater();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: "400px" },
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  // Listening takes a moment, so it waits until the section is close and the
  // sliders are still.
  useEffect(() => {
    if (!near) return;
    let stale = false;
    const wait = setTimeout(async () => {
      try {
        const problems = await check(sounds);
        if (stale) return;
        setResult({ sounds, problems });
        setFailed(false);
      } catch {
        if (!stale) setFailed(true);
      }
    }, 300);
    return () => {
      stale = true;
      clearTimeout(wait);
    };
  }, [near, sounds]);

  const apply = async (
    label: string,
    make: () => Promise<Partial<Sounds>>,
    done?: () => void,
  ) => {
    // Until it has listened to the last change, its list is out of date.
    if (fixing || result?.sounds !== sounds) return;
    setFixing(true);
    try {
      const changed = await make();
      const after = { ...sounds, ...changed };
      const problems = await check(after);
      const focused = card.current?.contains(document.activeElement);
      const now = applyFix(changed, label);
      setResult({ sounds: now, problems });
      done?.();
      // The button that was pressed goes with its row.
      if (focused)
        requestAnimationFrame(() => {
          if (!card.current?.contains(document.activeElement))
            summary.current?.focus();
        });
    } catch {
      setFailed(true);
    }
    setFixing(false);
  };

  const hear = ({ id, other }: Problem) => {
    clear();
    trigger(other ?? id);
    if (other) later(pause(sounds[other]), () => playAfter(id));
  };

  const problems = result?.problems ?? [];
  const shown = all ? problems : problems.slice(0, FEW);
  const status = failed
    ? "This browser couldn’t listen to the sounds."
    : !result
      ? "Listening…"
      : problems.length
        ? `${problems.length} ${problems.length === 1 ? "thing" : "things"} to fix`
        : "Nothing to fix";

  return (
    <section
      ref={section}
      id="check"
      aria-labelledby="check-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="check-title" className="text-title">
          Sound checker
        </h2>
        <p className="text-body text-pretty">
          Listens to all {soundIds.length} sounds as you change them, for ones
          that are too loud, too long, tiring to hear all day or easy to mix up.
        </p>
      </div>

      <div ref={card} className="rounded-3xl bg-card">
        <div className="flex min-h-14 items-center justify-between gap-4 py-3 pr-3 pl-5">
          <p
            ref={summary}
            tabIndex={-1}
            aria-live="polite"
            className="text-sm/[1.5] tabular-nums outline-none"
          >
            {status}
          </p>
          <div className="flex gap-1.5">
            {past.at(-1)?.fix && (
              <button
                type="button"
                onClick={undo}
                className={buttonClass("quiet")}
              >
                Undo
              </button>
            )}
            {problems.length > 0 && (
              <button
                type="button"
                aria-disabled={fixing}
                onClick={() => apply("fixes", () => fixAll(sounds))}
                className={buttonClass("primary")}
              >
                {fixing ? "Fixing…" : "Fix all"}
              </button>
            )}
          </div>
        </div>
        {shown.length > 0 && (
          <ul>
            {shown.map((problem) => {
              const { kind, id, other, title, about, fix } = problem;
              return (
                <li
                  key={`${kind}-${id}-${other}`}
                  className="flex items-center gap-3 border-t p-3"
                >
                  <button
                    type="button"
                    aria-label={`Play ${title}`}
                    onClick={() => hear(problem)}
                    className={buttonClass(
                      "quiet",
                      "w-8 px-0 pointer-coarse:w-10",
                    )}
                  >
                    <IconPlay size={18} />
                  </button>
                  <div className="min-w-0 flex-1 text-[13px]/[1.5]">
                    <h3>{title}</h3>
                    <p className="text-pretty text-muted-foreground">{about}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Fix ${title}`}
                    // Plays the sound once it's fixed.
                    data-sound="none"
                    aria-disabled={fixing}
                    onClick={() =>
                      apply(
                        `${soundNames[id]} fix`,
                        async () => ({
                          [id]: { ...sounds[id], ...(await fix(sounds)) },
                        }),
                        () => hear(problem),
                      )
                    }
                    className={buttonClass("quiet")}
                  >
                    Fix
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {problems.length > FEW && (
          <div className="border-t p-3">
            <button
              type="button"
              aria-expanded={all}
              onClick={() => setAll(!all)}
              className={buttonClass("quiet", "w-full")}
            >
              {all ? "Show fewer" : `Show all ${problems.length}`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
