import { defaults, type Sound } from "./engine";

/** Only what differs from the defaults, so the code stays short. */
function literal(sound: Sound, indent: string) {
  const keys = Object.keys(defaults) as (keyof Sound)[];
  const lines = keys
    .filter((key) => sound[key] !== defaults[key])
    .map((key) => `${indent}  ${key}: ${JSON.stringify(sound[key])},\n`);
  return lines.length ? `{\n${lines.join("")}${indent}}` : "{}";
}

/** The sounds as an object to put in a project. */
export function soundsCode(sounds: Record<string, Sound>) {
  const body = Object.entries(sounds)
    .map(([name, sound]) => `  ${name}: ${literal(sound, "  ")},\n`)
    .join("");
  return `export const sounds = {\n${body}}`;
}
