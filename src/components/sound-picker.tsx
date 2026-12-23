"use client";

import { useState, type ReactNode } from "react";
import { IconChevronDownMedium } from "@/components/icons";
import { SoundMenu } from "@/components/sound-menu";
import { soundGroups } from "@/lib/examples";
import { soundNames, type SoundId } from "@/lib/sounds";
import { useStudio } from "@/lib/store";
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
  used?: { ids: SoundId[]; counts: Partial<Record<SoundId, number>> };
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
  const some = {
    title: "In your app",
    items: [
      // The whole list has them in their groups.
      ...(whole ? [] : soundGroups.flatMap(({ sounds }) => sounds)).filter(
        (id) => used?.ids.includes(id) || id === value,
      ),
      ...picked.filter(isNamed),
    ],
  };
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
      ]}
      nameOf={(choice) =>
        choice === "all"
          ? "All sounds"
          : choice === "more"
            ? "More sounds"
            : (own.get(choice) ?? soundNames[choice as SoundId])
      }
      afterName={(choice) => {
        const count = used?.counts[choice as SoundId];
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
