import type { WholeChange } from "./changes";
import type { Sound } from "./engine";
import { applyLinks, asItCame, change, type Family } from "./family";
import type { Sounds } from "./match";
import type { Work } from "./saved";
import { applyMix, flat, setFrom, type Mix } from "./set";
import { presets, type SoundId } from "./sounds";

// Works out all the sounds from what an app's code says about them together.
// People's apps depend on what comes out: the same words must always give the
// same sounds. `package/pinned.json` has them, and the build compares.

const between = (value: number, most: number) =>
  Math.min(Math.max(Math.round(value) || 0, -most), most);

/** The sliders for all sounds, from semitones and per cent. */
const mixOf = ({
  pitch = 0,
  length = 0,
  loudness = 0,
  brightness = 0,
  room = 0,
}: WholeChange): Mix => ({
  pitch: between(pitch, 12),
  length: between(length, 100) / 100,
  loudness: between(loudness, 100) / 100,
  brightness: between(brightness, 100) / 100,
  room: between(room, 100) / 100,
});

/** The same work as in the panel, from sounds without it. */
export function workOf(
  own: Sounds,
  all: WholeChange = {},
): Pick<Work, "base" | "mix" | "links"> {
  const preset = presets.find(({ name }) => name === all.preset);
  const base = preset ? setFrom(preset.sound) : own;
  const mix = { ...flat, ...mixOf(all) };
  let family: Family = { links: asItCame, edits: {}, detached: {} };
  if (all.with) {
    const mixed = applyMix(base, mix);
    for (const [id, values] of Object.entries(all.with))
      for (const [key, value] of Object.entries(values ?? {}))
        family = change(
          mixed,
          family,
          id as SoundId,
          key as keyof Sound,
          value,
        );
  }
  return { base, mix, links: family.links };
}

/** All the sounds with it. */
export function whole(own: Sounds, all: WholeChange): Sounds {
  const { base, mix, links } = workOf(own, all);
  return applyLinks(applyMix(base, mix), links);
}
