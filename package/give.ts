import { complete, withChanges, type Given } from "@/lib/changes";
import type { Sounds as Set } from "@/lib/match";
import { originals } from "@/lib/sounds";
import { setSounds, type SoundSet } from "../toolbar/sounds";

/** Plays the app's sounds. Gives a function for when they're others. */
export function give({ sounds, changes }: Given) {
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
