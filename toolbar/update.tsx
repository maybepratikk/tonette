import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { Swap } from "@/components/swap";
import { packageName } from "@/lib/site";
import { copy } from "./copy-prompt";
import { IconCheckmark2Medium, IconCrossMedium } from "./icons";

const COMMAND = `npm install ${packageName}@latest`;

/**
 * Says that a newer version is out. A page can't install anything, so pressing
 * it copies the command that does.
 */
export function Update({
  version,
  onSkip,
}: {
  version: string | undefined;
  onSkip: () => void;
}) {
  // Still there while it closes.
  const [shown, setShown] = useState(version);
  if (version && version !== shown) setShown(version);

  const [copied, setCopied] = useState<boolean>();
  const [ticked, setTicked] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const press = async () => {
    const done = await copy(COMMAND, row.current!.getRootNode() as ShadowRoot);
    setCopied(done);
    setTicked(done);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTicked(false), 2000);
  };

  return (
    <Collapse open={!!version}>
      <div ref={row} className="pb-3">
        <div className="flex items-center gap-1 pl-3.5">
          <a
            href={`https://tonette.maybepratik.com/changelog#v${shown}`}
            target="_blank"
            rel="noreferrer"
            title="See what’s new"
            className="mr-auto rounded-full text-[13px] text-muted-foreground tabular-nums underline decoration-border underline-offset-3 transition-colors duration-150 ease-out hover:text-foreground"
          >
            {shown} is out
          </a>
          <button
            type="button"
            title={`Copy ${COMMAND}`}
            onClick={press}
            className={buttonClass("quiet")}
          >
            <Swap
              swapped={ticked}
              to={
                <>
                  <IconCheckmark2Medium size={18} />
                  Copied
                </>
              }
            >
              Update
            </Swap>
          </button>
          <button
            type="button"
            aria-label={`Skip ${shown}`}
            title="Skip this version"
            onClick={onSkip}
            className={buttonClass("icon")}
          >
            <IconCrossMedium size={18} />
          </button>
        </div>
        <Collapse open={copied !== undefined}>
          <div
            role="status"
            className="px-3.5 pt-2 text-xs text-muted-foreground"
          >
            {copied !== undefined && (
              <>
                {copied ? "Paste it" : "Run this"} in your project’s terminal,
                then restart your dev server:
                <code className="mt-1 block font-mono text-foreground select-all">
                  {COMMAND}
                </code>
              </>
            )}
          </div>
        </Collapse>
      </div>
    </Collapse>
  );
}
