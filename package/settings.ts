import {
  getVolume,
  isMuted,
  onSettings,
  play,
  setMuted,
  setVolume,
} from "../toolbar/sounds";

// A switch and a slider for an app's own settings page, so that the people who
// use it can turn its sounds off or down. It has the app's font and colour.

/** What it says. */
export interface SettingsLabels {
  sounds?: string;
  volume?: string;
}
export const LABELS: Required<SettingsLabels> = {
  sounds: "Sounds",
  volume: "Volume",
};

export const NAME = "tonette-settings";

/**
 * The thumb of the switch is a hole, so it has the colour of the page, whatever
 * that is. It moves by moving the mask.
 */
export function css() {
  const accent = "var(--tonette-accent,currentColor)";
  const rest = "color-mix(in srgb,currentColor 22%,transparent)";
  const track = `height:4px;border-radius:2px;background:linear-gradient(to var(--to,right),${accent} var(--at,100%),${rest} 0)`;
  const thumb = `box-sizing:border-box;width:16px;height:16px;border:0;border-radius:50%;background:${accent}`;

  return [
    `{display:grid;gap:4px}`,
    ` label{display:flex;align-items:center;justify-content:space-between;gap:24px;min-height:36px}`,
    ` input{appearance:none;-webkit-appearance:none;box-sizing:border-box;flex:none;margin:0;padding:0;border:0;border-radius:12px;height:24px;background:none;color:inherit;cursor:pointer}`,
    ` input:focus-visible{outline:3px solid color-mix(in srgb,currentColor 30%,transparent);outline-offset:2px}`,
    ` input:disabled{opacity:.4;cursor:default}`,
    ` input[type=checkbox]{width:40px}`,
    ` input[type=checkbox]::before{content:"";display:block;width:100%;height:100%;border-radius:inherit;background:${rest};-webkit-mask:radial-gradient(circle at 28px 12px,#0000 8.5px,#000 9px) -16px 0/56px 24px no-repeat;mask:radial-gradient(circle at 28px 12px,#0000 8.5px,#000 9px) -16px 0/56px 24px no-repeat}`,
    ` input[type=checkbox]:checked::before{background:${accent};-webkit-mask-position:0 0;mask-position:0 0}`,
    ` input[type=range]{width:160px;max-width:60%}`,
    ` input[type=range]::-webkit-slider-runnable-track{${track}}`,
    ` input[type=range]::-moz-range-track{${track}}`,
    ` input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;margin-top:-6px;${thumb}}`,
    ` input[type=range]::-moz-range-thumb{${thumb}}`,
    `:dir(rtl){--to:left}`,
    `:dir(rtl) input[type=checkbox]{transform:scaleX(-1)}`,
  ]
    .map((rule) => `.${NAME}${rule}`)
    .concat(
      `@media (pointer:coarse){.${NAME} label{min-height:44px}}`,
      `@media (prefers-reduced-motion:no-preference){.${NAME}[data-ready] input::before{transition:background-color .15s ease-out,-webkit-mask-position .15s ease-out,mask-position .15s ease-out}}`,
      `@media (forced-colors:active){.${NAME} input{appearance:auto;-webkit-appearance:auto}.${NAME} input[type=checkbox]::before{display:none}}`,
    )
    .join("");
}

/** Has the switch and the slider in there do what they say. */
export function connect(root: Element) {
  const [on, level] = root.querySelectorAll("input");
  const show = () => {
    const volume = Math.round(getVolume() * 100);
    on.checked = !isMuted();
    level.disabled = !on.checked;
    level.value = String(volume);
    level.style.setProperty("--at", `${volume}%`);
  };
  show();
  const stop = new AbortController();
  const { signal } = stop;
  on.addEventListener(
    "change",
    () => {
      setMuted(!on.checked);
      // On, but as low as it goes, would still be off.
      if (!isMuted() && !getVolume()) setVolume(0.5);
    },
    { signal },
  );
  level.addEventListener("input", () => setVolume(level.valueAsNumber / 100), {
    signal,
  });
  // Once it's let go, to hear how loud that is.
  level.addEventListener("change", () => play("tap", {}, level), { signal });
  const off = onSettings(show);
  // What it had before that isn't something to move from.
  const soon = requestAnimationFrame(() => root.setAttribute("data-ready", ""));
  return () => {
    stop.abort();
    off();
    cancelAnimationFrame(soon);
  };
}

/**
 * Puts a switch and a volume slider for the app's sounds in an element. Gives
 * a function that takes them away.
 */
export function soundSettings(
  into: Element,
  { labels }: { labels?: SettingsLabels } = {},
) {
  const root = document.createElement("div");
  root.className = NAME;
  const style = document.createElement("style");
  style.textContent = css();
  root.append(style);
  const row = (words: string, attributes: Record<string, string>) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    for (const [name, value] of Object.entries(attributes))
      input.setAttribute(name, value);
    label.append(words, input);
    root.append(label);
  };
  const { sounds, volume } = { ...LABELS, ...labels };
  row(sounds, { type: "checkbox", role: "switch" });
  row(volume, {
    type: "range",
    step: "5",
    "data-sound": "none",
    "data-plays": "tap",
  });
  into.append(root);
  const stop = connect(root);
  return () => {
    stop();
    root.remove();
  };
}
