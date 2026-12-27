"use client";

import { useEffect, type RefObject } from "react";
import { animate } from "@/lib/sound/motion";
import { onPreview } from "@/lib/studio/store";

/** Moves an element with the panel's sound each time it plays. */
export function useMoves(ref: RefObject<Element | null>) {
  useEffect(
    () =>
      onPreview((sound) => {
        if (ref.current) animate(ref.current, sound);
      }),
    [ref],
  );
}
