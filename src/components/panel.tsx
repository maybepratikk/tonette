"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { HistoryKeys } from "@/components/history";
import { IconArrowDownWall, IconSettingsSliderHor } from "@/components/icons";
import { useMorph } from "@/components/morph";
import { PanelHead } from "@/components/panel-head";
import { AllSounds, OneSound } from "@/components/panel-settings";
import { downloadWav } from "@/lib/download";
import { installCommand } from "@/lib/install";
import { soundNames } from "@/lib/sounds";
import { onOpenEditor, useStudio } from "@/lib/store";
import { cn } from "@/lib/utils";
import styles from "./panel.module.css";

const WIDE = "(min-width: 56rem)";

const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/**
 * The editing panel: presets and a few sliders for all sounds, or every
 * setting of one. It floats on the right on wide screens. On phones it's a
 * sheet over the lower part of the page, so the example being tuned stays in
 * reach above it. Either way it shrinks into one button named after the sound,
 * and grows back out of it (panel.module.css).
 */
export function Panel() {
  const { sounds, all, active, manager } = useStudio();
  // Open on wide screens and closed on phones to begin with, so each has its
  // own state.
  const [panelOpen, setPanelOpen] = useState(true);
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

  return (
    <aside
      ref={shell}
      aria-label="Sound editor"
      data-panel={panelOpen || undefined}
      data-sheet={sheetOpen || undefined}
      data-moving={moving || undefined}
      className={cn(
        styles.shell,
        "fixed z-10 max-panel:inset-x-0 max-panel:bottom-0 max-panel:h-[66dvh] panel:top-4 panel:right-4 panel:h-[min(52rem,calc(100dvh-2rem))] panel:w-80",
        !settled && "**:transition-none",
      )}
    >
      <HistoryKeys />
      <div aria-hidden className={styles.edge} />
      <div className={styles.surface}>
        <div className={cn(styles.content, "flex flex-col")}>
          <PanelHead
            open={open}
            onToggle={() => setOpen(!open)}
            name={name}
            lead={lead}
          >
            <IconSettingsSliderHor size={14} className="shrink-0" />
            Edit
          </PanelHead>

          <div
            // Starts at the top when it changes between the two.
            key={all ? "all" : "one"}
            className={cn(
              styles.fade,
              "flex min-h-0 flex-1 quiet-scrollbar flex-col gap-5 overflow-y-auto overscroll-contain border-t p-3",
            )}
          >
            {all ? (
              <AllSounds settled={settled} />
            ) : (
              <OneSound settled={settled} />
            )}
          </div>

          <div
            className={cn(
              styles.fade,
              "flex gap-1.5 border-t p-3 max-panel:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
            )}
          >
            <CopyButton
              variant="primary"
              label="Copy install command"
              className="h-9 flex-1"
              text={() => installCommand(manager, sounds, location.origin)}
            />
            <button
              type="button"
              aria-label={`Download ${soundNames[active]} as a WAV file`}
              onClick={() => downloadWav(active, sounds[active])}
              className={buttonClass("quiet", "h-9")}
            >
              <IconArrowDownWall size={14} />
              WAV
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
