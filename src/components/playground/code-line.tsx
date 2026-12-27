"use client";

import { CopyButton } from "@/components/copy-button";
import type { Sound } from "@/lib/sound/engine";
import {
  differs,
  shownIn,
  soundOf,
  usePlayground,
  type ExampleId,
} from "@/lib/site/playground";
import { track } from "@/lib/site/track";

const written = (value: Required<Sound>[keyof Sound]) =>
  typeof value === "string" ? `"${value}"` : `${Number(value.toFixed(3))}`;

/** What plays the example's sound in an app, as it's set in the panel now. */
export function CodeLine({ example }: { example: ExampleId }) {
  const now = usePlayground();
  const voice = shownIn(now, example);
  const settings = Object.entries(differs(voice, soundOf(example, voice, now)))
    .map(([key, value]) => `, ${key}: ${written(value)}`)
    .join("");
  const code = settings
    ? `play({ ...sounds.${voice.from}${settings} })`
    : `play("${voice.from}")`;
  return (
    <div className="flex items-start justify-between gap-3 border-t py-2 pr-2 pl-5">
      <code className="py-1.5 font-mono text-xs/[20px] [overflow-wrap:anywhere] break-words text-muted-foreground">
        {code}
      </code>
      <CopyButton
        label="Copy"
        text={() => code}
        onCopied={() => track("code_copy", { what: example })}
      />
    </div>
  );
}
