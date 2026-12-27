"use client";

import { useEffect, useRef, useState } from "react";
import { wake } from "../sound/engine";
import { fileOf, sets, type SetId } from "./library";
import { alone, loadFile, playAlone } from "../sound/play-files";

/** The quiet between two of them, in milliseconds. */
const GAP = 350;

/**
 * Plays the same sound from a few presets, one after the other, until someone
 * presses something else. Start it in a press, or a phone stays silent.
 */
export function useInTurn(sound: string) {
  const [now, setNow] = useState<SetId>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Goes up with each start and stop, so that one that's over can tell. */
  const run = useRef(0);

  const stop = () => {
    run.current++;
    clearTimeout(timer.current);
    setNow(undefined);
  };
  const play = (ids: SetId[]) => {
    stop();
    wake();
    const mine = run.current;
    const from = async (i: number) => {
      const id = ids[i];
      if (!id) return stop();
      const file = fileOf(id, sound);
      await loadFile(file).catch(() => {});
      if (run.current !== mine) return;
      setNow(id);
      playAlone(file);
      const { ms } = sets.find((set) => set.id === id)!.sounds[sound];
      timer.current = setTimeout(from, ms + GAP, i + 1);
    };
    void from(0);
  };

  const isOn = !!now;
  useEffect(() => {
    if (!isOn) return;
    // A click and not a touch, as people scroll while they listen.
    const onClick = ({ target }: MouseEvent) => {
      if ((target as Element).closest("[data-in-turn]")) return;
      alone();
      stop();
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [isOn]);
  useEffect(
    () => () => {
      run.current++;
      clearTimeout(timer.current);
    },
    [],
  );

  return {
    now,
    play,
    stop: () => {
      if (now) alone();
      stop();
    },
  };
}
