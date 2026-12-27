"use client";

import type { ComponentProps, ReactNode } from "react";
import { LinkButton } from "@/components/panel/link-button";
import { chosenIn, NOT_THERE, PresetRow } from "@/components/panel/preset-row";
import {
  Group,
  Groups,
  groupsFor,
  settingFor,
  SettingRow,
} from "@/components/panel/setting-parts";
import { SliderRow } from "@/components/panel/slider-row";
import type { Control } from "@/lib/sound/controls";
import { mixControls } from "@/lib/sound/set";
import { soundIds } from "@/lib/sound/sounds";
import {
  clearEdits,
  current,
  edit,
  editAll,
  playTogether,
  resetSetting,
  isPicked,
  toggleLink,
  useStudio,
} from "@/lib/studio/store";
import { cn } from "@/lib/utils";

/** A quiet button or link beside a group's name. */
export const groupButtonClass =
  "relative rounded-md text-xs/5 text-muted-foreground transition-colors duration-150 ease-out before:absolute before:-inset-x-2 before:-inset-y-2.5 hover:text-foreground";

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
      className={groupButtonClass}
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

/** Ready-made characters, and the sliders that change every sound. */
export function AllSounds({
  settled,
  more,
  ...presets
}: ComponentProps<typeof PresetRow> & {
  settled: boolean;
  /** What else there is to do with the chosen one, by its name in the library. */
  more?: (id: string, name: string) => ReactNode;
}) {
  const { base, mix, edits, detached } = useStudio();
  const chosen = chosenIn(base, presets.own);
  const inLibrary = chosen && !NOT_THERE.includes(chosen.id);
  return (
    <>
      <Group
        name="Presets"
        action={
          <span className="flex gap-4">
            {soundIds.some((id) => edits[id] || detached[id]) && (
              <GroupButton
                title="Links every sound again, in line with the set"
                onClick={clearEdits}
              >
                Clear edits
              </GroupButton>
            )}
            {inLibrary && more?.(chosen.id, chosen.name)}
          </span>
        }
      >
        <PresetRow {...presets} />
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
  control: usual,
  settled,
}: {
  control: Control;
  settled: boolean;
}) {
  const studio = useStudio();
  const { own, set, edits, detached, sound } = current(studio);
  const control = settingFor(usual, sound);
  if (!control) return null;
  const { key } = control;
  const linked = !(detached && key in detached);
  // What double-clicking goes back to: see `putBack`.
  const differs = !linked || edits?.[key] !== undefined;
  return (
    <Row settled={settled}>
      <div className="group/setting flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <SettingRow
            control={control}
            sound={sound}
            original={differs ? set : own}
            onChange={(value) => edit(key, value)}
            onReset={() => resetSetting(key)}
          />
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
  return (
    <Groups of={groupsFor(sound)}>
      {(control) => (
        <Setting key={control.key} control={control} settled={settled} />
      )}
    </Groups>
  );
}
