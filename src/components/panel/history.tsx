"use client";

import { useEffect, useState, type RefObject } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowUndoUp } from "@/components/icons";
import { preview, redo, undo, useStudio } from "@/lib/studio/store";
import { cn } from "@/lib/utils";

const DIRECTIONS = {
  Undo: { go: undo, mac: "⌘Z", other: "Ctrl+Z" },
  Redo: { go: redo, mac: "⇧⌘Z", other: "Ctrl+Shift+Z" },
};

/** Back and forth through every change. There once there's a first one. */
export function History() {
  const { past, future } = useStudio();
  if (!past.length && !future.length) return null;
  return (
    <div className="flex transition-opacity duration-150 ease-out starting:opacity-0">
      {(["Undo", "Redo"] as const).map((name) => {
        const { go, mac, other } = DIRECTIONS[name];
        const next = (name === "Undo" ? past : future).at(-1);
        const label = next ? `${name} ${next.label}` : name;
        return (
          <button
            key={name}
            type="button"
            // Not `disabled`, which would drop the focus on the last step.
            aria-disabled={!next}
            aria-label={label}
            title={`${label} (${/Mac|iP/.test(navigator.platform) ? mac : other})`}
            onClick={() => go() && preview()}
            className={buttonClass(
              "icon",
              cn(
                !next &&
                  "cursor-default text-fill hover:bg-transparent hover:text-fill active:scale-100",
              ),
            )}
          >
            <IconArrowUndoUp
              size={18}
              className={name === "Redo" ? "-scale-x-100" : undefined}
            />
          </button>
        );
      })}
    </div>
  );
}

const TYPED =
  "textarea, [contenteditable], input:not([type=range], [type=radio])";

/**
 * The usual keys, anywhere but in a field, which has its own undo. In someone
 * else's app, only `within` the panel: their undo is their own.
 */
export function HistoryKeys({
  within,
}: {
  within?: RefObject<HTMLElement | null>;
}) {
  const [said, setSaid] = useState("");
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.defaultPrevented) return;
      const key = e.key.toLowerCase();
      const back = key === "z" && !e.shiftKey;
      const forth = (key === "z" && e.shiftKey) || (key === "y" && e.ctrlKey);
      if (!back && !forth) return;
      const [target] = e.composedPath();
      if (target instanceof Element && target.closest(TYPED)) return;
      e.preventDefault();
      const label = back ? undo() : redo();
      if (!label) return;
      preview();
      setSaid(`${back ? "Undid" : "Redid"} ${label}`);
    };
    const place: HTMLElement | Window = within?.current ?? window;
    place.addEventListener("keydown", onKeyDown as EventListener);
    return () =>
      place.removeEventListener("keydown", onKeyDown as EventListener);
  }, [within]);
  return (
    <p role="status" className="sr-only">
      {said}
    </p>
  );
}
