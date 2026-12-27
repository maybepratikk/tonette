import { defaults, isFile, unnamed, type Sound } from "../sound/engine";
import type { SoundId } from "../sound/sounds";

// What an app's code says about its sounds, as short as the change was: "Glass,
// two semitones up, and Tap a little longer". The package works the sounds out
// from it, with the same maths as the panel. That's in `whole.ts`, which is only
// loaded for an app that changes the whole set.

export type PresetName =
  | "Wood"
  | "Glass"
  | "Bubble"
  | "Soft"
  | "Bell"
  | "Arcade"
  | "Switch"
  | "Air"
  | "Keys"
  /** The package's own sounds, for an app that has a preset of the library. */
  | "Original";

/** What's changed about all the sounds together. */
export interface WholeChange {
  /** The character they all have. */
  preset?: PresetName;
  /** Semitones up or down, from -12 to 12. */
  pitch?: number;
  /** The rest are per cent, from -100 to 100. */
  length?: number;
  loudness?: number;
  brightness?: number;
  room?: number;
  /** Settings of one sound that the others move along with. */
  with?: { [K in SoundId]?: Partial<Sound> };
}

/** What's changed about one sound, or a sound of the app's own. */
export type SoundChange = Partial<Sound> & {
  /** The sound it starts from. None is silent. */
  from?: SoundId | "none";
};

export type Changes = { all?: WholeChange } & {
  [K in SoundId]?: SoundChange;
} & { [name: string]: SoundChange | WholeChange | undefined };

/**
 * A preset of the library, as `tonette add` puts it in an app: files, and how
 * many takes there are of each.
 */
export interface FilePreset {
  name: string;
  /** Where the app serves them, like "/sounds/upright". */
  folder: string;
  /** By the name of the sound: `click` is click.mp3, click-2.mp3, click-3.mp3. */
  takes: { [name: string]: number };
}

/** What an app gives `<Sounds />`. */
export interface Given {
  /** Files in place of the package's own sounds. */
  preset?: FilePreset;
  sounds?: Record<string, Partial<Sound> | undefined>;
  /** The preset's name, once its files are in `sounds`. */
  name?: string;
  /** What the preset has besides those, before the app's changes. */
  under?: Changes;
  /** The same as the app gave it, once there's a preset in it. */
  app?: Given;
  changes?: Changes;
  /** Whether pointing at a button or a link sounds. */
  hover?: Hover;
}

/**
 * Whether pointing at something sounds, or that it does but for these: things
 * by the sound they play, as in `{ tap: false }`.
 */
export type Hover = boolean | { [name: string]: boolean };

/** The same for what the panel has: whether it's on, and what differs. */
export const hoverFrom = ({
  hover,
  pointing,
}: {
  hover?: boolean;
  pointing?: { [name: string]: boolean };
}): Hover =>
  !!hover && (pointing && Object.keys(pointing).length ? pointing : true);

/**
 * A sound made from another. One that's a file is only that while the other is
 * one too, so that an app that goes from files to Glass is Glass all over.
 */
export function madeFrom(start: Sound, values: Partial<Sound>): Sound {
  const sound = { ...start, ...values };
  if (isFile(values) && !isFile(start)) {
    if (start.real) sound.real = start.real;
    else delete sound.real;
  }
  return unnamed(sound);
}

/** Makes no sound at all. */
export const silence: Sound = { ...defaults, volume: 0 };

/** These sounds with what's changed about single ones. */
export function withChanges(
  set: Record<string, Sound>,
  changes: Changes = {},
): Record<string, Sound> {
  const make = (name: string, asked: string[]): Sound => {
    const change = name === "all" ? undefined : changes[name];
    const own = Object.hasOwn(set, name) ? set[name] : undefined;
    if (!change) return own ?? set.tap;
    const { from, ...values } = change as SoundChange;
    const start =
      from === "none"
        ? silence
        : from && !asked.includes(from)
          ? make(from, [...asked, name])
          : (own ?? set.tap);
    return madeFrom(start, values);
  };
  const names = Object.keys({ ...set, ...changes });
  return Object.fromEntries(
    names
      .filter((name) => name !== "all")
      .map((name) => [name, make(name, [])]),
  );
}

/** Sounds as an app has them, with the defaults for what they leave out. */
export function complete(
  originals: Record<string, Sound>,
  sounds: Given["sounds"] = {},
): Record<string, Sound> {
  const all = { ...originals };
  for (const [name, sound] of Object.entries(sounds))
    if (sound) all[name] = { ...defaults, ...sound };
  return all;
}
