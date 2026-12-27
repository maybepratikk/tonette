"use client";

import { useEffect } from "react";
import { play } from "@/lib/sound/engine";
import { playWith, useStudio } from "@/lib/studio/store";
import { claim, listen } from "../../../runtime/listen";
import { isMuted, setSounds } from "../../../runtime/sounds";

/**
 * Has the whole page play the set, with what plays it in people's apps: its
 * buttons, links and fields, as much as the examples. Those play a sound of
 * their own, and then it's the only one.
 */
export function PageSounds() {
  const { sounds } = useStudio();
  useEffect(() => setSounds(sounds), [sounds]);
  useEffect(() => {
    playWith({
      play: (sound, options) => (isMuted() ? () => {} : play(sound, options)),
      claim,
    });
    return listen({ links: true, typing: true });
  }, []);
  return null;
}
