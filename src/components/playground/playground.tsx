"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { IconSettingsSliderHor } from "@/components/icons";
import { CodeLine } from "@/components/playground/code-line";
import { Balls } from "@/components/playground/balls";
import { Bricks } from "@/components/playground/bricks";
import { Cards } from "@/components/playground/cards";
import { Safe } from "@/components/playground/safe";
import { Cradle } from "@/components/playground/cradle";
import { Glasses } from "@/components/playground/glasses";
import { Marble } from "@/components/playground/marble";
import { Camera } from "@/components/playground/camera";
import { Keyboard } from "@/components/playground/keyboard";
import { Cds } from "@/components/playground/cds";
import { PlaygroundPanel } from "@/components/playground/panel";
import { TrackPlayground } from "@/components/playground/track-playground";
import {
  examples,
  hear,
  openPanel,
  read,
  show,
  shownIn,
  turnTo,
  usePlayground,
  type ExampleId,
} from "@/lib/site/playground";
import { cn } from "@/lib/utils";
import { listen } from "../../../runtime/listen";

const SCENES: Record<ExampleId, ComponentType> = {
  cds: Cds,
  balls: Balls,
  bricks: Bricks,
  cards: Cards,
  safe: Safe,
  cradle: Cradle,
  glasses: Glasses,
  marble: Marble,
  camera: Camera,
  keyboard: Keyboard,
};

/** Browsers keep a page silent until the first click or key. Says so once. */
export function Quiet() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (navigator.userActivation?.hasBeenActive) return;
    const show = setTimeout(() => setQuiet(true));
    const hide = () => setQuiet(false);
    window.addEventListener("pointerdown", hide, { once: true });
    window.addEventListener("keydown", hide, { once: true });
    return () => {
      clearTimeout(show);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("keydown", hide);
    };
  }, []);
  return (
    <span
      className={cn(
        "transition-opacity duration-300 ease-out",
        !quiet && "opacity-0",
      )}
      aria-hidden={!quiet}
    >
      {" "}
      Click once to turn the sound on.
    </span>
  );
}

/** Things to play with, each with a few sounds the panel changes. */
export function Playground() {
  const now = usePlayground();
  const boxes = useRef(new Map<ExampleId, HTMLElement>());

  // The site's own buttons here play the sounds as they came.
  useEffect(() => listen({ links: true }), []);

  // Scrolled to one, the panel is about that one.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const sheet = document.querySelector("aside[data-sheet]");
      const wide = window.matchMedia("(min-width: 56rem)").matches;
      const seen =
        window.innerHeight - (wide || !sheet ? 0 : sheet.clientHeight);
      const middle = seen / 2;
      let nearest: ExampleId | undefined;
      let least = Infinity;
      for (const [id, box] of boxes.current) {
        const { top, bottom } = box.getBoundingClientRect();
        const far = Math.max(top - middle, middle - bottom, 0);
        if (far < least) [nearest, least] = [id, far];
      }
      if (nearest) turnTo(nearest);
    };
    const onScroll = () => (frame ||= requestAnimationFrame(update));
    // The page can come back scrolled to one already.
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Up clear of the sheet: with its title, or on a short phone only the scene.
  const onSheet = useCallback(() => {
    const box = boxes.current.get(read().example)!;
    const scene = box.querySelector("[role=group]")!.getBoundingClientRect();
    const sheet = Math.min(window.innerHeight / 2, 26 * 16);
    window.scrollBy({
      top: Math.max(
        box.getBoundingClientRect().top - 16,
        scene.bottom - (window.innerHeight - sheet) + 8,
      ),
    });
  }, []);

  return (
    <>
      {examples.map(({ id, title, about, voices }) => {
        const Scene = SCENES[id];
        const shown = shownIn(now, id);
        return (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-title`}
            ref={(el) => {
              if (el) boxes.current.set(id, el);
              return () => {
                boxes.current.delete(id);
              };
            }}
            className="flex scroll-mt-4 flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-x-6 gap-y-1 max-sm:flex-col">
              <div className="sm:flex-1">
                <h2 id={`${id}-title`} className="text-title">
                  {title}
                </h2>
                <p className="text-body text-pretty">{about}</p>
              </div>
              <div className="flex shrink-0 gap-3">
                {voices.map((voice) => {
                  const chosen = now.example === id && shown.id === voice.id;
                  return (
                    <button
                      key={voice.id}
                      type="button"
                      data-sound="none"
                      aria-pressed={chosen}
                      aria-label={`Edit ${voice.name}`}
                      onClick={() => {
                        show(id, voice.id);
                        hear();
                        openPanel();
                      }}
                      className={cn(
                        "relative flex items-center gap-1.5 rounded-md text-[13px]/[21px] transition-colors duration-150 ease-out before:absolute before:-inset-x-1.5 before:-inset-y-2.5 hover:text-foreground",
                        chosen ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      <IconSettingsSliderHor size={18} />
                      {voice.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              onPointerDownCapture={() => turnTo(id)}
              onFocusCapture={() => turnTo(id)}
              onKeyDownCapture={(e) => {
                // The browser's own shortcuts, like Back and Reload.
                if (e.metaKey || e.ctrlKey || e.altKey) e.stopPropagation();
                // Held down, a button would be pressed over and over.
                else if (e.repeat && e.key === "Enter") e.preventDefault();
              }}
              className="overflow-hidden rounded-3xl bg-card"
            >
              <Scene />
              <CodeLine example={id} />
            </div>
          </section>
        );
      })}
      <PlaygroundPanel onSheet={onSheet} />
      <TrackPlayground />
    </>
  );
}
