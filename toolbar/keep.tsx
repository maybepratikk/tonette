import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { Swap } from "@/components/swap";
import { cn } from "@/lib/utils";
import { copy } from "./copy";
import { IconCheckmark2Medium, IconSquareBehindSquare1 } from "./icons";
import type { Saved } from "./save";
import { Press } from "./update";

const SAVED = 2000;
/** The most an app takes to have what was saved. */
const LOADED = 6000;

/** What there is to say after a save, if it isn't all in the code. */
function about({
  changes,
  wrote,
  left,
  why,
  file,
}: Saved): [short: string, long: string] | undefined {
  if (changes && !left) return undefined;
  if (why === "broken")
    return [
      `${file?.split(/[/\\]/).at(-1)} has an error`,
      `Fix ${file} first, then save again${wrote ? ". Saved the rest" : ". Nothing was saved"}`,
    ];
  if (changes)
    return [
      `${left} left for your agent`,
      `${wrote ? "Saved the rest. " : ""}It isn’t certain where this goes in your code, so nothing was changed there`,
    ];
  if (why === "different")
    return ["Your code has changed", "It isn’t what this page started with"];
  if (why === "locked")
    return ["That file is locked", "It can’t be written to, so it’s as it was"];
  if (why === "silent")
    return ["The dev server is off", "Or it doesn’t answer. Nothing was saved"];
  return [
    "This needs your agent",
    "Your code works its sounds out in a way that Save doesn’t change",
  ];
}

/**
 * Puts what's changed in the code: by itself, with the helper in the app's dev
 * server, or as a prompt for a coding agent. If even that can't be copied, the
 * text is there to select.
 */
export function Keep({
  save,
  text,
  empty,
  at,
  justSaved,
  children,
}: {
  /** With the helper. */
  save?: () => Promise<Saved>;
  text: () => string;
  /** Whether the code has it all. */
  empty: boolean;
  /** Another one once something else is changed. */
  at: string;
  /** Whether the page loaded again because of it. */
  justSaved: boolean;
  /** The buttons beside it. */
  children: React.ReactNode;
}) {
  const [did, setDid] = useState<"copied" | "saved" | undefined>(
    justSaved ? "saved" : undefined,
  );
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<{ saved: Saved; at: string }>();
  const [blocked, setBlocked] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  // Until the app has what was saved, there'd still seem to be something to do.
  const isLoading = did === "saved" && !empty && !answer?.saved.left;
  useEffect(() => {
    if (!did) return;
    const timer = setTimeout(
      () => setDid(undefined),
      isLoading ? LOADED : SAVED,
    );
    return () => clearTimeout(timer);
  }, [did, isLoading]);
  // Something else was changed, and that isn't saved.
  const [last, setLast] = useState({ at, empty });
  if (last.at !== at || last.empty !== empty) {
    setLast({ at, empty });
    if (did === "saved" && !empty) setDid(undefined);
  }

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

  const pressCopy = async () => {
    if (empty) return;
    const prompt = text();
    const done = await copy(prompt, field.current!.getRootNode() as ShadowRoot);
    setBlocked(done ? null : prompt);
    if (done) setDid("copied");
  };
  const pressSave = async () => {
    if (empty || busy) return;
    setBusy(true);
    setAnswer(undefined);
    const saved = await save!();
    setBusy(false);
    setAnswer({ saved, at });
    if (saved.changes && (saved.wrote || !saved.left)) setDid("saved");
  };

  // It's about what was there when it was pressed.
  const said = answer?.at === at ? about(answer.saved) : undefined;
  const [shown, setShown] = useState(said);
  if (said && said[0] !== shown?.[0]) setShown(said);
  const isStale = answer?.saved.why === "different";
  const quiet = empty && "cursor-default text-label hover:bg-control";
  // In one go with its word, and not once the app has loaded it.
  const isQuiet = empty || did === "saved";

  return (
    <div>
      <Collapse open={!!said}>
        <div className="flex h-9.5 items-center justify-between pb-1.5 pl-3.5 text-[13px] text-muted-foreground pointer-coarse:h-11.5">
          <span role="status" className="truncate" title={shown?.[1]}>
            {shown?.[0]}
          </span>
          {isStale ? (
            <Press onClick={() => location.reload()} title="Load it again">
              Reload
            </Press>
          ) : (
            <Press onClick={pressCopy} title="For your coding agent">
              {did === "copied" ? "Copied" : "Copy prompt"}
            </Press>
          )}
        </div>
      </Collapse>
      <div className="flex gap-1.5">
        <button
          type="button"
          // Not `disabled`, which would drop the focus.
          aria-disabled={empty}
          aria-busy={busy}
          title={
            empty
              ? "Change a sound first"
              : save
                ? "Put it in your code"
                : "A short list for your coding agent to put in your code"
          }
          onClick={save ? pressSave : pressCopy}
          className={buttonClass(
            isQuiet ? "quiet" : "primary",
            cn(
              "h-9 flex-1",
              isQuiet && "cursor-default text-label hover:bg-control",
              empty && "active:scale-100",
            ),
          )}
        >
          {save ? (
            <Swap
              swapped={did === "saved"}
              // In its own colour, as one that turns from dark to light with
              // the button would be lost on it halfway.
              to={
                <span className="flex items-center gap-1.5 text-foreground">
                  <IconCheckmark2Medium size={18} />
                  Saved
                </span>
              }
            >
              Save
            </Swap>
          ) : (
            <Swap
              swapped={did === "copied"}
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
          )}
          <span aria-live="polite" className="sr-only">
            {did === "saved" ? "Saved" : did === "copied" ? "Copied" : ""}
          </span>
        </button>
        {save && (
          <button
            type="button"
            aria-disabled={empty}
            aria-label="Copy prompt"
            title={
              empty
                ? "Change a sound first"
                : "Copy a prompt for your coding agent instead"
            }
            onClick={pressCopy}
            className={buttonClass(
              "quiet",
              cn("size-9 px-0", quiet, empty && "active:scale-100"),
            )}
          >
            <Swap
              swapped={did === "copied"}
              to={<IconCheckmark2Medium size={18} />}
            >
              <IconSquareBehindSquare1 size={18} />
            </Swap>
          </button>
        )}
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
