import { useEffect } from "react";
import { wake } from "../sound/engine";

/** Starts the audio as a press begins, as the first sound takes a while. */
export function useWake() {
  useEffect(() => {
    window.addEventListener("pointerdown", wake, { passive: true });
    return () => window.removeEventListener("pointerdown", wake);
  }, []);
}
