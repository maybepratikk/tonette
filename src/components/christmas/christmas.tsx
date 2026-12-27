"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { isChristmas } from "@/lib/site/christmas";

const Decorations = dynamic(
  () => import("./decorations").then(({ Decorations }) => Decorations),
  { ssr: false },
);

const never = () => () => {};

/**
 * Lights along the top of the page and snow in the window, for as long as it's
 * Christmas where someone is. The rest of the year nothing of it is loaded.
 */
export function Christmas() {
  const now = useSyncExternalStore(
    never,
    () => isChristmas(new Date()),
    () => false,
  );
  return now && <Decorations />;
}
