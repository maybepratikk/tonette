"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { buttonClass } from "@/components/button";
import { ChoiceRow } from "@/components/choice-row";
import { Collapse } from "@/components/collapse";
import {
  IconArrowRotateCounterClockwise,
  IconChevronDownMedium,
  IconCrossMedium,
  IconPlay,
  IconSettingsSliderHor,
} from "@/components/icons";
import { MenuRow } from "@/components/menu-row";
import { useMorph } from "@/components/morph";
import { MuteButton } from "@/components/mute-button";
import { Group } from "@/components/panel-settings";
import styles from "@/components/panel.module.css";
import { Segmented } from "@/components/segmented";
import { SliderRow } from "@/components/slider-row";
import { Waveform } from "@/components/waveform";
import { controls, groups, type Control } from "@/lib/controls";
import { length, type Sound } from "@/lib/engine";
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
} from "@/lib/playground";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";

const WIDE = "(min-width: 56rem)";
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const MAIN: (keyof Sound)[] = [
  "material",
  "pitch",
  "decay",
  "volume",
  "click",
  "room",
];

const seconds = (value: number) =>
  value < 1 ? `${Math.round(value * 1000)} ms` : `${value.toFixed(1)} s`;

/** A setting on its own, so its label can't lean on its group's name. */
function main(key: keyof Sound): Control {
  const control = controls.get(key)!;
  return { ...control, label: control.name ?? control.label };
}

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

function Setting({
  control,
  sound,
  start,
}: {
  control: Control;
  sound: Sound;
  start: Sound;
}) {
  if (control.when && !control.when(sound)) return null;
  const { key } = control;
  if (control.kind === "slider")
    return (
      <SliderRow
        control={control}
        value={sound[control.key]}
        original={start[control.key]}
        onChange={(value) => edit(key, value)}
        onReset={() => edit(key, undefined)}
      />
    );
  const Choice = control.options.length > 4 ? MenuRow : ChoiceRow;
  return (
    <Choice
      control={control}
      value={sound[control.key]}
      original={start[control.key]}
      onChange={(value) => edit(key, value as Sound["wave"])}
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
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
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
          <div className="relative z-10 flex flex-col gap-1.5 p-3">
            <div className="flex items-center gap-1 pr-9 pointer-coarse:pr-11">
              <h2 className="mr-auto flex h-8 min-w-0 items-center pl-3.5 text-sm font-[475] whitespace-nowrap text-foreground pointer-coarse:h-10">
                <span
                  ref={name}
                  className={cn(styles.name, "relative min-w-0")}
                >
                  <span
                    ref={lead}
                    aria-hidden
                    className={cn(
                      styles.lead,
                      "absolute inset-y-0 right-full flex items-center gap-2 pr-[5px] font-normal text-muted-foreground",
                    )}
                  >
                    <IconSettingsSliderHor size={18} className="shrink-0" />
                    Edit
                  </span>
                  <span className="block truncate">{title}</span>
                </span>
              </h2>
              <span className={cn(styles.fade, "shrink-0")}>
                <button
                  type="button"
                  aria-label={`Reset ${title}`}
                  title="Put its sounds back"
                  onClick={() => reset(example)}
                  className={buttonClass(
                    "icon",
                    cn(
                      "transition-[background-color,color,scale,opacity,visibility]",
                      !isEdited(now, example) && "invisible scale-90 opacity-0",
                    ),
                  )}
                >
                  <IconArrowRotateCounterClockwise size={18} />
                </button>
              </span>
            </div>
            <button
              type="button"
              data-sound="open"
              aria-expanded={open}
              aria-label={open ? "Hide the panel" : `Edit ${title}`}
              onClick={toggle}
              className={cn(
                styles.toggle,
                "absolute top-3 right-3 z-10 flex items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,scale] duration-150 ease-out hover:bg-control hover:text-foreground focus-visible:halo-inside",
              )}
            >
              <IconCrossMedium size={18} className={styles.cross} />
            </button>
            <button
              type="button"
              data-sound="none"
              aria-label={`Play ${voice.name}`}
              onClick={hear}
              className={cn(
                styles.fade,
                "group/play relative flex h-13 items-center rounded-full bg-control pr-4 pl-2 text-muted-foreground inner-ring hover:bg-control-hover",
              )}
            >
              <span className="mr-3 flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-foreground inner-ring">
                <IconPlay
                  size={18}
                  className="transition-[scale] duration-150 ease-out group-active/play:scale-85"
                />
              </span>
              <Waveform sound={sound} listen={listen} />
              <span className="ml-3 min-w-11 shrink-0 text-right text-xs whitespace-nowrap tabular-nums">
                {seconds(length(sound))}
              </span>
            </button>
          </div>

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
                control={main(key)}
                sound={sound}
                start={start}
              />
            ))}
            <div>
              <button
                type="button"
                aria-expanded={more}
                onClick={() => setMore(!more)}
                className={buttonClass(
                  "icon",
                  "w-auto px-3.5 text-xs pointer-coarse:w-auto",
                )}
              >
                More
                <IconChevronDownMedium
                  size={18}
                  className={cn(
                    "-mr-1 transition-[rotate] duration-200 ease-out",
                    more && "rotate-180",
                  )}
                />
              </button>
              <Collapse open={more}>
                <div className="flex flex-col gap-5 pt-3">
                  {groups.map(({ id, name, controls }) => (
                    <Group key={id} name={name}>
                      {controls
                        .filter(({ key }) => !MAIN.includes(key))
                        .map((control) => (
                          <Setting
                            key={control.key}
                            control={placed(control)}
                            sound={sound}
                            start={start}
                          />
                        ))}
                    </Group>
                  ))}
                </div>
              </Collapse>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
