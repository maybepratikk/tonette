import { defaults, type Sound } from "./engine";

// Movement made from a sound's own settings, so what you see and what you
// hear are one thing: every note is a beat, rising notes lift, falling ones
// sink, a slow attack eases in, and a long fade settles slowly.

export interface Motion {
  /** Milliseconds from the first movement to rest. */
  duration: number;
  keyframes: {
    offset: number;
    translate: string;
    scale: string;
    easing: string;
  }[];
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);
const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** The movement that belongs to a sound. */
export function motion(settings: Partial<Sound>): Motion {
  const s = { ...defaults, ...settings };
  // With no tone, the click is what you hear.
  const fade = s.tone > 0 ? s.decay : s.clickLength;
  const beats = (s.notes - 1) * s.gap;
  // The end of a fade is too quiet to hear, so it isn't worth moving for.
  const settle = clamp(s.hold + fade * 0.8, 70, 450);
  // A press takes a moment to be seen, however sudden it sounds.
  const swell = s.tone > 0 ? 0 : s.clickLength * s.swell;
  const hit = clamp(s.attack + swell + 24, 24, 90);
  const duration = beats + hit + settle;

  // Low sounds are heavy and move more. High ones are light.
  const weight = clamp(Math.log2(2000 / s.pitch) / 4, 0, 1);
  const punch = (0.03 + 0.09 * weight) * clamp(s.volume / 0.5, 0.4, 1.3);
  const slow = clamp(s.attack / 60, 0, 1);
  const into = `cubic-bezier(${round(0.2 + slow * 0.4, 2)}, ${round(1 - slow, 2)}, 0.3, 1)`;
  // A pitch that springs up overshoots as it settles, and so does this.
  const spring = clamp(s.bend / 12, 0, 1);
  const out = spring
    ? `cubic-bezier(0.34, ${round(1 + spring * 1.2, 2)}, 0.64, 1)`
    : "cubic-bezier(0.23, 1, 0.32, 1)";

  const frame = (time: number, y: number, scale: number, easing: string) => ({
    offset: round(clamp(time / duration, 0, 1), 4),
    translate: `0 ${round(y, 1)}px`,
    scale: String(round(scale, 3)),
    easing,
  });
  // A pitch that slides starts where it comes from: below if it rises.
  const from = clamp(s.bend * -0.6, -10, 10);
  const frames = [frame(0, 0, 1, into)];
  for (let i = 0; i < s.notes; i++) {
    const y = clamp(i * s.interval * -1.2, -14, 14) + (i ? 0 : from);
    // One note presses in. Several swell, once each.
    const scale = s.notes === 1 ? 1 - punch : 1 + punch;
    const at = i * s.gap + hit;
    frames.push(frame(at, y, scale, out));
    // Back to rest between beats, if there's time to see it.
    if (i < s.notes - 1 && s.gap > hit + 30)
      frames.push(frame((i + 1) * s.gap, y, 1, into));
  }
  frames.push(frame(duration, 0, 1, out));
  return { duration: Math.round(duration), keyframes: frames };
}

const moving = new WeakMap<Element, Animation>();

/**
 * Moves an element as this sound would, from where its own styles have it. It
 * stays still for people who asked.
 */
export function animate(
  element: Element,
  settings: Partial<Sound>,
): Animation | undefined {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { duration, keyframes } = motion(settings);
  const frames: Keyframe[] = [...keyframes];
  const last = moving.get(element);
  if (last?.playState === "running") {
    // Pressed again halfway, it carries on from where it is.
    const { translate, scale } = getComputedStyle(element);
    frames[0] = { ...frames[0], translate, scale, composite: "replace" };
    last.cancel();
  }
  const next = element.animate(frames, { duration, composite: "add" });
  moving.set(element, next);
  return next;
}

/** The movement as CSS, for when there's no script to run it. */
export function motionCss(name: string, settings: Partial<Sound>): string {
  const { duration, keyframes } = motion(settings);
  const steps = keyframes.map(
    ({ offset, translate, scale, easing }) => `  ${round(offset * 100, 1)}% {
    translate: ${translate};
    scale: ${scale};
    animation-timing-function: ${easing};
  }`,
  );
  return `@keyframes ${name} {
${steps.join("\n")}
}

@media (prefers-reduced-motion: no-preference) {
  .${name} {
    animation: ${name} ${duration}ms;
    animation-composition: add;
  }
}
`;
}
