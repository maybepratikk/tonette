import { codeFor } from "../../../library/guide.mjs";
import { sets, THINGS, thingSounds, type Made } from "./library";
import code from "./library-code.json";

/** Real things without a preset have a player as well. */
const own = { id: THINGS, name: "Real things", sounds: thingSounds };

/**
 * The player for a preset, with only some of its sounds if that's what's
 * asked, and real things on top. Undefined when something isn't there.
 */
export function codeOf(
  origin: string,
  id: string,
  only?: string[],
  things: string[] = [],
) {
  const set = id === THINGS ? own : sets.find((set) => set.id === id);
  if (!set) return undefined;
  const wanted: [string, Made | undefined][] = [
    ...(only ?? Object.keys(set.sounds)).map(
      (name): [string, Made | undefined] => [
        name,
        Object.hasOwn(set.sounds, name) ? set.sounds[name] : undefined,
      ],
    ),
    ...things.map((name): [string, Made | undefined] => [
      name,
      Object.hasOwn(thingSounds, name) ? thingSounds[name] : undefined,
    ]),
  ];
  if (wanted.some(([, made]) => !made)) return undefined;
  return codeFor(code, {
    name: set.name,
    from: `${origin}/library`,
    takes: Object.fromEntries(
      wanted.map(([name, made]) => [name, made!.takes ?? 1]),
    ),
  });
}
