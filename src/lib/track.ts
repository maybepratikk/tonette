type Details = Record<string, string | number | boolean>;

declare global {
  interface Window {
    /** Only on the live site, from `analytics.tsx`. */
    gtag?: (command: "event", name: string, details?: Details) => void;
  }
}

/**
 * Counts something someone did, in Google Analytics. Never pass on what people
 * typed or pasted, or a name that could be made from it.
 */
export function track(name: string, details?: Details) {
  window.gtag?.("event", name, details);
}
