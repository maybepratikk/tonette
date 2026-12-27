import { useRef } from "react";
import type { Made } from "./library";

/** Gives the next take of a sound, so that presses in a row aren't a loop. */
export function useTakes() {
  const times = useRef<Record<string, number>>({});
  return (sound: string, { takes = 1 }: Made) => {
    const time = times.current[sound] ?? 0;
    times.current[sound] = time + 1;
    return (time % takes) + 1;
  };
}
