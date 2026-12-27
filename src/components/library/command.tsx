"use client";

import { buttonClass } from "@/components/button";
import {
  IconCheckmark2Medium,
  IconSquareBehindSquare1,
} from "@/components/icons";
import { Swap } from "@/components/swap";
import { addCommand } from "@/lib/library/add-command";
import { sets, type SetId } from "@/lib/library/library";
import { track } from "@/lib/site/track";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";

/**
 * Copies what puts a preset in a web app. Then it says so for two seconds, and
 * where it goes, as not everyone who likes a sound has seen a command before.
 */
export function CommandButton({
  id,
  of,
  as = "whole",
  className,
}: {
  id?: string;
  of: SetId;
  /** All of it, only where there's room for it, or a row along a card's edge. */
  as?: "whole" | "fits" | "row";
  className?: string;
}) {
  const command = addCommand(of);
  const { copy, told, failed } = useCopy(command, () =>
    track("library_command", { set: of }),
  );
  const { name } = sets.find(({ id }) => id === of)!;
  const isRow = as === "row";
  const icon = <IconSquareBehindSquare1 size={isRow ? 16 : 18} />;
  const code = (
    <code
      className={cn(
        "font-mono text-xs",
        as === "fits" && "max-xl:hidden",
        isRow && "truncate",
      )}
    >
      {command}
    </code>
  );
  const done = failed
    ? "Couldn’t copy"
    : as === "fits"
      ? "Copied"
      : "Copied. Paste it in your terminal";
  return (
    <button
      id={id}
      type="button"
      data-sound="copy"
      aria-label={`Copy the command that adds ${name}`}
      title={isRow ? `Copy the command that adds ${name}` : undefined}
      onClick={copy}
      className={
        isRow
          ? cn(
              "flex h-8 w-full min-w-0 items-center rounded-full bg-background px-3 text-xs text-muted-foreground transition-[color,scale] duration-150 ease-out *:first:w-full hover:text-foreground active:scale-[0.98] pointer-coarse:h-10 pointer-coarse:px-3.5",
              className,
            )
          : buttonClass("primary", className)
      }
    >
      <Swap
        swapped={told}
        align={isRow ? "both" : "center"}
        to={
          isRow ? (
            <>
              {done}
              <IconCheckmark2Medium size={16} />
            </>
          ) : (
            <>
              <IconCheckmark2Medium size={18} />
              {done}
            </>
          )
        }
      >
        {isRow ? (
          <>
            {code}
            {icon}
          </>
        ) : (
          <>
            {icon}
            {code}
            {as === "fits" && <span className="xl:hidden">Copy command</span>}
          </>
        )}
      </Swap>
      <span aria-live="polite" className="sr-only">
        {told && (failed ? "Couldn’t copy" : "Copied")}
      </span>
    </button>
  );
}
