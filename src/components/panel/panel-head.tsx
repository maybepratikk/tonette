"use client";

import type { ComponentProps, ReactNode, RefObject } from "react";
import { History } from "@/components/panel/history";
import { Head, lasts, PanelName } from "@/components/panel/head-parts";
import { SoundPicker } from "@/components/panel/sound-picker";
import { same } from "@/lib/studio/saved";
import { plain } from "@/lib/studio/parts";
import { soundNames } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";
import {
  current,
  onPreview,
  pick,
  preview,
  resetSet,
  resetSound,
  select,
  starting,
  useStudio,
} from "@/lib/studio/store";
import styles from "./panel.module.css";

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
  used,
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
  /** The sounds an app uses, where the list has only those. */
  used?: ComponentProps<typeof SoundPicker>["used"];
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

  return (
    <Head
      open={open}
      onToggle={onToggle}
      about={all ? "all sounds" : title}
      heading={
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
          used={used}
          inert={!open}
        >
          <PanelName name={name} lead={lead} title={title}>
            {children}
          </PanelName>
        </SoundPicker>
      }
      reset={{
        title: all
          ? "Reset, keeping your edits"
          : picked
            ? "Back to how it was"
            : "Back in line with the set",
        shown: edited,
        onReset: all ? resetSet : resetSound,
      }}
      history={<History />}
      play={{
        name: all ? soundNames[active] : title,
        sound,
        onPlay: preview,
        listen: onPreview,
        // With all sounds, which of them this is.
        said: all
          ? soundNames[active]
          : silent
            ? unsure
              ? "Not heard yet"
              : "Silent"
            : lasts(sound),
      }}
    />
  );
}
