"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { IconChevronDownMedium } from "@/components/icons";
import { down } from "@/lib/sound/sounds";
import { trigger } from "@/lib/studio/store";
import { cn } from "@/lib/utils";
import { ANY } from "../../../../runtime/listen";

const ACTIONS = ["Rename", "Duplicate", "Archive"];

export function Menus() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** From inside the menu, which is about to go. */
  const goBack = () => {
    if (root.current?.contains(document.activeElement)) button.current?.focus();
  };
  const toggle = (next: boolean) => {
    if (!next) goBack();
    setOpen(next);
    trigger("open", next ? undefined : down("open"));
  };

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      trigger("open", down("open"));
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (root.current?.contains(target)) return;
      // Something else was pressed, which has a sound of its own.
      if (target.closest(ANY)) setOpen(false);
      else close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      goBack();
      close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    // As tall as the open menu, so nothing moves when it opens.
    <div ref={root} className="flex h-36 w-40 flex-col items-center gap-2">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        onClick={() => toggle(!open)}
        className={buttonClass("quiet")}
      >
        Options
        <IconChevronDownMedium
          size={18}
          className={cn(
            "-mr-1 transition-transform duration-150 ease-out",
            open && "rotate-180",
          )}
        />
      </button>
      <ul
        className={cn(
          "w-full origin-top rounded-[20px] bg-control p-1 inner-ring transition-[opacity,scale,display] transition-discrete ease-out motion-reduce:transition-[opacity,display]",
          open
            ? "duration-180 starting:scale-95 starting:opacity-0"
            : "hidden scale-95 opacity-0 duration-120",
        )}
      >
        {ACTIONS.map((action) => (
          <li key={action}>
            <button
              type="button"
              onClick={() => toggle(false)}
              className="flex h-8 w-full items-center rounded-full px-3 text-[13px] text-foreground transition-[background-color,scale] duration-150 ease-out hover:bg-control-hover active:scale-[0.97]"
            >
              {action}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const QUESTIONS = [
  ["When should it play?", "When something changes that you might miss."],
  ["When shouldn’t it?", "On hover, on load, or over someone’s music."],
];

export function Accordion() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    // As tall as with one open, so nothing below it moves.
    <div className="h-33 w-full max-w-80">
      {QUESTIONS.map(([question, answer], i) => {
        const shown = open === i;
        return (
          <div key={question} className="border-b">
            <button
              type="button"
              aria-expanded={shown}
              onClick={() => {
                setOpen(shown ? null : i);
                trigger("expand", shown ? down("expand") : undefined);
              }}
              className="flex w-full items-center justify-between py-3 text-left text-sm text-foreground"
            >
              {question}
              <IconChevronDownMedium
                size={18}
                className={cn(
                  "text-muted-foreground transition-[rotate] duration-250 ease-out",
                  shown && "rotate-180",
                )}
              />
            </button>
            <Collapse open={shown}>
              <p className="pb-3 text-body">{answer}</p>
            </Collapse>
          </div>
        );
      })}
    </div>
  );
}

export function Dialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialog.current?.showModal();
          trigger("dialog");
        }}
        className={buttonClass("quiet")}
      >
        Discard draft
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="dialog-title-text"
        // The page's own listener hears it close, however that happens.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-72 rounded-3xl border border-panel-border bg-panel opacity-0 transition-[opacity,scale,display,overlay] transition-discrete duration-150 ease-out not-open:scale-95 backdrop:bg-background/70 open:opacity-100 open:duration-200 motion-reduce:not-open:scale-100 open:starting:scale-95 open:starting:opacity-0"
      >
        <div className="flex flex-col gap-5 p-5">
          <div>
            <p id="dialog-title-text" className="text-title">
              Discard this draft?
            </p>
            <p className="text-body">You can’t get it back.</p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              className={buttonClass("quiet")}
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={close}
              className={buttonClass("primary")}
            >
              Discard
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
