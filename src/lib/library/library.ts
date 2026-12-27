import type { MomentId } from "../../../library/moments.mjs";
import made from "./library.json";
import packs from "./library-packs.json";
import real from "./things.json";

// The sounds people download, and what the MCP link gives out. They're made by
// `pnpm build:library`, which writes library.json and things.json: never change
// those by hand.

export type SetId = string;
/** The name of a sound that every preset has. What's said of each is in there. */
export type { MomentId };

export interface Named {
  id: string;
  name: string;
  /** When it plays. */
  use: string;
  /** What people search for. */
  words: string[];
}

export interface Moment extends Named {
  /** The group it's listed in. */
  group: string;
}

export interface Made {
  /** How long it's heard. */
  ms: number;
  /** How loud it is along the way, a letter each: 0 is silent, z is loudest. */
  bars: string;
  /** How many ways it can sound, if that's more than one. */
  takes?: number;
}

export interface LibrarySet {
  id: SetId;
  name: string;
  about: string;
  /** What it goes with. */
  suits: string;
  /** The kind it's listed under. */
  kind: string;
  /** What it's like, the most fitting word first. See `feels`. */
  feels: string[];
  /** The kinds of app it goes with, the best first. See `apps`. */
  fits: string[];
  sounds: Record<string, Made>;
}

/** What the presets are made of. */
export const kinds: { id: string; name: string }[] = made.kinds;
/** The words for how a preset sounds, and what each means. */
export const feels: Record<string, string> = made.feels;
/** The kinds of app a preset can go with, and what each means. */
export const apps: Record<string, string> = made.apps;
export const groups: { id: string; name: string }[] = made.groups;
export const moments: Moment[] = made.moments;
export const sets: LibrarySet[] = made.sets;

/** The sets under each kind, in order. */
export const byKind = kinds.map(({ id, name }) => ({
  id,
  name,
  sets: sets.filter(({ kind }) => kind === id),
}));

/** Drawers, switches and paper, which sound the same whatever the preset. */
export const things: (Named & Made)[] = real.sounds;
/** Where their files are, as if they were a preset of their own. */
export const THINGS = "things";
export const thingSounds: Record<string, Made> = Object.fromEntries(
  things.map((thing) => [thing.id, thing]),
);

/** Every sound there is, however many takes it has. */
export const soundCount = sets.length * moments.length + things.length;

/** Where a sound is on this site. The first take of it has no number. */
export const fileOf = (set: SetId, sound: string, take = 1): string =>
  `/library/${set}/${sound}${take > 1 ? `-${take}` : ""}.mp3`;

/** Where all of a preset can be heard on this site. */
export const pageOf = (set: SetId): string => `/library/${set}`;

/** All of them at once, in place of one preset. */
export const ALL = "all";
/** Where all of a preset is, in one file, or all of the presets. */
export const packOf = (set: SetId): string => `/library/tonette-${set}.zip`;
/** How big that file is, as people read it. */
export function packSize(set: SetId): string {
  const sizes: Record<string, number> = packs;
  return `${sizes[set]} MB`;
}
