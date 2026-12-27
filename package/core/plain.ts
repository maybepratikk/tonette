import { begin } from "./start";
import type { StartOptions } from "../types/vanilla";

// For a page that nothing builds: `tonette/vanilla`, but it can only tell by
// the address whether someone is working on it.

export {
  animate,
  getVolume,
  isMuted,
  listen,
  motion,
  motionCss,
  play,
  setMuted,
  setSounds,
  setVolume,
  sounds,
  soundSettings,
} from "./vanilla";

/** Has the page sound by itself, with a panel on localhost to change how. */
export function start(options: StartOptions = {}) {
  const isHere =
    typeof location !== "undefined" &&
    /^(localhost|.+\.localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  return begin(
    options,
    isHere
      ? async () => (await import("../panel/own-react")).panel()
      : undefined,
  );
}
