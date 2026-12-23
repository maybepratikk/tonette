"use client";

import { useEffect, useRef, useState } from "react";
import { length, type Sound } from "@/lib/engine";
import { peaks, render } from "@/lib/render";
import { onPreview } from "@/lib/store";

const BARS = 64;
// How long the light takes to go once the sound has, in milliseconds.
const FADE = 300;

/** How loud a sound is along the way, once it has been worked out. */
export function useLevels(sound: Sound) {
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  useEffect(() => {
    let current = true;
    // Waits a moment, so a drag draws the latest sound and skips the rest.
    const soon = setTimeout(async () => {
      const buffer = await render(sound);
      if (current) setLevels(peaks(buffer, BARS));
    }, 40);
    return () => {
      current = false;
      clearTimeout(soon);
    };
  }, [sound]);
  return levels;
}

/** The panel's sound drawn as it will play, from a silent run through the engine. */
export function Waveform({
  sound,
  listen = onPreview,
}: {
  sound: Sound;
  /** Calls back whenever it plays. */
  listen?: (onPlay: () => void) => () => void;
}) {
  const levels = useLevels(sound);
  const lit = useRef<HTMLDivElement>(null);
  const latest = useRef(sound);
  useEffect(() => {
    latest.current = sound;
  }, [sound]);

  // Lights up from left to right in step with the sound, then fades.
  useEffect(() => {
    let sweep: Animation | undefined;
    const stop = listen(() => {
      sweep?.cancel();
      const playing = length(latest.current) * 1000;
      const whole = playing + FADE;
      sweep = lit.current?.animate(
        [
          { clipPath: "inset(0 100% 0 0)", opacity: 1 },
          { clipPath: "inset(0 0% 0 0)", opacity: 1, offset: playing / whole },
          { clipPath: "inset(0 0% 0 0)", opacity: 0 },
        ],
        { duration: whole },
      );
    });
    return () => {
      sweep?.cancel();
      stop();
    };
  }, [listen]);

  return (
    <div aria-hidden className="relative h-8 min-w-0 flex-1">
      <Bars levels={levels} />
      <div ref={lit} className="absolute inset-0 text-foreground opacity-0">
        <Bars levels={levels} />
      </div>
    </div>
  );
}

/** The bars reshape into the next sound instead of jumping to it. */
export function Bars({ levels }: { levels: number[] }) {
  return (
    <svg
      viewBox={`0 0 ${BARS * 4 - 2} 48`}
      // Beside the play button, however wide the row is.
      preserveAspectRatio="xMinYMid"
      className="size-full"
      fill="currentColor"
    >
      {levels.map((level, i) => {
        // The square root lifts the quiet tail, closer to how loud it sounds.
        const height = Math.max(Math.min(Math.sqrt(level), 1) * 48, 2);
        return (
          <rect
            key={i}
            x={i * 4}
            width={2}
            rx={1}
            className="transition-[y,height] duration-200 ease-out"
            style={{ y: `${24 - height / 2}px`, height: `${height}px` }}
          />
        );
      })}
    </svg>
  );
}
