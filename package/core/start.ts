import { listen } from "../../runtime/listen";
import type { mount as Mount } from "../../toolbar/panel";
import { give } from "./give";
import type { Options, StartOptions } from "../types/vanilla";

type All<T> = { [K in keyof Required<T>]: T[K] };
/** All that `listen` takes, so that a new option has to be handed on. */
export type ToListen = All<Options>;
/** The same for what's about the sounds, which is the rest. */
export type ToGive = All<Omit<StartOptions, keyof Options>>;

let stop: (() => void) | undefined;

/**
 * What `<Sounds />` does, for an app without React. `panel` gets the panel,
 * and is left out where nobody works on the app.
 */
export function begin(
  { preset, sounds, changes, links, typing, hover }: StartOptions,
  panel?: () => Promise<{ mount: typeof Mount }>,
) {
  // An app can be drawn on a server first.
  if (typeof window === "undefined") return () => {};
  // Its code can run again when someone changes it.
  stop?.();
  let gone = false;
  let remove: (() => void) | undefined;
  const deaf = listen({ links, typing, hover } satisfies ToListen);
  const given = give({ preset, sounds, changes } satisfies ToGive);
  void panel?.().then(({ mount }) => {
    if (!gone)
      remove = mount({ preset, sounds, changes, hover }, { links, typing });
  });
  const mine = () => {
    if (gone) return;
    gone = true;
    deaf();
    given?.();
    remove?.();
    if (stop === mine) stop = undefined;
  };
  return (stop = mine);
}
