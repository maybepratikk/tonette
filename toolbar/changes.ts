import {
  complete,
  withChanges,
  type Changes,
  type Given,
  type SoundChange,
  type WholeChange,
} from "@/lib/changes";
import { isReal, type Sound } from "@/lib/engine";
import {
  applyLinks,
  asItCame,
  change,
  groupOf,
  type Family,
} from "@/lib/family";
import type { Sounds } from "@/lib/match";
import {
  hasOwn,
  howItDiffers,
  partFrom,
  partSound,
  titled,
  type Parts,
} from "@/lib/parts";
import { same, type Work } from "@/lib/saved";
import { applyMix, flat, type Mix } from "@/lib/set";
import { originals, soundIds, type SoundId } from "@/lib/sounds";
import { setNamed, setNames } from "@/lib/struck/sets";
import { whole, workOf } from "@/lib/whole";

// Between what someone has in the panel and what their code says: reads the
// code's `changes` into the panel, and says in the same words what's new. What
// the panel plays always comes out exactly. If the words for the whole set
// don't cover something, it's said about the sounds it's in.

type Key = keyof Sound;

/** The app's sounds without what's in `changes`. */
const ownOf = ({ sounds }: Given) => complete(originals, sounds) as Sounds;

/** Everything as the app's code has it. */
export function inPanel(given: Given): Work {
  const own = ownOf(given);
  const { sounds: named = {}, changes = {}, hover } = given;
  const { base, mix, links } = workOf(own, changes.all);
  const set = changes.all ? whole(own, changes.all) : own;
  const all = withChanges({ ...own, ...set }, changes) as Sounds;

  const edits: Work["edits"] = {};
  const detached: Work["detached"] = {};
  for (const id of soundIds) {
    const differs = howItDiffers(set[id], all[id]);
    if (differs.edits) edits[id] = differs.edits;
    if (differs.detached) detached[id] = differs.detached;
  }
  const parts: Parts = {};
  for (const name of Object.keys({ ...named, ...changes })) {
    if (name in originals || name === "all") continue;
    const from = (changes[name] as SoundChange | undefined)?.from;
    const sound = (all as Record<string, Sound>)[name];
    // A name can be there with nothing behind it, for now.
    if (!sound) continue;
    if (!from) parts[name] = partFrom(name, sound, all);
    else if (from === "none") parts[name] = { label: titled(name), from: null };
    else
      parts[name] = {
        label: titled(name),
        from,
        ...howItDiffers(all[from], sound),
      };
  }
  return {
    base,
    mix,
    links,
    edits,
    detached,
    parts: Object.keys(parts).length ? parts : undefined,
    hover: !!hover || undefined,
    pointing:
      typeof hover === "object" && Object.keys(hover).length
        ? hover
        : undefined,
  };
}

function difference(from: Sound, to: Sound): Partial<Sound> {
  const keys = (Object.keys(to) as Key[]).filter(
    (key) => from[key] !== to[key],
  );
  return {
    ...Object.fromEntries(keys.map((key) => [key, to[key]])),
    ...(isReal(from) && !to.real && { real: "none" }),
  };
}

const inHundreds = (mix: Mix) =>
  Object.fromEntries(
    Object.entries(mix)
      .filter(([, at]) => at !== 0)
      .map(([key, at]) => [key, key === "pitch" ? at : Math.round(at * 100)]),
  );

/**
 * The linked changes as sounds that the rest move along with. Any sound will
 * do that moves the others to where they are, so it's Tap when it can be.
 */
function movedWith(own: Sounds, links: Work["links"]): WholeChange["with"] {
  const set = applyLinks(own, links);
  const found: { [K in SoundId]?: Partial<Sound> } = {};
  let family: Family = { links: asItCame, edits: {}, detached: {} };
  // The ones already named first, so there are as few as can be.
  const order = () =>
    [...new Set([...Object.keys(found), "tap", ...soundIds])] as SoundId[];
  const take = (id: SoundId, key: Key, next: Family) => {
    found[id] = { ...found[id], [key]: set[id][key] };
    family = next;
  };

  for (const key of Object.keys(links.moves) as Key[])
    // One that has none of something and one that has can need one each.
    for (let round = 0, off = Infinity; round < 2 && off > 0; round++) {
      let best: { id: SoundId; next: Family; off: number } | undefined;
      for (const id of order()) {
        const next = change(own, family, id, key, set[id][key]);
        const made = applyLinks(own, next.links);
        const wrong = soundIds.filter(
          (other) => made[other][key] !== set[other][key],
        ).length;
        if (!best || wrong < best.off) best = { id, next, off: wrong };
        if (!wrong) break;
      }
      if (best!.off >= off) break;
      off = best!.off;
      take(best!.id, key, best!.next);
    }
  for (const [key, to] of Object.entries(links.swaps) as [Key, object][])
    for (const group of Object.keys(to)) {
      const id = order().find((id) => groupOf(own, id, key) === group);
      if (id) take(id, key, change(own, family, id, key, set[id][key]));
    }
  return Object.keys(found).length ? found : undefined;
}

