"use client";

import type { ReactNode, RefObject } from "react";
import { useRef } from "react";
import { buttonClass } from "@/components/button";
import { History } from "@/components/history";
import {
  IconArrowRotateCounterClockwise,
  IconCrossSmall,
  IconPlay,
} from "@/components/icons";
import { useMoves } from "@/components/moves";
import { SoundPicker } from "@/components/sound-picker";
import { Waveform } from "@/components/waveform";
import { length } from "@/lib/engine";
import { same } from "@/lib/saved";
import { flat } from "@/lib/set";
import { soundNames } from "@/lib/sounds";
import {
  preview,
  resetSet,
  resetSound,
  select,
  startingSounds,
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
  children,
}: {
  open: boolean;
  onToggle: () => void;
  name: RefObject<HTMLSpanElement | null>;
  lead: RefObject<HTMLSpanElement | null>;
  children: ReactNode;
}) {
  const { base, mix, edits, sounds, all, active } = useStudio();
  const sound = sounds[active];
  const title = all ? "All sounds" : soundNames[active];
  // Whether Reset has anything to put back.
  const edited = all
    ? !same(mix, flat) || !same(base, startingSounds())
    : edits[active] !== undefined;
  const played = useRef<HTMLSpanElement>(null);
  useMoves(played);

  return (
    <div className="relative z-10 flex flex-col gap-1.5 p-3">
      <div className="flex items-center gap-1 pr-9 pointer-coarse:pr-11">
        <SoundPicker
          value={all ? "all" : active}
          onChange={(what) => {
            select(what);
            preview();
          }}
          fadeClass={styles.fade}
          inert={!open}
        >
          <span ref={name} className={cn(styles.name, "relative")}>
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
            {title}
          </span>
        </SoundPicker>
        <div className={styles.fade}>
          <History />
        </div>
        <span className={styles.fade}>
          <button
            type="button"
            aria-label={`Reset ${all ? "all sounds" : title}`}
            title={
              all ? "Reset, keeping your edits" : "Back in line with the set"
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
            <IconArrowRotateCounterClockwise size={16} />
          </button>
        </span>
      </div>

      {/* One button that covers the closed shape and is a cross on the
              panel, so it keeps the focus either way. */}
      <button
        type="button"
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
        <IconCrossSmall size={18} className={styles.cross} />
      </button>

      <button
        type="button"
        aria-label={`Play ${soundNames[active]}`}
        onClick={preview}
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
            size={16}
            className="transition-[scale] duration-150 ease-out group-active/play:scale-85"
          />
        </span>
        <Waveform sound={sound} />
        {/* With all sounds, which of them this is. */}
        <span className="ml-3 min-w-11 shrink-0 text-right text-xs whitespace-nowrap tabular-nums">
          {all ? soundNames[active] : seconds(length(sound))}
        </span>
      </button>
    </div>
  );
}
