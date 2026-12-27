import { useSyncExternalStore } from "react";

// Where the panel stands beside the page. Below that it's a sheet over it.

const WIDE = "(min-width: 56rem)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

export const isWide = () => window.matchMedia(WIDE).matches;

export const useWide = () =>
  useSyncExternalStore(subscribe, isWide, () => true);
