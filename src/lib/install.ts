import { packageName } from "./site";

export const managers = ["npm", "pnpm", "yarn", "bun"] as const;
export type Manager = (typeof managers)[number];

const ADD: Record<Manager, string> = {
  npm: "npm install",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

export const installCommand = (manager: Manager) =>
  `${ADD[manager]} ${packageName}`;
