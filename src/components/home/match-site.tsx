"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { buttonClass } from "@/components/button";
import { FIELD } from "@/components/home/examples/shared";
import { IconArrowUndoUp, IconCheckmark2Medium } from "@/components/icons";
import type { Design } from "@/lib/matching/design";
import { readDesign } from "@/lib/matching/read-design";
import {
  applyMatch,
  preview,
  undo,
  undoesMatch,
  useStudio,
} from "@/lib/studio/store";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";

/** Pages only this computer can open. */
const LOCAL =
  /^(https?:\/\/)?(localhost|127\.[\d.]+|0\.0\.0\.0|192\.168\.[\d.]+|10\.[\d.]+|\[::1\]|[\w-]+\.(local|localhost|test))(:\d+)?(\/\S*)?$/i;

/** One line without spaces or CSS in it is an address. */
const isAddress = (text: string) =>
  LOCAL.test(text) || /^[^\s{};]+\.[^\s{};]+$/.test(text);

/** Asked for too many sites, which says nothing about this one. */
class Tired extends Error {}

async function find(text: string): Promise<Partial<Design>> {
  if (!isAddress(text)) return readDesign(text);
  const response = await fetch(`/design?url=${encodeURIComponent(text)}`);
  if (response.status === 429)
    throw new Tired("That’s a lot of sites at once. Try again in a minute.");
  if (!response.ok) throw new Error();
  return response.json();
}

