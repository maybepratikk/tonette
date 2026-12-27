"use client";

import { CopyButton } from "@/components/copy-button";
import { packageName } from "@/lib/site/site";
import { cn } from "@/lib/utils";

export const command = `npm install ${packageName}`;
export const prompt = `Install ${packageName}, set it up in my app and give each moment its own sound, as its README says: ${command}`;
/** What goes in the app's file, and the lines there that show where. */
const LINES = [
  { code: `import { Sounds } from "${packageName}";`, isNew: true },
  { code: "" },
  { code: "<body>" },
  { code: "  {children}" },
  { code: "  <Sounds />", isNew: true },
  { code: "</body>" },
];
/** The same for its helper, which saves changes and installs updates. */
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

/** What to add by hand after the command, on the home page and in the docs. */
export function SetupFiles({
  onCopied,
}: {
  onCopied: (what: "code" | "helper") => void;
}) {
  return (
    <>
      <InFile
        name="app/layout.tsx"
        or="or App.tsx"
        lines={LINES}
        onCopied={() => onCopied("code")}
      />
      <InFile
        name="next.config.ts"
        or="for Save and updates"
        lines={HELPER}
        onCopied={() => onCopied("helper")}
      />
    </>
  );
}
