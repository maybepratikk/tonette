"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { buttonClass } from "@/components/button";
import { HistoryKeys } from "@/components/history";
import { IconArrowInbox, IconSettingsSliderHor } from "@/components/icons";
import { useMorph } from "@/components/morph";
import { Collapse } from "@/components/collapse";
import { MuteButton } from "@/components/mute-button";
import { PanelHead } from "@/components/panel-head";
import { AllSounds, OneSound } from "@/components/panel-settings";
import { TryNote } from "@/components/try-note";
import { downloadWav } from "@/lib/download";
import { exampleGroups } from "@/lib/examples";
import type { SoundId } from "@/lib/sounds";
import { current, onOpenEditor, setPressedPart, useStudio } from "@/lib/store";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { partOf, setUsual, usualKind } from "../../toolbar/find";
import { pressed } from "../../toolbar/listen";
import { usePlaying, useSelection } from "../../toolbar/selection";
import styles from "./panel.module.css";

const WIDE = "(min-width: 56rem)";

const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The same as in page-sounds.tsx. */
const PLAYS = { links: true, typing: true };

const covers = () => !window.matchMedia(WIDE).matches;

/** What each example's own controls play, where that's not what they look like. */
const EXAMPLES = new Map<string, readonly SoundId[]>(
  exampleGroups.flatMap(({ examples }) =>
    examples.map(({ id, sounds }) => [id, sounds] as const),
  ),
);
setUsual((element) => {
  const said = element.closest<HTMLElement>("[data-usual]")?.dataset.usual;
  if (said) return said as SoundId;
  const kind = usualKind(element, PLAYS);
  const own = EXAMPLES.get(element.closest("section")?.id ?? "");
  if (kind && own) return own.includes(kind) ? kind : own[0];
});

/**
 * The editing panel: presets and a few sliders for all sounds, or every
 * setting of one. It floats on the right on wide screens. On phones it's a
 * sheet over the lower part of the page, so the example being tuned stays in
 * reach above it, or most of the screen when a phone lies on its side. Either
 * way it shrinks into one button named after the sound,
 * and grows back out of it (panel.module.css).
 */
export function Panel() {
  const studio = useStudio();
  const { all } = studio;
  // Closed to begin with, so the page comes first. Wide screens and phones
  // each have their own state, as a sheet covers what a panel doesn't.
  const [panelOpen, setPanelOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Nothing moves as the page loads and the saved sounds come in.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const settle = setTimeout(() => setSettled(true), 500);
    return () => clearTimeout(settle);
  }, []);
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
  const open = wide ? panelOpen : sheetOpen;

  const wasOpen = useRef(open);
  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    track(open ? "panel_open" : "panel_close");
  }, [open]);

  const { shell, name, lead, moving, move } = useMorph();
  const setOpen = useCallback(
    (open: boolean) => {
      setSettled(true);
      move();
      if (window.matchMedia(WIDE).matches) setPanelOpen(open);
      else setSheetOpen(open);
    },
    [move],
  );
  useEffect(() => onOpenEditor(() => setOpen(true)), [setOpen]);

  const selection = useSelection({
    open,
    options: PLAYS,
    show: setOpen,
    covers,
  });
  const { known } = selection;
  usePlaying(known);
  useEffect(
    () =>
      setPressedPart(() => {
        const element = pressed();
        return element ? partOf(element, known) : undefined;
      }),
    [known],
  );
  const view = all ? "all" : selection.rows ? "selection" : "one";
  const { sound, name: called } = current(studio);

  return (
    <>
      <div className="relative z-10">{selection.overlay}</div>
      <aside
        ref={shell}
        data-unpickable=""
        aria-label="Sound editor"
        data-panel={panelOpen || undefined}
        data-sheet={sheetOpen || undefined}
        data-moving={moving || undefined}
        className={cn(
          styles.shell,
          "fixed z-10 max-panel:inset-x-0 max-panel:bottom-0 max-panel:mx-auto max-panel:h-[max(66dvh,min(24rem,100dvh-0.5rem))] max-panel:max-w-lg panel:top-4 panel:right-[max(1rem,env(safe-area-inset-right))] panel:h-[min(52rem,calc(100dvh-2rem))] panel:w-80",
          !settled && "**:transition-none",
        )}
      >
        <HistoryKeys />
        <MuteButton className={styles.mute} />
        <div aria-hidden className={styles.edge} />
        <div className={styles.surface}>
          <div
            data-menu-room=""
            className={cn(styles.content, "flex flex-col")}
          >
            <PanelHead
              open={open}
              onToggle={() => setOpen(!open)}
              name={name}
              lead={lead}
              selected={selection.name}
              parts={selection.listed}
            >
              <IconSettingsSliderHor size={18} className="shrink-0" />
              Edit
            </PanelHead>

            <div
              // Starts at the top when it changes between them.
              key={view}
              className={cn(
                styles.fade,
                "min-h-0 flex-1 quiet-scrollbar overflow-y-auto overscroll-contain border-t",
                view !== "selection" && "flex flex-col gap-5 p-3",
              )}
            >
              {all ? (
                <AllSounds settled={settled} />
              ) : view === "selection" ? (
                <>
                  {selection.rows}
                  <Collapse open={selection.adjusting}>
                    <div className="flex flex-col gap-5 p-3 pt-2">
                      <OneSound settled={settled} />
                    </div>
                  </Collapse>
                </>
              ) : (
                <OneSound settled={settled} />
              )}
            </div>

            <div
              className={cn(
                styles.fade,
                "flex items-center gap-1.5 border-t p-3 pl-6.5 max-panel:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
              )}
            >
              <p className="min-w-0 flex-1 text-xs/[1.5] whitespace-nowrap text-muted-foreground">
                Just an example.
                <br />
                <a
                  href="#install"
                  // The sheet would cover what it goes to.
                  onClick={() => {
                    if (!wide) setOpen(false);
                  }}
                  className="rounded-sm text-foreground underline decoration-muted-foreground underline-offset-3 transition-colors duration-150 ease-out hover:decoration-foreground"
                >
                  Install it for yours
                </a>
              </p>
              {selection.button}
              <button
                type="button"
                aria-label={`Download ${called} as a WAV file`}
                title="Download as a WAV file"
                onClick={() => {
                  downloadWav(called, sound);
                  track("sound_download", {
                    sound: studio.picked ? "picked" : called,
                  });
                }}
                className={buttonClass("quiet", "size-9 px-0")}
              >
                <IconArrowInbox size={18} />
              </button>
            </div>
          </div>
        </div>
        <TryNote open={open} onOpen={() => setOpen(true)} />
      </aside>
    </>
  );
}
