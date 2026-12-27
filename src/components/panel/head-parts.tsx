"use client";

import type { ComponentProps, ReactNode, RefObject } from "react";
import { buttonClass } from "@/components/button";
import {
  IconArrowRotateCounterClockwise,
  IconCrossMedium,
  IconPlay,
} from "@/components/icons";
import { Waveform } from "@/components/panel/waveform";
import { length, type Sound } from "@/lib/sound/engine";
import { cn } from "@/lib/utils";
import styles from "./panel.module.css";

// The top of the panel, without a store: `panel-head.tsx` has the one for the
// site and the toolbar, and the playground's panel the other.

export const lasts = (sound: Sound) => {
  const value = length(sound);
  return value < 1 ? `${Math.round(value * 1000)} ms` : `${value.toFixed(1)} s`;
};

/** The name in the head, which is also what the closed button says. */
export function PanelName({
  name,
  lead,
  title,
  children,
}: {
  name: RefObject<HTMLSpanElement | null>;
  lead: RefObject<HTMLSpanElement | null>;
  title: string;
  /** What the closed button says before it. */
  children: ReactNode;
}) {
  return (
    <span ref={name} className={cn(styles.name, "relative min-w-0")}>
      <span
        ref={lead}
        aria-hidden
        className={cn(
          styles.lead,
          "absolute inset-y-0 right-full flex items-center gap-2 pr-[5px] font-normal text-muted-foreground",
        )}
      >
        {children}
      </span>
      <span className="block truncate">{title}</span>
    </span>
  );
}

export function Head({
  open,
  onToggle,
  about,
  heading,
  reset,
  history,
  play,
}: {
  open: boolean;
  onToggle: () => void;
  /** What the panel edits, as in "Edit all sounds". */
  about: string;
  /** What has the name in it. */
  heading: ReactNode;
  reset: {
    title: string;
    /** Whether there's anything to put back. */
    shown: boolean;
    onReset: () => void;
  };
  /** Undo and redo, where there are. */
  history?: ReactNode;
  play: {
    /** The sound's name. */
    name: string;
    sound: Sound;
    onPlay: () => void;
    /** Calls back whenever it plays. */
    listen: ComponentProps<typeof Waveform>["listen"];
    /** What's said after the waveform. */
    said: string;
    /** Whether the page is told that the press has no sound of its own. */
    silent?: boolean;
  };
}) {
  return (
    <div className="relative z-10 flex flex-col gap-1.5 p-3">
      <div
        className={cn(
          "flex items-center gap-1 pr-9",
          // One more button has to fit.
          history && "pointer-coarse:gap-0",
          "pointer-coarse:pr-11",
        )}
      >
        {heading}
        {/* Before undo, as its place stays when it has nothing to do. */}
        <span className={cn(styles.fade, "shrink-0")}>
          <button
            type="button"
            aria-label={`Reset ${about}`}
            title={reset.title}
            onClick={reset.onReset}
            className={buttonClass(
              "icon",
              cn(
                "transition-[background-color,color,scale,opacity,visibility]",
                !reset.shown && "invisible scale-90 opacity-0",
              ),
            )}
          >
            <IconArrowRotateCounterClockwise size={18} />
          </button>
        </span>
        {history && (
          <div className={cn(styles.fade, "shrink-0")}>{history}</div>
        )}
      </div>

      {/* One button that covers the closed shape and is a cross on the
              panel, so it keeps the focus either way. */}
      <button
        type="button"
        data-sound="open"
        aria-expanded={open}
        aria-label={open ? "Hide the panel" : `Edit ${about}`}
        onClick={onToggle}
        className={cn(
          styles.toggle,
          "absolute top-3 right-3 z-10 flex items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,scale] duration-150 ease-out hover:bg-control hover:text-foreground focus-visible:halo-inside",
        )}
      >
        <IconCrossMedium size={18} className={styles.cross} />
      </button>

      <button
        type="button"
        data-sound={play.silent ? "none" : undefined}
        aria-label={`Play ${play.name}`}
        onClick={play.onPlay}
        className={cn(
          styles.fade,
          "group/play relative flex h-13 items-center rounded-full bg-control pr-4 pl-2 text-muted-foreground inner-ring hover:bg-control-hover",
        )}
      >
        <span className="mr-3 flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-foreground inner-ring">
          <IconPlay
            size={18}
            className="transition-[scale] duration-150 ease-out group-active/play:scale-85"
          />
        </span>
        <Waveform sound={play.sound} listen={play.listen} />
        <span className="ml-3 min-w-11 shrink-0 text-right text-xs whitespace-nowrap tabular-nums">
          {play.said}
        </span>
      </button>
    </div>
  );
}
