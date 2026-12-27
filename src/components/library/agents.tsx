"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import {
  IconArrowUpRight,
  IconChainLink1,
  IconCheckmark2Medium,
  IconClaudeai,
  IconCodeBrackets,
  IconConsole,
  IconCursor,
  IconOpenai,
  IconSquareBehindSquare1,
} from "@/components/icons";
import { rowClass } from "@/components/library/menu";
import { Swap } from "@/components/swap";
import { track } from "@/lib/site/track";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";

const never = () => () => {};
const wordsClass = "text-[13px] text-muted-foreground";

/** Copies what someone pastes in an app that nothing can be opened in. */
export function CopyRow({
  icon,
  name,
  what,
  text,
  onDone,
}: {
  icon?: ReactNode;
  name: string;
  /** What's copied. */
  what: string;
  text: string;
  onDone: () => void;
}) {
  const { copy, told, failed } = useCopy(text, onDone);
  return (
    <button
      type="button"
      data-sound="copy"
      onClick={copy}
      className={cn(rowClass, "w-full")}
    >
      {icon}
      {name}
      <span className={cn(wordsClass, "ml-auto")}>
        <Swap
          align="end"
          swapped={told}
          to={
            <>
              {failed ? "Couldn’t copy" : "Copied"}
              {!failed && <IconCheckmark2Medium size={18} />}
            </>
          }
        >
          Copy {what}
          <IconSquareBehindSquare1 size={18} />
        </Swap>
      </span>
      <span aria-live="polite" className="sr-only">
        {told && (failed ? "Couldn’t copy" : "Copied")}
      </span>
    </button>
  );
}

/** Every app that can add the sounds by itself, in one press each. */
export function Agents({ siteUrl }: { siteUrl: string }) {
  // Where it's open, so that a copy on someone's computer connects to itself.
  const origin = useSyncExternalStore(
    never,
    () => location.origin,
    () => new URL(siteUrl).origin,
  );
  const url = `${origin}/mcp`;
  const claude = new URLSearchParams({
    modal: "add-custom-connector",
    connectorName: "Tonette",
    connectorUrl: url,
  });
  const cursor = new URLSearchParams({
    name: "tonette",
    config: btoa(JSON.stringify({ url })),
  });
  const code = encodeURIComponent(
    JSON.stringify({ name: "tonette", type: "http", url }),
  );

  const done = (app: string) => track("library_connect", { app });
  const open = (app: string, name: string, icon: ReactNode, href: string) => (
    <a
      href={href}
      aria-label={`Add to ${name}`}
      // The others open an app, and leave the page where it is.
      {...(href.startsWith("https:") && { target: "_blank", rel: "noopener" })}
      onClick={() => done(app)}
      className={rowClass}
    >
      {icon}
      {name}
      <span className={cn(wordsClass, "ml-auto flex items-center gap-1.5")}>
        Add
        <IconArrowUpRight size={18} />
      </span>
    </a>
  );
  const copy = (
    app: string,
    name: string,
    icon: ReactNode,
    what: string,
    text: string,
  ) => (
    <CopyRow
      icon={icon}
      name={name}
      what={what}
      text={text}
      onDone={() => done(app)}
    />
  );

  return (
    <ul className="flex flex-col gap-1">
      {[
        open(
          "claude",
          "Claude",
          <IconClaudeai size={18} />,
          `https://claude.ai/customize/connectors?${claude}`,
        ),
        copy(
          "claude-code",
          "Claude Code",
          <IconConsole size={18} />,
          "command",
          `claude mcp add --transport http --scope user tonette ${url}`,
        ),
        open(
          "cursor",
          "Cursor",
          <IconCursor size={18} />,
          `cursor://anysphere.cursor-deeplink/mcp/install?${cursor}`,
        ),
        open(
          "vscode",
          "VS Code",
          <IconCodeBrackets size={18} />,
          `vscode:mcp/install?${code}`,
        ),
        copy(
          "codex",
          "Codex",
          <IconOpenai size={18} />,
          "command",
          `codex mcp add tonette --url ${url}`,
        ),
        copy("other", "Any other", <IconChainLink1 size={18} />, "link", url),
      ].map((row, i) => (
        <li key={i}>{row}</li>
      ))}
    </ul>
  );
}
