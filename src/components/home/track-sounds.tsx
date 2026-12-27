"use client";

import { useEffect } from "react";
import { exampleGroups } from "@/lib/site/examples";
import { isPicked, onChange, read } from "@/lib/studio/store";
import { track } from "@/lib/site/track";

const EXAMPLES = new Set<string>(
  exampleGroups.flatMap(({ examples }) => examples.map(({ id }) => id)),
);

/** Counts what's done with the examples and the sounds on the home page. */
export function TrackSounds() {
  useEffect(() => {
    let last = read();
    return onChange(() => {
      const before = last;
      const now = (last = read());
      if (isPicked(now) && !isPicked(before)) track("sound_pick");
      if (now.past === before.past) return;

      const step = now.past.at(-1);
      const undone = now.future.length > before.future.length;
      const redone =
        now.future.length < before.future.length &&
        step?.label === before.future.at(-1)?.label;
      if (undone) return track("sound_undo");
      if (redone) return track("sound_redo");
      // Dragged back to where it started.
      if (!step || step === before.past.at(-1)) return;
      if (now.past.length < before.past.length) return;

      const preset = step.label.match(/^(.+) preset$/)?.[1];
      if (now.match && now.match !== before.match) return; // match-site.tsx
      if (preset) track("preset_apply", { preset });
      else if (step.fix) track("sound_fix");
      // A part's name can come from what someone typed into an example.
      else track("sound_edit", { change: step.part ? "picked" : step.label });
    });
  }, []);

  useEffect(() => {
    const used = new Set<string>();
    const use = ({ target }: Event) => {
      const example =
        target instanceof Element && target.closest("section[id]")?.id;
      if (!example || !EXAMPLES.has(example) || used.has(example)) return;
      used.add(example);
      track("example_use", { example });
    };
    for (const event of ["click", "input"])
      document.addEventListener(event, use, true);
    return () => {
      for (const event of ["click", "input"])
        document.removeEventListener(event, use, true);
    };
  }, []);

  return null;
}
