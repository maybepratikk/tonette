"use client";

import { useEffect } from "react";
import { play } from "@/lib/engine";
import { playWith, useStudio } from "@/lib/store";
import type { Sounds } from "@/lib/match";
import { claim, listen } from "../../toolbar/listen";
import { isMuted, setSounds } from "../../toolbar/sounds";

/**
 * Has the whole page play the set, with what plays it in people's apps: its
 * buttons, links and fields, as much as the examples. Those play a sound of
 * their own, and then it's the only one. A page can have it play `sounds`
 * instead of the set that's being made.
 */
export function PageSounds({ sounds: other }: { sounds?: Sounds }) {
  const { sounds: own } = useStudio();
  const sounds = other ?? own;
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
