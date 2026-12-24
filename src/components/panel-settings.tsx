"use client";

import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { ChoiceRow } from "@/components/choice-row";
import { MenuRow } from "@/components/menu-row";
import { LinkButton } from "@/components/link-button";
import { SliderRow } from "@/components/slider-row";
import { groups, type Control } from "@/lib/controls";
import type { Sound } from "@/lib/engine";
import { same } from "@/lib/saved";
import { mixControls } from "@/lib/set";
import { soundIds } from "@/lib/sounds";
import { setNamed, setNames } from "@/lib/struck/sets";
import {
  applyPreset,
  clearEdits,
  current,
  edit,
  editAll,
  playTogether,
  resetSetting,
  isPicked,
  toggleLink,
  useStudio,
} from "@/lib/store";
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

/** A quiet button beside a group's name. */
function GroupButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="relative rounded-md text-xs/5 text-muted-foreground transition-colors duration-150 ease-out before:absolute before:-inset-x-2 before:-inset-y-2.5 hover:text-foreground"
    >
      {children}
    </button>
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

const characters = setNames.map((name) => ({ name, base: setNamed(name)! }));

/** Ready-made characters, and the sliders that change every sound. */
export function AllSounds({ settled }: { settled: boolean }) {
  const { base, mix, edits, detached } = useStudio();
  return (
    <>
      <Group
        name="Presets"
        action={
          soundIds.some((id) => edits[id] || detached[id]) && (
            <GroupButton
              title="Links every sound again, in line with the set"
              onClick={clearEdits}
            >
              Clear edits
            </GroupButton>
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
      <Group
        name="Every sound"
        action={
          <GroupButton
            title="Plays five of them on the set’s beat"
            onClick={playTogether}
          >
            Hear together
          </GroupButton>
        }
      >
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
  const studio = useStudio();
  const { own, set, edits, detached, sound } = current(studio);
  if (control.when && !control.when(sound)) return null;
  const { key } = control;
  const linked = !(detached && key in detached);
  // What double-clicking goes back to: see `putBack`.
  const differs = !linked || edits?.[key] !== undefined;
  return (
    <Row settled={settled}>
      <div className="group/setting flex items-center gap-1">
        <div className="min-w-0 flex-1">
          {control.kind === "choice" && control.options.length > 4 ? (
            <MenuRow
              control={control}
              value={sound[control.key]}
              original={(differs ? set : own)[control.key]}
              onChange={(value) => edit(control.key, value as Sound["wave"])}
            />
          ) : control.kind === "choice" ? (
            <ChoiceRow
              control={control}
              value={sound[control.key]}
              onChange={(value) => edit(control.key, value as Sound["wave"])}
            />
          ) : (
            <SliderRow
              control={control}
              value={sound[control.key]}
              original={(differs ? set : own)[control.key]}
              onChange={(value) => edit(control.key, value)}
              onReset={() => resetSetting(control.key)}
            />
          )}
        </div>
        {/* Outside the slider, so neither gets in the other's way. */}
        {!isPicked(studio) && (
          <LinkButton
            name={control.name ?? control.label}
            linked={linked}
            onToggle={() => toggleLink(key)}
          />
        )}
      </div>
    </Row>
  );
}

/** Every setting of the panel's sound. */
export function OneSound({ settled }: { settled: boolean }) {
  const { sound } = current(useStudio());
  const used = groups.filter(({ controls }) =>
    controls.some(({ when }) => !when || when(sound)),
  );
  return used.map(({ id, name, controls }) => (
    <Group key={id} name={name}>
      {controls.map((control) => (
        <Setting key={control.key} control={control} settled={settled} />
      ))}
    </Group>
  ));
}
