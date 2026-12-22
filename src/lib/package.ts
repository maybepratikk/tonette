import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import type { Sound } from "./engine";
import engine from "./engine.ts?source";
import motion from "./motion.ts?source";
import { packageName } from "./site";
import type { SoundId } from "./sounds";
import { soundsCode } from "./sounds-code";

/** The files of an npm package that plays these sounds by name. */
function files(sounds: Record<SoundId, Sound>) {
  const index = `import { play as playSound } from "./engine.js";
import { animate } from "./motion.js";

export { animate, motion, motionCss } from "./motion.js";

${soundsCode(sounds)};

/** Plays a sound by name, or one made from settings. Returns a stop function. */
export function play(sound, options) {
  const settings = typeof sound === "string" ? sounds[sound] : sound;
  if (options?.on) animate(options.on, settings);
  return playSound(settings, options);
}
`;
  const names = Object.keys(sounds)
    .map((name) => JSON.stringify(name))
    .join(" | ");
  const types = `import type { PlayOptions as EngineOptions, Sound } from "./engine.js";

export type { Sound };
export { animate, motion, motionCss, type Motion } from "./motion.js";
export interface PlayOptions extends EngineOptions {
  /** An element to move with the sound. */
  on?: Element | null;
}
export type SoundName = ${names};
export declare const sounds: Record<SoundName, Partial<Sound>>;
/** Plays a sound by name, or one made from settings. Returns a stop function. */
export declare function play(
  sound: SoundName | Partial<Sound>,
  options?: PlayOptions,
): () => void;
`;
  const readme = `# ${packageName}

\`\`\`js
import { play } from "${packageName}";

play("tap");
play("toggle", { transpose: -5 });
// The button moves with the sound.
play("tap", { on: button });
\`\`\`

Sounds: ${Object.keys(sounds).join(", ")}.
`;
  // Inside a package, an import names the file it wants.
  const linked = (code: string) => code.replace(`"./engine"`, `"./engine.js"`);
  const code = {
    "engine.js": engine.js,
    "engine.d.ts": engine.dts,
    "motion.js": linked(motion.js),
    "motion.d.ts": linked(motion.dts),
  };
  const content = { ...code, "index.js": index, "index.d.ts": types };
  // Different sounds are different versions, so no package manager mistakes
  // one for another it has cached.
  const id = createHash("sha256")
    .update(JSON.stringify(content))
    .digest("hex")
    .slice(0, 8);
  const manifest = {
    name: packageName,
    version: `0.1.0-s${id}`,
    description:
      "Interface sounds and the motion to match, made with code. No audio files.",
    type: "module",
    sideEffects: false,
    exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
  };
  return {
    "package.json": `${JSON.stringify(manifest, null, 2)}\n`,
    "README.md": readme,
    ...content,
  };
}

/** One file's header and content in a tar archive, padded to 512 bytes. */
function entry(name: string, text: string) {
  const content = Buffer.from(text);
  const header = Buffer.alloc(512);
  header.write(name, 0);
  header.write("0000644\0", 100);
  header.write("0000000\0", 108);
  header.write("0000000\0", 116);
  header.write(`${content.length.toString(8).padStart(11, "0")}\0`, 124);
  // A fixed date (1985, as npm uses), so the same sounds always make the same
  // bytes and lockfiles keep matching.
  header.write("03560116604\0", 136);
  header.write("        ", 148);
  header.write("0", 156);
  header.write("ustar\x0000", 257);
  const sum = header.reduce((total, byte) => total + byte, 0);
  header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  const padding = Buffer.alloc((512 - (content.length % 512)) % 512);
  return Buffer.concat([header, content, padding]);
}

/** The package as the .tgz that npm, pnpm, yarn and bun install from a URL. */
export function tarball(sounds: Record<SoundId, Sound>) {
  const entries = Object.entries(files(sounds)).map(([name, text]) =>
    entry(`package/${name}`, text),
  );
  // Stored, not compressed: how well it squeezes can differ between versions
  // of Node, and a lockfile expects the same bytes every time.
  return gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]), {
    level: 0,
  });
}
