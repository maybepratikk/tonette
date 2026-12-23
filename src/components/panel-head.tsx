"use client";

import type { ReactNode, RefObject } from "react";
import { useRef } from "react";
import { buttonClass } from "@/components/button";
import { History } from "@/components/history";
import {
  IconArrowRotateCounterClockwise,
  IconCrossMedium,
  IconPlay,
} from "@/components/icons";
import { SoundPicker } from "@/components/sound-picker";
import { Waveform } from "@/components/waveform";
import { length } from "@/lib/engine";
import { same } from "@/lib/saved";
import { animate } from "@/lib/motion";
import { plain } from "@/lib/parts";
import { soundNames, type SoundId } from "@/lib/sounds";
import {
  current,
  pick,
  preview,
  resetSet,
  resetSound,
  select,
  starting,
  useStudio,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import styles from "./panel.module.css";

const seconds = (value: number) =>
  value < 1 ? `${Math.round(value * 1000)} ms` : `${value.toFixed(1)} s`;

/**
 * The top of the panel: what's being edited, undo, and the sound itself. The
 * name is also what the closed button says, after `children`.
 */
export function PanelHead({
  open,
  onToggle,
  name,
  lead,
  selected,
  parts: listed,
  unsure = false,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  name: RefObject<HTMLSpanElement | null>;
  lead: RefObject<HTMLSpanElement | null>;
  /** What was picked on the page, when that has another name than its sound. */
  selected?: string;
  /** The parts to pick from the list, by name, and what they're called. */
  parts?: Record<string, string>;
  /** Whether its silence isn't the whole story, as its code may play one. */
  unsure?: boolean;
  children: ReactNode;
}) {
  const studio = useStudio();
  const { base, mix, links, all, active, picked, parts } = studio;
  const { sound, name: one, changed, silent } = current(studio);
  const title = all ? "All sounds" : (selected ?? one);
  const start = starting();
  // Whether Reset has anything to put back.
  const edited = all
    ? !same(mix, start.mix) ||
      !same(links, start.links) ||
      !same(base, start.base)
    : changed;
  const played = useRef<HTMLSpanElement>(null);

  return (
    <div className="relative z-10 flex flex-col gap-1.5 p-3">
      <div className="flex items-center gap-1 pr-9 pointer-coarse:gap-0 pointer-coarse:pr-11">
        <SoundPicker
          value={all ? "all" : picked ? `part:${picked.key}` : active}
          onChange={(what) => {
            if (what.startsWith("part:")) {
              const key = what.slice(5);
              const part = parts?.[key] ?? picked?.part;
              if (part) pick(key, plain(part));
            } else select(what as SoundId | "all");
            preview();
          }}
          fadeClass={styles.fade}
          parts={listed}
          inert={!open}
        >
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
        </SoundPicker>
        {/* Before undo, as its place stays when it has nothing to do. */}
        <span className={cn(styles.fade, "shrink-0")}>
          <button
            type="button"
            aria-label={`Reset ${all ? "all sounds" : title}`}
            title={
              all
                ? "Reset, keeping your edits"
                : picked
                  ? "Back to how it was"
                  : "Back in line with the set"
            }
            onClick={all ? resetSet : resetSound}
            className={buttonClass(
              "icon",
              cn(
                "transition-[background-color,color,scale,opacity,visibility]",
                !edited && "invisible scale-90 opacity-0",
              ),
            )}
          >
            <IconArrowRotateCounterClockwise size={18} />
          </button>
        </span>
        <div className={cn(styles.fade, "shrink-0")}>
          <History />
        </div>
      </div>

      {/* One button that covers the closed shape and is a cross on the
              panel, so it keeps the focus either way. */}
      <button
        type="button"
        data-sound="open"
        aria-expanded={open}
        aria-label={
          open ? "Hide the panel" : `Edit ${all ? "all sounds" : title}`
        }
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
        aria-label={`Play ${all ? soundNames[active] : title}`}
        onClick={() => {
          preview();
          // Only when it's pressed: a slider plays the sound again and again
          // as it's dragged, and this would never sit still.
          if (played.current && !silent) animate(played.current, sound);
        }}
        className={cn(
          styles.fade,
          "group/play relative flex h-13 items-center rounded-full bg-control pr-4 pl-2 text-muted-foreground inner-ring hover:bg-control-hover",
        )}
      >
        <span
          ref={played}
          className="mr-3 flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-foreground inner-ring"
        >
          <IconPlay
            size={18}
            className="transition-[scale] duration-150 ease-out group-active/play:scale-85"
          />
        </span>
        <Waveform sound={sound} />
        {/* With all sounds, which of them this is. */}
        <span className="ml-3 min-w-11 shrink-0 text-right text-xs whitespace-nowrap tabular-nums">
          {all
            ? soundNames[active]
            : silent
              ? unsure
                ? "Not heard yet"
                : "Silent"
              : seconds(length(sound))}
        </span>
      </button>
    </div>
  );
}
