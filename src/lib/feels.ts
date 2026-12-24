import type { Sound } from "./engine";
import { setFrom } from "./set";
import { presets } from "./sounds";

const preset = (name: string) =>
  presets.find((preset) => preset.name === name)!.sound;

const soft = preset("Soft");
const wood = preset("Wood");

/**
 * The same piece of wood, hit harder each time. The first and the last are
 * presets, so anyone can have them in their app, and Medium is between them.
 */
export const feels = [
  { id: "soft", name: "Soft", sound: soft },
  {
    id: "medium",
    name: "Medium",
    sound: {
      ...wood,
      strike: 0.35,
      pitch: 400,
      attack: 3,
      decay: 140,
      depth: 0.1,
      click: 0.2,
    },
  },
  { id: "hard", name: "Hard", sound: wood },
] as const satisfies readonly { id: string; name: string; sound: Sound }[];

export type Feel = (typeof feels)[number]["id"];

const sets = new Map<Feel, ReturnType<typeof setFrom>>();

/** All the sounds with that feel, made the first time they're needed. */
export function feelSet(id: Feel) {
  let set = sets.get(id);
  if (!set) {
    set = setFrom(feels.find((feel) => feel.id === id)!.sound);
    sets.set(id, set);
  }
  return set;
}
