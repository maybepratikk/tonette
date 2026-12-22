"use client";

import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { ChoiceRow } from "@/components/choice-row";
import { SliderRow } from "@/components/slider-row";
import { groups, type Control } from "@/lib/controls";
import type { Sound } from "@/lib/engine";
import { same } from "@/lib/saved";
import { mixControls, setFrom } from "@/lib/set";
import { presets, soundIds } from "@/lib/sounds";
import { applyPreset, clearEdits, edit, editAll, useStudio } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Group({
  name,
  action,
  children,
}: {
  name: string;
  /** A button beside the name. */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={name} className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between pr-2 pb-0.5 pl-3.5">
        <h2 className="text-xs/5 text-label">{name}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** One setting. Only one that turns up later moves in, not the first ones. */
function Row({ settled, children }: { settled: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-opacity",
        settled && "starting:-translate-y-1 starting:opacity-0",
      )}
    >
      {children}
    </div>
  );
}

const characters = presets.map(({ name, sound }) => ({
  name,
  base: setFrom(sound),
}));

/** Ready-made characters, and the sliders that change every sound. */
export function AllSounds({ settled }: { settled: boolean }) {
  const { base, mix, edits } = useStudio();
  return (
    <>
      <Group
        name="Presets"
        action={
          soundIds.some((id) => edits[id]) && (
            <button
              type="button"
              title="Puts every edited sound back in line with the set"
              onClick={clearEdits}
              className="relative rounded-md text-xs/5 text-muted-foreground transition-colors duration-150 ease-out before:absolute before:-inset-x-2 before:-inset-y-2.5 hover:text-foreground"
            >
              Clear edits
            </button>
          )
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {characters.map((preset) => {
            const chosen = same(preset.base, base);
            return (
              <button
                key={preset.name}
                type="button"
                aria-pressed={chosen}
                onClick={() => applyPreset(preset.base, preset.name)}
                className={buttonClass(
                  "quiet",
                  cn("px-3 text-xs", chosen && "bg-fill hover:bg-fill"),
                )}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </Group>
      <Group name="Every sound">
        {mixControls.map((control) => (
          <Row key={control.key} settled={settled}>
            <SliderRow
              control={control}
              value={mix[control.key]}
              original={0}
              onChange={(value) => editAll(control.key, value)}
            />
          </Row>
        ))}
      </Group>
    </>
  );
}

/** One setting of the panel's sound, if it does anything as the rest are. */
export function Setting({
  control,
  settled,
}: {
  control: Control;
  settled: boolean;
}) {
  const { set, sounds, active } = useStudio();
  const sound = sounds[active];
  if (control.when && !control.when(sound)) return null;
  return (
    <Row settled={settled}>
      {control.kind === "choice" ? (
        <ChoiceRow
          control={control}
          value={sound[control.key]}
          onChange={(value) => edit({ [control.key]: value } as Partial<Sound>)}
        />
      ) : (
        <SliderRow
          control={control}
          value={sound[control.key]}
          original={set[active][control.key]}
          onChange={(value) => edit({ [control.key]: value })}
        />
      )}
    </Row>
  );
}

/** Every setting of the panel's sound. */
export function OneSound({ settled }: { settled: boolean }) {
  return groups.map(({ id, name, controls }) => (
    <Group key={id} name={name}>
      {controls.map((control) => (
        <Setting key={control.key} control={control} settled={settled} />
      ))}
    </Group>
  ));
}
