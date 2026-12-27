"use client";

import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { IconChevronDownMedium } from "@/components/icons";
import { ChoiceRow } from "@/components/panel/choice-row";
import { MenuRow } from "@/components/panel/menu-row";
import { SliderRow } from "@/components/panel/slider-row";
import {
  controls,
  groups,
  shownFor,
  type Control,
  type Group as Controls,
} from "@/lib/sound/controls";
import type { Sound } from "@/lib/sound/engine";
import { cn } from "@/lib/utils";

// The settings of a sound, without a store: `panel-settings.tsx` has them for
// the site and the toolbar, and the playground's panel for its own sounds.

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

/** These settings under the names of their groups. */
export function Groups({
  of,
  children,
}: {
  of: Controls[];
  /** One setting, with its key. */
  children: (control: Control) => ReactNode;
}) {
  return of.map(({ id, name, controls }) => (
    <Group key={id} name={name}>
      {controls.map(children)}
    </Group>
  ));
}

/** All the groups, without the settings that are shown somewhere else. */
export const groupsWithout = (keys: (keyof Sound)[]): Controls[] =>
  groups.map((group) => ({
    ...group,
    controls: group.controls.filter(({ key }) => !keys.includes(key)),
  }));

/** Only the groups with something in them for this sound. */
export const groupsFor = (sound: Sound, of = groups) =>
  of.filter(({ controls }) =>
    controls.some(({ when }) => !when || when(sound)),
  );

/** A setting on its own, so its label can't lean on its group's name. */
export function onItsOwn(key: keyof Sound): Control {
  const control = controls.get(key)!;
  return { ...control, label: control.name ?? control.label };
}

/** A setting as it is for this sound. Nothing if it does nothing there. */
export function settingFor(usual: Control, sound: Sound) {
  const control = shownFor(usual, sound);
  return !control.when || control.when(sound) ? control : undefined;
}

/** The row for a setting: a slider, a few options, or a list of them. */
export function SettingRow({
  control,
  sound,
  original,
  onChange,
  onReset,
}: {
  control: Control;
  sound: Sound;
  /** Where the setting goes back to. */
  original: Sound;
  onChange: (value: Sound[keyof Sound]) => void;
  /** What a double-click on a slider does. */
  onReset: () => void;
}) {
  if (control.kind === "slider")
    return (
      <SliderRow
        control={control}
        value={sound[control.key]}
        original={original[control.key]}
        onChange={onChange}
        onReset={onReset}
      />
    );
  if (control.options.length > 4)
    return (
      <MenuRow
        control={control}
        value={sound[control.key]}
        original={original[control.key]}
        onChange={(value) => onChange(value as Sound["wave"])}
      />
    );
  return (
    <ChoiceRow
      control={control}
      value={sound[control.key]}
      onChange={(value) => onChange(value as Sound["wave"])}
    />
  );
}

/** What's behind "More". */
export function More({
  open,
  onToggle,
  className,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={buttonClass(
          "icon",
          cn(className, "w-auto px-3.5 text-xs pointer-coarse:w-auto"),
        )}
      >
        More
        <IconChevronDownMedium
          size={18}
          className={cn(
            "-mr-1 transition-[rotate] duration-200 ease-out",
            open && "rotate-180",
          )}
        />
      </button>
      <Collapse open={open}>
        <div className="flex flex-col gap-5 pt-3">{children}</div>
      </Collapse>
    </>
  );
}