/** What's changed about all the sounds together. */
function wholeOf(work: Work, own: Sounds): WholeChange | undefined {
  const { base, mix, links } = work;
  const preset = setNames.find((name) => same(setNamed(name), base));
  const start = preset ? base : own;
  const all: WholeChange = {
    ...(preset && { preset }),
    ...inHundreds({ ...flat, ...mix }),
  };
  const along = movedWith(applyMix(start, mix), links);
  if (along) all.with = along;
  return Object.keys(all).length ? all : undefined;
}

export interface News {
  /** What the code has to say about all sounds now. */
  all?: { now: WholeChange | undefined };
  /**
   * The same for each sound that's still off after that. Undefined is nothing
   * of its own.
   */
  sounds: Partial<Record<string, SoundChange | undefined>>;
}

export interface Panel extends Work {
  /** What it plays with all that. */
  sounds: Sounds;
}

/** What the code doesn't have yet. */
export function newsFor(given: Given, was: Panel, now: Panel): News {
  const own = ownOf(given);
  const { changes = {} } = given;
  const moved = !same(
    [now.base, now.mix, now.links],
    [was.base, was.mix, was.links],
  );
  const all = moved ? wholeOf(now, own) : changes.all;
  const news: News = { sounds: {} };
  if (moved && !same(all, changes.all)) news.all = { now: all };

  const set = all ? whole(own, all) : own;
  // What the code would play with only that.
  const played = (words: Changes) => withChanges({ ...own, ...set }, words);
  const there = played(changes);
  for (const id of soundIds) {
    if (same(there[id], now.sounds[id])) continue;
    const values = difference(set[id], now.sounds[id]);
    // Often it was given the sound of another one.
    const twin =
      Object.keys(values).length > 2 &&
      soundIds.find(
        (other) =>
          other !== id &&
          !news.sounds[other]?.from &&
          !(changes[other] as SoundChange | undefined)?.from &&
          same(now.sounds[other], now.sounds[id]),
      );
    news.sounds[id] = twin
      ? { from: twin }
      : Object.keys(values).length
        ? values
        : undefined;
  }
  for (const [name, part] of Object.entries(now.parts ?? {})) {
    if (part.where && !hasOwn(part)) continue;
    const sound = partSound(now.sounds, part);
    if (part.from === null) {
      const { from } = (changes[name] ?? {}) as SoundChange;
      if (from !== "none") news.sounds[name] = { from: "none" };
    } else if (!Object.hasOwn(there, name) || !same(there[name], sound))
      news.sounds[name] = {
        from: part.from,
        ...difference(now.sounds[part.from], sound),
      };
  }
  // One the code makes from another moves along with that one, so it needs
  // words of its own to stay where it is. That can move the next one, and two
  // that are made from each other only settle once it's all spelled out.
  for (let round = 0; round <= soundIds.length; round++) {
    const made = played(withNews(given, news));
    const off = soundIds.filter((id) => !same(made[id], now.sounds[id]));
    if (!off.length) break;
    for (const id of off) {
      const from = (changes[id] as SoundChange | undefined)?.from as SoundId;
      if (!round && from in now.sounds) {
        const values = difference(now.sounds[from], now.sounds[id]);
        news.sounds[id] = { from, ...values };
        continue;
      }
      const values = difference(set[id], now.sounds[id]);
      news.sounds[id] = Object.keys(values).length ? values : undefined;
    }
  }
  return news;
}

/** The code's `changes` once it has the news as well. */
export function withNews({ changes }: Given, { all, sounds }: News): Changes {
  // What's about all of them reads best first.
  const next: Changes = { all: undefined, ...changes, ...sounds };
  if (all) next.all = all.now;
  for (const name of Object.keys(next))
    if (next[name] === undefined) delete next[name];
  return next;
}
