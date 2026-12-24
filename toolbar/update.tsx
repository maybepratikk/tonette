import { useEffect, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { packageName, packageVersion } from "@/lib/site";
import { cn } from "@/lib/utils";
import { copy } from "./copy";
import { hasHelper, update } from "./helper";

/** With its number, as pnpm leaves out a version that's less than a day old. */
const commandFor = (version: string) => `npm install ${packageName}@${version}`;

const changelog = (version: string) =>
  `https://tonette.maybepratik.com/changelog#v${version}`;

const quiet =
  "rounded-full text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground";

type State =
  | "out"
  | "updating"
  | "failed"
  | "copied"
  // The browser wouldn't copy it, so it's there to select.
  | "command";

/**
 * One line that says a newer version is out, and what becomes of it. With the
 * helper in the app's dev server, pressing it does it all. A page can't
 * install anything by itself, so otherwise it copies the command.
 */
export function Update({
  version,
  updated,
}: {
  version: string | undefined;
  /** Whether this page was just updated to the version it has. */
  updated: boolean;
}) {
  const [state, setState] = useState<State>("out");
  // Still there while it closes. One that comes out during an update waits.
  const [shown, setShown] = useState(version);
  if (version && version !== shown && state !== "updating") {
    setShown(version);
    setState("out");
  }
  const row = useRef<HTMLDivElement>(null);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => void (gone.current = true);
  }, []);

  const command = commandFor(shown ?? packageVersion);
  const copyCommand = async () => {
    const root = row.current!.getRootNode() as ShadowRoot;
    setState((await copy(command, root)) ? "copied" : "command");
  };
  const press = async () => {
    if (!hasHelper()) return copyCommand();
    setState("updating");
    if (!(await update(shown!)) && !gone.current) setState("failed");
  };

  const says: Record<State, ReactNode> = {
    out: (
      <a
        href={changelog(shown ?? packageVersion)}
        target="_blank"
        rel="noreferrer"
        title="See what’s new"
        className={quiet}
      >
        {shown} is out
      </a>
    ),
    updating: (
      <span className="motion-safe:animate-pulse">Updating to {shown}…</span>
    ),
    failed: <span title="Your terminal says why">That didn’t install</span>,
    copied: "Paste in your terminal, then restart",
    command: (
      <code className="font-mono text-xs text-foreground select-all">
        {command}
      </code>
    ),
  };
  const does: Partial<Record<State, ReactNode>> = {
    out: (
      <Press
        onClick={press}
        title={hasHelper() ? "Install it and reload" : `Copy ${command}`}
      >
        Update
      </Press>
    ),
    failed: (
      <Press onClick={copyCommand} title={`Copy ${command}`}>
        Copy command
      </Press>
    ),
    copied: (
      <Press onClick={copyCommand} title={`Copy ${command}`}>
        Copied
      </Press>
    ),
  };

  return (
    <Collapse open={!!version || updated}>
      <div
        ref={row}
        className="flex h-9.5 items-center justify-between pb-1.5 pl-3.5 text-[13px] text-muted-foreground tabular-nums pointer-coarse:h-11.5"
      >
        <span role="status" className="truncate">
          {version || !updated ? says[state] : `Updated to ${packageVersion}`}
        </span>
        {version || !updated ? (
          does[state]
        ) : (
          <a
            href={changelog(packageVersion)}
            target="_blank"
            rel="noreferrer"
            className={cn(quiet, "px-3.5")}
          >
            What’s new
          </a>
        )}
      </div>
    </Collapse>
  );
}

/** What to do about a line above the buttons. */
export function Press(props: {
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      {...props}
      className={buttonClass(
        "icon",
        "w-auto px-3.5 text-foreground pointer-coarse:w-auto",
      )}
    />
  );
}
