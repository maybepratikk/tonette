"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { IconSettingsSliderHor } from "@/components/icons";
import { Head, lasts, PanelName } from "@/components/panel/head-parts";
import { useMorph } from "@/components/panel/morph";
import { MuteButton } from "@/components/page/mute-button";
import styles from "@/components/panel/panel.module.css";
import {
  Groups,
  groupsWithout,
  More,
  onItsOwn,
  settingFor,
  SettingRow,
} from "@/components/panel/setting-parts";
import { useWide } from "@/components/panel/wide";
import { Segmented } from "@/components/segmented";
import type { Control } from "@/lib/sound/controls";
import type { Sound } from "@/lib/sound/engine";
import {
  edit,
  exampleOf,
  hear,
  isEdited,
  onHeard,
  onOpenPanel,
  reset,
  show,
  shownIn,
  soundOf,
  startOf,
  usePlayground,
} from "@/lib/site/playground";
import { track } from "@/lib/site/track";
import { cn } from "@/lib/utils";

const MAIN: (keyof Sound)[] = [
  "material",
  "pitch",
  "decay",
  "volume",
  "click",
  "room",
];

/** The rest of them. Every group stays, also with nothing in it for a sound. */
const REST = groupsWithout(MAIN);

/** Until it has a place of its own, a sound is heard where its object is. */
function placed(control: Control): Control {
  if (control.kind !== "slider" || control.key !== "pan") return control;
  const { format, parse } = control.unit;
  const unit = {
    parse,
    format: (v: number) => (v ? format(v) : "As it moves"),
  };
  return { ...control, unit };
}

/** One setting of the sound in the panel, if it does anything there. */
function Setting({
  control: usual,
  sound,
  start,
}: {
  control: Control;
  sound: Sound;
  start: Sound;
}) {
  const control = settingFor(usual, sound);
  if (!control) return null;
  const { key } = control;
  return (
    <SettingRow
      control={control}
      sound={sound}
      original={start}
      onChange={(value) => edit(key, value)}
      onReset={() => edit(key, undefined)}
    />
  );
}

/**
 * The same panel as on the home page, for the sounds of the example that's
 * being played with. Each example keeps its own changes.
 */
export function PlaygroundPanel({
  onSheet,
}: {
  /** The sheet came up over the lower half of a phone. */
  onSheet: () => void;
}) {
  const now = usePlayground();
  const { example } = now;
  const { title, voices } = exampleOf(example);
  const voice = shownIn(now, example);
  const sound = soundOf(example, voice, now);
  const start = startOf(voice);

  // Beside the examples it's what the page is about, so it's there already.
  const [panelOpen, setPanelOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Open where there's room for all of it, until someone says otherwise.
  const [choice, setMore] = useState<boolean>();
  const wide = useWide();
  const more = choice ?? wide;
  const open = wide ? panelOpen : sheetOpen;

  const { shell, name, lead, moving, move } = useMorph();
  const toggle = () => {
    track(open ? "panel_close" : "panel_open");
    move();
    if (wide) setPanelOpen(!open);
    else {
      setSheetOpen(!open);
      if (!open) onSheet();
    }
  };

  const openIt = useEffectEvent(() => {
    if (!open) toggle();
    else if (!wide) onSheet();
  });
  useEffect(() => onOpenPanel(() => openIt()), []);

  const showing = useRef(voice.id);
  useEffect(() => {
    showing.current = voice.id;
  }, [voice.id]);
  const listen = useCallback(
    (onPlay: () => void) =>
      onHeard((where, id) => {
        if (where === example && id === showing.current) onPlay();
      }),
    [example],
  );

  return (
    <aside
      ref={shell}
      aria-label="Sound editor"
      data-panel={panelOpen || undefined}
      data-sheet={sheetOpen || undefined}
      data-moving={moving || undefined}
      className={cn(
        styles.shell,
        "fixed z-10 max-panel:inset-x-0 max-panel:bottom-0 max-panel:mx-auto max-panel:h-[min(50dvh,26rem)] max-panel:max-w-lg panel:top-4 panel:right-4 panel:h-[calc(100dvh-2rem)] panel:w-80",
      )}
    >
      <MuteButton className={styles.mute} />
      <div aria-hidden className={styles.edge} />
      <div className={styles.surface}>
        <div className={cn(styles.content, "flex flex-col")}>
          <Head
            open={open}
            onToggle={toggle}
            about={title}
            heading={
              <h2 className="mr-auto flex h-8 min-w-0 items-center pl-3.5 text-sm font-[475] whitespace-nowrap text-foreground pointer-coarse:h-10">
                <PanelName name={name} lead={lead} title={title}>
                  <IconSettingsSliderHor size={18} className="shrink-0" />
                  Edit
                </PanelName>
              </h2>
            }
            reset={{
              title: "Put its sounds back",
              shown: isEdited(now, example),
              onReset: () => reset(example),
            }}
            play={{
              name: voice.name,
              sound,
              onPlay: hear,
              listen,
              said: lasts(sound),
              silent: true,
            }}
          />

          <div
            className={cn(
              styles.fade,
              "flex min-h-0 flex-1 quiet-scrollbar flex-col gap-1.5 overflow-y-auto overscroll-contain border-t p-3 max-panel:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
            )}
          >
            <Segmented
              label="Sound to edit"
              options={voices.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={voice.id}
              onChange={(id) => {
                show(example, id);
                hear();
              }}
              silent
              className="shrink-0"
            />
            {MAIN.map((key) => (
              <Setting
                key={key}
                control={onItsOwn(key)}
                sound={sound}
                start={start}
              />
            ))}
            <div>
              <More open={more} onToggle={() => setMore(!more)}>
                <Groups of={REST}>
                  {(control) => (
                    <Setting
                      key={control.key}
                      control={placed(control)}
                      sound={sound}
                      start={start}
                    />
                  )}
                </Groups>
              </More>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
