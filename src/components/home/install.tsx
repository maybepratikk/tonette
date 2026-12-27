"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { textLinkClass } from "@/components/page/outside-link";
import { Segmented } from "@/components/segmented";
import { command, prompt, SetupFiles } from "@/components/page/setup-files";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";

const METHODS = [
  { value: "agent", label: "Agent" },
  { value: "manual", label: "Manual" },
] as const;
type Method = (typeof METHODS)[number]["value"];

/**
 * The same for everyone: what's changed on this page stays here. The sounds
 * are made someone's own in their app, with the toolbar that comes along.
 */
export function Install() {
  const [method, setMethod] = useState<Method>("agent");
  const isAgent = method === "agent";
  const copied = (what: string) =>
    track("install_copy", { method, what, place: "install" });

  return (
    <section
      id="install"
      aria-labelledby="install-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="install-title" className="text-title">
          Install
        </h2>
        <p className="text-body text-pretty">
          {isAgent
            ? "Paste this to your coding agent, and your React app has sounds."
            : "Run this in your React app’s folder, then add two lines to the file that wraps every page, and two to your config."}
        </p>
      </div>

      <div
        // Selected and copied by hand.
        onCopy={() => copied("selection")}
        className="overflow-hidden rounded-3xl bg-card"
      >
        <div className="flex items-center justify-between border-b p-3">
          <Segmented
            label="Who sets it up"
            options={METHODS}
            value={method}
            onChange={(method) => {
              setMethod(method);
              track("install_tab", { method });
            }}
            bare
            className="w-40"
          />
          <CopyButton
            // Its "Copied" is about what it copied, so not the other one's.
            key={method}
            variant="primary"
            label="Copy"
            text={() => (isAgent ? prompt : command)}
            onCopied={() => copied(isAgent ? "prompt" : "command")}
          />
        </div>
        <p
          className={cn(
            "px-5 py-4 text-pretty wrap-anywhere text-foreground",
            isAgent ? "text-sm/[1.5]" : "font-mono text-xs/[1.7]",
          )}
        >
          {isAgent ? prompt : command}
        </p>
        {!isAgent && <SetupFiles onCopied={copied} />}
      </div>

      <p className="text-body text-pretty">
        A toolbar comes with it, on localhost. That’s where you make the sounds
        yours: the panel here is just an example. The{" "}
        <Link href="/docs" className={textLinkClass}>
          docs
        </Link>{" "}
        have the rest, like the config for Vite, with an{" "}
        <Link href="/faq" className={textLinkClass}>
          FAQ
        </Link>{" "}
        and a{" "}
        <Link href="/compare" className={textLinkClass}>
          comparison
        </Link>{" "}
        if you’re still deciding.
      </p>
    </section>
  );
}
