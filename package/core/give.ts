import { complete, withChanges, type Given } from "@/lib/studio/changes";
import type { Sounds as Set } from "@/lib/sound/match";
import { originals } from "@/lib/sound/sounds";
import { setSounds, waitFor } from "../../runtime/sounds";
import type { SoundSet } from "../types/vanilla";

/** Plays the app's sounds. Gives a function for when they're others. */
export function give(given: Given): (() => void) | undefined {
  if (!given.preset) return giveNow(given);
  let gone = false;
  let stop: (() => void) | undefined;
  // Only an app that has files needs what plays them.
  waitFor(
    import("@/lib/sound/files").then(({ playable }) => {
      if (!gone) stop = giveNow(playable(given));
    }),
  );
  return () => {
    gone = true;
    stop?.();
  };
}

function giveNow({ sounds, changes }: Given) {
  if (!changes) {
    setSounds(sounds as SoundSet);
    return;
  }
  const own = complete(originals, sounds);
  setSounds(withChanges(own, changes));
  const { all } = changes;
  if (!all) return;
  let gone = false;
  // Only an app that changes them all together needs to work them out.
  void import("./whole").then(({ whole }) => {
    if (gone) return;
    setSounds(withChanges({ ...own, ...whole(own as Set, all) }, changes));
  });
  return () => {
    gone = true;
  };
}
