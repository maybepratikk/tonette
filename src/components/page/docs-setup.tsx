"use client";

import { CopyButton } from "@/components/copy-button";
import { command, prompt, SetupFiles } from "@/components/page/setup-files";
import { track } from "@/lib/site/track";

const copied = (method: "agent" | "manual", what: string) =>
  track("install_copy", { method, what, place: "docs" });

/** What to paste to a coding agent, as in Install on the home page. */
export function ForAgent() {
  return (
    <div
      // Selected and copied by hand.
      onCopy={() => copied("agent", "selection")}
      className="overflow-hidden rounded-3xl bg-card"
    >
      <div className="flex items-center justify-between border-b p-3 pl-5">
        <p className="text-sm/[1.5] text-muted-foreground">For your agent</p>
        <CopyButton
          variant="primary"
          label="Copy"
          text={() => prompt}
          onCopied={() => copied("agent", "prompt")}
        />
      </div>
      <p className="px-5 py-4 text-sm/[1.5] text-pretty wrap-anywhere">
        {prompt}
      </p>
    </div>
  );
}

/** The same without an agent: a command, and two lines in two files. */
export function ByHand() {
  return (
    <div
      onCopy={() => copied("manual", "selection")}
      className="overflow-hidden rounded-3xl bg-card"
    >
      <div className="flex items-center justify-between gap-3 p-3 pl-5">
        <code className="font-mono text-xs/[1.7]">{command}</code>
        <CopyButton
          label="Copy"
          text={() => command}
          onCopied={() => copied("manual", "command")}
        />
      </div>
      <SetupFiles onCopied={(what) => copied("manual", what)} />
    </div>
  );
}
