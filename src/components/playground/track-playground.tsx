"use client";

import { useEffect } from "react";
import { onChange, onHeard, read } from "@/lib/site/playground";
import { track } from "@/lib/site/track";

/** Counts each thing played with, and each setting changed, once a visit. */
export function TrackPlayground() {
  useEffect(() => {
    const told = new Set<string>();
    const once = (event: string, details: Record<string, string>) => {
      const key = [event, ...Object.values(details)].join();
      if (told.has(key)) return;
      told.add(key);
      track(event, details);
    };

    const stopHearing = onHeard((example) => {
      // Something can also fall over by itself.
      if (navigator.userActivation?.hasBeenActive !== false)
        once("playground_play", { example });
    });
    let last = read().edits;
    const stopWatching = onChange(() => {
      const before = last;
      last = read().edits;
      if (last === before) return;
      for (const [example, voices] of Object.entries(last))
        for (const [sound, settings] of Object.entries(voices))
          for (const [setting, value] of Object.entries(settings))
            if (
              value !==
              before[example]?.[sound]?.[setting as keyof typeof settings]
            )
              once("playground_edit", { example, sound, setting });
    });
    return () => {
      stopHearing();
      stopWatching();
    };
  }, []);
  return null;
}
