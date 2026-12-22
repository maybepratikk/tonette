import type { Sound } from "./engine";
import { encode } from "./link";
import { packageName } from "./site";
import type { SoundId } from "./sounds";

export const managers = ["npm", "pnpm", "yarn", "bun"] as const;
export type Manager = (typeof managers)[number];

const ADD: Record<Manager, string> = {
  npm: "npm install",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

/** Where this version of the sounds can be installed from. */
export function packageUrl(sounds: Record<SoundId, Sound>, origin: string) {
  return `${origin}/p/${encode(sounds)}.tgz`;
}

/** The name is spelled out because newer versions of yarn need it. */
export function installCommand(
  manager: Manager,
  sounds: Record<SoundId, Sound>,
  origin: string,
) {
  return `${ADD[manager]} ${packageName}@${packageUrl(sounds, origin)}`;
}
