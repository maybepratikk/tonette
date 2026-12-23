"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Browsers keep a page silent until the first click or key. Says so once. */
export function Quiet() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (navigator.userActivation?.hasBeenActive) return;
    const show = setTimeout(() => setQuiet(true));
    const hide = () => setQuiet(false);
    window.addEventListener("pointerdown", hide, { once: true });
    window.addEventListener("keydown", hide, { once: true });
    return () => {
      clearTimeout(show);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("keydown", hide);
    };
  }, []);
  return (
    <span
      className={cn(
        "transition-opacity duration-300 ease-out",
        !quiet && "opacity-0",
      )}
      aria-hidden={!quiet}
    >
      {" "}
      Click once to turn the sound on.
    </span>
  );
}
