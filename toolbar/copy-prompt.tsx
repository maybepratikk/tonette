import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { Swap } from "@/components/swap";
import { cn } from "@/lib/utils";
import { IconCheckmark2Medium, IconSquareBehindSquare1 } from "./icons";

/** Puts text on the clipboard, and says whether it could. */
export async function copy(text: string, root: ShadowRoot) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Only secure addresses have it, and a phone on the network isn't on one.
    const { activeElement } = root;
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position: fixed; top: 0; opacity: 0";
    root.append(field);
    field.focus({ preventScroll: true });
    field.select();
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {}
    field.remove();
    (activeElement as HTMLElement | null)?.focus({ preventScroll: true });
    return done;
  }
}

/** Copies the prompt and says so. If it can't, the text is there to select. */
export function CopyPrompt({
  text,
  empty,
  children,
}: {
  text: () => string;
  /** Whether there's nothing to copy. */
  empty: boolean;
  /** The buttons beside it. */
  children: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Ready to be copied by hand.
  useEffect(() => {
    if (blocked === null) return;
    // It can't have the focus until it has begun to open.
    const soon = setTimeout(() => {
      field.current!.focus({ preventScroll: true });
      field.current!.select();
    }, 50);
    return () => clearTimeout(soon);
  }, [blocked]);

  const press = async () => {
    if (empty) return;
    const prompt = text();
    const done = await copy(prompt, field.current!.getRootNode() as ShadowRoot);
    setBlocked(done ? null : prompt);
    if (!done) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <div className="flex gap-1.5">
        <button
          type="button"
          // Not `disabled`, which would drop the focus.
          aria-disabled={empty}
          title={
            empty
              ? "Change a sound first"
              : "A short list for your coding agent to put in your code"
          }
          onClick={press}
          className={buttonClass(
            empty ? "quiet" : "primary",
            cn(
              "h-9 flex-1",
              empty &&
                "cursor-default text-label hover:bg-control active:scale-100",
            ),
          )}
        >
          <Swap
            swapped={copied}
            to={
              <>
                <IconCheckmark2Medium size={18} />
                Copied
              </>
            }
          >
            <IconSquareBehindSquare1 size={18} />
            Copy prompt
          </Swap>
          <span aria-live="polite" className="sr-only">
            {copied && "Copied"}
          </span>
        </button>
        {children}
      </div>
      <Collapse open={blocked !== null}>
        <p
          role="status"
          className="px-1 pt-3 pb-2 text-xs text-muted-foreground"
        >
          {blocked !== null &&
            "The browser didn’t let it copy. Copy this instead:"}
        </p>
        <textarea
          ref={field}
          readOnly
          value={blocked ?? ""}
          aria-label="The prompt"
          className="block h-32 w-full resize-none quiet-scrollbar rounded-[14px] bg-control p-3 font-mono text-xs text-foreground inner-ring"
        />
      </Collapse>
    </div>
  );
}
