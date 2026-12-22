import { clsx, type ClassValue } from "clsx";
import { version } from "react";
import { twMerge } from "tailwind-merge";

/** Merge class names, letting later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Whether something can't be used. React 18, which an app with the toolbar may
 * have, leaves the attribute out unless it's text.
 */
export const inertWhen = (inert: boolean) => ({
  inert: (parseInt(version) < 19 ? (inert ? "" : undefined) : inert) as boolean,
});
