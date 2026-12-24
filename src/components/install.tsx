"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { OutsideLink } from "@/components/outside-link";
import { Segmented } from "@/components/segmented";
import { packageName } from "@/lib/site";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";

const METHODS = [
  { value: "agent", label: "Agent" },
  { value: "manual", label: "Manual" },
] as const;
type Method = (typeof METHODS)[number]["value"];

const command = `npm install ${packageName}`;
const prompt = `Install ${packageName}, set it up in my app and give each moment its own sound, as its README says: ${command}`;
/** What goes in the app's file, and the lines there that show where. */
const LINES = [
  { code: `import { Sounds } from "${packageName}";`, isNew: true },
  { code: "" },
  { code: "<body>" },
  { code: "  {children}" },
  { code: "  <Sounds />", isNew: true },
  { code: "</body>" },
];
/** The same for its helper, which installs an update when you ask for it. */
const HELPER = [
  { code: `import { withTonette } from "${packageName}/next";`, isNew: true },
  { code: "" },
  { code: "export default withTonette(nextConfig);", isNew: true },
];

type Lines = { code: string; isNew?: boolean }[];
const added = (lines: Lines) =>
  lines.flatMap(({ code, isNew }) => (isNew ? code.trim() : [])).join("\n");

/** A file someone adds lines to, with a button for only those. */
function InFile({
  name,
  or,
  lines,
  onCopied,
}: {
  name: string;
  or: string;
  lines: Lines;
  onCopied: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between border-y p-3 pl-5">
        <p className="text-sm/[1.5] text-muted-foreground">
          <span className="text-foreground">{name}</span>, {or}
        </p>
        <CopyButton
          label="Copy"
          text={() => added(lines)}
          onCopied={onCopied}
        />
      </div>
      <pre className="px-5 py-4 font-mono text-xs/[1.7] whitespace-pre-wrap text-muted-foreground">
        <code>
          {lines.map(({ code, isNew }, i) => (
            <span key={i} className={cn(isNew && "text-foreground")}>
              {code}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </>
  );
}

/**
 * The same for everyone: what's changed on this page stays here. The sounds
 * are made someone's own in their app, with the toolbar that comes along.
 */
export function Install() {
  const [method, setMethod] = useState<Method>("agent");
  const isAgent = method === "agent";
  const copied = (what: string) => track("install_copy", { method, what });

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
        {!isAgent && (
          <>
            <InFile
              name="app/layout.tsx"
              or="or App.tsx"
              lines={LINES}
              onCopied={() => copied("code")}
            />
            <InFile
              name="next.config.ts"
              or="for updates"
              lines={HELPER}
              onCopied={() => copied("helper")}
            />
          </>
        )}
      </div>

      <p className="text-body text-pretty">
        A toolbar comes with it, on localhost. That’s where you make the sounds
        yours: the panel here is just an example. The{" "}
        <OutsideLink href={`https://www.npmjs.com/package/${packageName}`}>
          README
        </OutsideLink>{" "}
        has the rest, and the config for Vite.
      </p>
    </section>
  );
}
