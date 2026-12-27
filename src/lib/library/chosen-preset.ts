import { useSyncExternalStore } from "react";
import { sets, type SetId } from "./library";

// The preset that the library page plays. The bar, the cards and what's
// downloaded all go by it.

let chosen: SetId = sets[0].id;
const listeners = new Set<() => void>();

export function choosePreset(id: SetId) {
  chosen = id;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useChosenPreset = (): SetId =>
  useSyncExternalStore(
    subscribe,
    () => chosen,
    () => sets[0].id,
  );
