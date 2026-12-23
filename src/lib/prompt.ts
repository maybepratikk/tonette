import type { Sound } from "./engine";
import { packageName } from "./site";
import { soundsCode } from "./sounds-code";

// What the toolbar's prompt (toolbar/prompt.ts) says about someone's sounds, and
// the file they go in.

/**
 * The file with someone's sounds. A setting that has its default isn't in it,
 * so the engine's defaults can never change.
 */
export const soundsFile = (sounds: Record<string, Sound>) =>
  `import type { SoundSet } from "${packageName}";\n\n${soundsCode(sounds)} satisfies SoundSet;\n`;

/** How to treat the values in it. */
export const EXACTLY =
  "Use the values exactly as they are. Don't round them or leave any out. A setting that isn't listed has its default. The file's name, quotes and formatting can follow the project's style.";

export const LIMITS = [
  "Change nothing else: no other behaviour, styles or text.",
  "Don't commit.",
];

/** The step where the sounds go into `<Sounds />`, but not what's in them. */
export const WHERE = `If it already has a \`sounds\` prop, update what that prop is given. If it doesn't, make a file called \`sounds\` near it, and pass it in as \`<Sounds sounds={sounds} />\`. Keep its other props. There must be only one such object in the project.`;
