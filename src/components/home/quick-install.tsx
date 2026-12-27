"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import {
  IconCheckmark2Medium,
  IconSquareBehindSquare1,
} from "@/components/icons";
import { textLinkClass } from "@/components/page/outside-link";
import { command, prompt } from "@/components/page/setup-files";
import { Swap } from "@/components/swap";
import { track } from "@/lib/site/track";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";

const SIZE = "h-10 text-sm";

/** What to do with what was copied last, as that's only half of it. */
const NEXT = {
  nothing:
    "Paste the prompt to your coding agent, or run the command yourself.",
  prompt: "Now paste it to your coding agent, in your app’s folder.",
  command: (
    <>
      Now run it in your app’s folder, then{" "}
      <Link href="/docs#by-hand" className={textLinkClass}>
        add two lines
      </Link>
      .
    </>
  ),
};
type Copied = keyof typeof NEXT;

/**
 * Both ways to install it, right at the top. The same prompt and command as in
 * Install, which has the rest.
 */
export function QuickInstall() {
  const [last, setLast] = useState<Copied>("nothing");
  // Copying one starts the other again, as its "Copied" is no longer true.
  const [times, setTimes] = useState({ prompt: 0, command: 0 });
  const copied = (what: "prompt" | "command") => {
    setLast(what);
    setTimes((times) => ({ ...times, [what]: times[what] + 1 }));
    const method = what === "prompt" ? "agent" : "manual";
    track("install_copy", { method, what, place: "header" });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 min-[440px]:grid-cols-2">
        <CopyButton
          key={`prompt ${times.command}`}
          variant="primary"
          label="Copy install prompt"
          text={() => prompt}
          onCopied={() => copied("prompt")}
          className={SIZE}
        />
        <Command
          key={`command ${times.prompt}`}
          onCopied={() => copied("command")}
        />
      </div>
      {/* All of them take up room, so nothing below moves. */}
      <p
        role="status"
        className="grid text-xs/[1.5] text-pretty text-muted-foreground"
      >
        {(Object.keys(NEXT) as Copied[]).map((what) => (
          <span
            key={what}
            aria-hidden={what !== last}
            className={cn(
              "col-start-1 row-start-1",
              // The one before goes at once, or both are read together.
              what === last
                ? "transition-opacity duration-200 ease-out"
                : "invisible opacity-0",
            )}
          >
            {NEXT[what]}
          </span>
        ))}
      </p>
    </div>
  );
}

/** The command itself is the button. */
function Command({ onCopied }: { onCopied: () => void }) {
  const { told, failed, copy } = useCopy(() => command, onCopied);
  return (
    <button
      type="button"
      data-sound="copy"
      aria-label={`Copy ${command}`}
      onClick={copy}
      className={buttonClass("quiet", cn(SIZE, "justify-between pr-3 pl-4"))}
    >
      <span className="font-mono text-[13px]">
        {told && failed ? "Couldn’t copy" : command}
      </span>
      <span className="text-muted-foreground">
        <Swap
          swapped={told && !failed}
          to={<IconCheckmark2Medium size={18} className="text-foreground" />}
        >
          <IconSquareBehindSquare1 size={18} />
        </Swap>
      </span>
      <span aria-live="polite" className="sr-only">
        {told && (failed ? "Couldn’t copy" : "Copied")}
      </span>
    </button>
  );
}
