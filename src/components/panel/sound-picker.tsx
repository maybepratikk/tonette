"use client";

import { useState, type ReactNode } from "react";
import { IconChevronDownMedium } from "@/components/icons";
import { SoundMenu } from "@/components/panel/sound-menu";
import { soundGroups, soundNames } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";
import { useStudio } from "@/lib/studio/store";
import { cn } from "@/lib/utils";

/** A sound, all of them, or a part of an app that has one of its own. */
export type Choice = SoundId | "all" | `part:${string}`;

/**
 * Picks all sounds or one of them, from a list grouped like the page, with a
 * dot on the edited ones. In an app it starts with only the ones used there.
 */
export function SoundPicker({
  value,
  onChange,
  parts,
  used,
  fadeClass,
  inert,
  children,
}: {
  value: Choice;
  onChange: (choice: Choice) => void;
  /** The parts to pick from as well, by name, and what they're called. */
  parts?: Record<string, string>;
  /** The sounds an app uses, and how many of each are on the page. */
  used?: {
    ids: string[];
    counts: Partial<Record<string, number>>;
    /** What it has besides ours, from a preset of the library. */
    more: string[];
  };
  /** For all but the name, which stays when the panel closes. */
  fadeClass: string;
  inert: boolean;
  /** The name. */
  children: ReactNode;
}) {
  const { detached, parts: made } = useStudio();
  // All of them only once they're asked for.
  const [whole, setWhole] = useState(false);
  const own = new Map<Choice, string>(
    Object.entries(parts ?? {}).map(([key, label]) => [`part:${key}`, label]),
  );
  const picked = [...own.keys()];
  // Some have their name from the code, and weren't picked here.
  const isNamed = (choice: Choice) => {
    const part = made?.[choice.slice(5)];
    return !!used && !!part && !part.where;
  };
  // Those of a preset are only worth a line once the app uses them.
  const isMore = (choice: Choice) => !!used?.more.includes(choice.slice(5));
  const isListed = (choice: Choice) =>
    !isMore(choice) ||
    choice === value ||
    !!used?.ids.includes(choice.slice(5));
  const some = {
    title: "In your app",
    items: [
      // The whole list has them in their groups.
      ...(whole ? [] : soundGroups.flatMap(({ sounds }) => sounds)).filter(
        (id) => used?.ids.includes(id) || id === value,
      ),
      ...picked.filter((choice) => isNamed(choice) && isListed(choice)),
    ],
  };
  const others = picked.filter((choice) => isMore(choice) && !isListed(choice));
  const selected = {
    title: "Selected",
    items: picked.filter((choice) => !isNamed(choice)),
  };
  return (
    <SoundMenu<Choice | "more">
      label="Sound to edit"
      value={value}
      groups={[
        { items: ["all"] as const },
        ...[selected, ...(used ? [some] : [])].filter(
          ({ items }) => items.length,
        ),
        ...(used && !whole
          ? [{ items: ["more"] as const, quiet: true }]
          : soundGroups.map(({ title, sounds }) => ({ title, items: sounds }))),
        ...(whole && others.length
          ? [{ title: "More from the library", items: others }]
          : []),
      ]}
      nameOf={(choice) =>
        choice === "all"
          ? "All sounds"
          : choice === "more"
            ? "More sounds"
            : (own.get(choice) ?? soundNames[choice as SoundId])
      }
      afterName={(choice) => {
        const count = used?.counts[choice.replace(/^part:/, "")];
        return (
          <>
            {!!count && !whole && (
              <span className="text-xs text-muted-foreground tabular-nums">
                <span className="sr-only">, </span>
                {count}
                <span className="sr-only"> on this page</span>
              </span>
            )}
            {choice in detached && detached[choice as SoundId] && (
              <span className="size-1.5 rounded-full bg-muted-foreground">
                <span className="sr-only">, partly detached</span>
              </span>
            )}
          </>
        );
      }}
      onClose={() => setWhole(false)}
      onChange={(choice) => {
        if (choice !== "more") return onChange(choice);
        setWhole(true);
        return true;
      }}
      inert={inert}
      className="z-10 mr-auto min-w-0"
      buttonClassName="group/picker relative flex h-8 max-w-full items-center gap-1.5 rounded-full pr-2.5 pl-3.5 text-sm font-[475] whitespace-nowrap text-foreground transition-[scale] duration-150 ease-out active:scale-[0.97] pointer-coarse:h-10"
    >
      {({ open, instant }) => (
        <>
          <span
            aria-hidden
            className={cn(
              fadeClass,
              "absolute inset-0 rounded-full inner-ring transition-[background-color] duration-150 ease-out",
              open
                ? "bg-fill"
                : "bg-control group-hover/picker:bg-control-hover",
            )}
          />
          {children}
          <span
            aria-hidden
            className={cn(fadeClass, "shrink-0 text-muted-foreground")}
          >
            <IconChevronDownMedium
              size={18}
              className={cn(
                "transition-[rotate] ease-out",
                instant ? "duration-0" : open ? "duration-180" : "duration-120",
                open && "rotate-180",
              )}
            />
          </span>
        </>
      )}
    </SoundMenu>
  );
}
