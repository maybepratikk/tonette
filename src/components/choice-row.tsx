"use client";

import { Segmented } from "@/components/segmented";
import type { ChoiceControl } from "@/lib/controls";

/** A setting with a few named options, the same size as a slider's row. */
export function ChoiceRow({
  control,
  value,
  onChange,
}: {
  control: Pick<ChoiceControl, "label" | "name" | "options">;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex h-9 items-center justify-between rounded-full bg-control pr-1 pl-3.5 text-xs inner-ring pointer-coarse:h-11">
      <span aria-hidden className="text-foreground">
        {control.label}
      </span>
      <Segmented
        label={control.name ?? control.label}
        options={control.options}
        value={value}
        onChange={onChange}
        bare
        className={control.options.length > 4 ? "w-62" : "w-52"}
      />
    </div>
  );
}