/** The address as people say it: linear.app */
const siteName = (address: string) =>
  address.replace(/^https?:\/\/(www\.)?/i, "").split(/[/?#]/)[0];

const HINT = "Its CSS or design tokens work too.";

/** What the sounds were made from, and what wasn't there to go by. */
function describe({ buttons, duration, space, light }: Partial<Design>) {
  const found = [
    buttons === "round" && "round buttons",
    buttons === 0 && "square buttons",
    typeof buttons === "number" && buttons > 0 && `${buttons}px corners`,
    duration && `${duration} ms`,
    space && `${space}px spacing`,
    light !== undefined && (light < 0.5 ? "dark" : "light"),
  ]
    .filter(Boolean)
    .join(", ");
  const missing = [
    buttons === undefined && "buttons",
    !duration && "movement",
    !space && "spacing",
  ]
    .filter(Boolean)
    .join(" or ");
  return `${found[0].toUpperCase()}${found.slice(1)}.${missing && ` No ${missing} found.`}`;
}

/** Makes the whole set from the look of someone's own site. */
export function MatchSite() {
  const studio = useStudio();
  const { match } = studio;
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  // Asked for the field back, with the match still there.
  const [changing, setChanging] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  // What was pressed is gone after the swap, so the focus goes on from here.
  const focusNext = useRef(false);

  const done = !!match && !changing;
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    if (done) change.current?.focus({ preventScroll: true });
    else {
      field.current?.focus();
      field.current?.select();
    }
    // Undoing one match can go back to another.
  }, [done, match]);

  /** Leaves it as it's matched now. */
  const keep = () => {
    focusNext.current = true;
    setProblem("");
    setChanging(false);
  };

  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const source = text.trim();
    if (reading) return;
    if (!source) return field.current?.focus();
    if (LOCAL.test(source))
      return setProblem(
        "Only your computer can open that page. Paste its CSS instead.",
      );
    setReading(true);
    setProblem("");
    // Never which site it was.
    const tell = (result: string) =>
      track("match_site", { result, from: isAddress(source) ? "link" : "css" });
    try {
      const found = await find(source);
      // A page with neither says too little to go by.
      if (found.buttons === undefined && !found.duration) {
        tell("nothing_found");
        setProblem(
          isAddress(source)
            ? "No buttons or movement on that page. Paste its CSS instead."
            : "No corners or movement in there. Try your main stylesheet.",
        );
      } else {
        tell("matched");
        focusNext.current = true;
        setChanging(false);
        applyMatch({
          site: isAddress(source) ? siteName(source) : undefined,
          found,
        });
      }
    } catch (error) {
      tell(error instanceof Tired ? "too_many" : "unreadable");
      setProblem(
        error instanceof Tired
          ? error.message
          : "Couldn’t read that page. Paste its CSS instead.",
      );
    }
    setReading(false);
  };

  return (
    <section
      id="match"
      aria-labelledby="match-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="match-title" className="text-title">
          Match a site
        </h2>
        <p className="text-body text-pretty">
          Paste a link, and every sound on this page is made again to suit how
          that site looks and moves. Square buttons click, round ones hum.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-3xl bg-card p-3">
        {done ? (
          <div className="flex h-10 items-center gap-2.5 rounded-full bg-control pr-1 pl-2.5 inner-ring transition-opacity duration-200 ease-out starting:opacity-0">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-[scale] duration-250 ease-out starting:scale-75">
              <IconCheckmark2Medium size={16} />
            </span>
            <p className="min-w-0 flex-1 truncate text-sm" title={match.site}>
              {/* On the smallest phones the name needs the room. */}
              <span className="max-[359px]:sr-only">Matched to </span>
              {match.site ?? "your CSS"}
            </p>
            <div className="flex shrink-0">
              {undoesMatch(studio) && (
                <button
                  type="button"
                  aria-label="Undo the match"
                  title="Undo the match"
                  onClick={() => {
                    focusNext.current = !!undo();
                    if (focusNext.current) preview();
                  }}
                  className={buttonClass("icon", TOUCH)}
                >
                  <IconArrowUndoUp size={18} />
                </button>
              )}
              <button
                ref={change}
                type="button"
                aria-label="Change the site"
                onClick={() => {
                  focusNext.current = true;
                  setText((last) => last || (match.site ?? ""));
                  setChanging(true);
                }}
                className={buttonClass(
                  "icon",
                  cn(TOUCH, "w-auto px-3 pointer-coarse:w-auto"),
                )}
              >
                Change
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex items-start gap-2">
            <textarea
              ref={field}
              aria-label="Your site’s link, or its CSS"
              aria-describedby="match-status"
              aria-invalid={!!problem}
              placeholder="Paste your site’s link"
              rows={1}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              inputMode="url"
              enterKeyHint="go"
              readOnly={reading}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setProblem("");
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Escape" && changing && !reading) return keep();
                const send = isAddress(text.trim()) || e.metaKey || e.ctrlKey;
                if (e.key !== "Enter" || !send) return;
                e.preventDefault();
                e.currentTarget.form!.requestSubmit();
              }}
              className={cn(
                FIELD,
                "field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none quiet-scrollbar rounded-[20px] py-[9.5px] pointer-coarse:py-2 pointer-coarse:placeholder:leading-6",
                // A long link stays on its line.
                !text.trim().includes("\n") &&
                  "h-10 [scrollbar-width:none] whitespace-nowrap",
              )}
            />
            <button
              type="submit"
              aria-disabled={reading}
              className={buttonClass("primary", "h-10 min-w-24 px-4")}
            >
              {reading ? "Reading…" : "Match"}
            </button>
          </form>
        )}
        <p
          id="match-status"
          role="status"
          className="px-4 pb-1 text-xs/[1.5] text-pretty text-muted-foreground"
        >
          {done ? (
            <>
              <span className="sr-only">
                Matched to {match.site ?? "your CSS"}.{" "}
              </span>
              {describe(match.found)}
            </>
          ) : (
            problem || HINT
          )}
          {changing && match && !reading && (
            <>
              {" "}
              <button
                type="button"
                onClick={keep}
                className="relative rounded-sm text-foreground underline decoration-muted-foreground underline-offset-3 transition-colors duration-150 ease-out before:absolute before:-inset-x-1 before:-inset-y-2.5 hover:decoration-foreground"
              >
                Keep {match.site ?? "your CSS"}
              </button>
            </>
          )}
        </p>
      </div>
    </section>
  );
}

/** In the pill the buttons stay small, but a finger gets its full height. */
const TOUCH =
  "relative before:absolute before:-inset-y-1 before:inset-x-0 pointer-coarse:h-8";
