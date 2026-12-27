import {
  complete,
  madeFrom,
  withChanges,
  type Changes,
  type Given,
  type SoundChange,
  type WholeChange,
} from "@/lib/studio/changes";
import { isFile, type Sound } from "@/lib/sound/engine";
import { allChanges, withPreset } from "@/lib/sound/files";
import {
  applyLinks,
  applyOwn,
  asItCame,
  change,
  groupOf,
  type Family,
} from "@/lib/sound/family";
import type { Sounds } from "@/lib/sound/match";
import {
  difference,
  hasOwn,
  howItDiffers,
  partFrom,
  partSound,
  titled,
  type Parts,
} from "@/lib/studio/parts";
import { follow, pickedIn, type Picked } from "@/lib/studio/panel-presets";
import { same, type Work } from "@/lib/studio/saved";
import { movedTo, withoutPreset } from "@/lib/studio/saving";
import { applyMix, flat, type Mix } from "@/lib/sound/set";
import { originals, soundIds, type SoundId } from "@/lib/sound/sounds";
import { ORIGINAL, setNamed, setNames } from "@/lib/sound/struck/sets";
import { whole, workOf } from "@/lib/studio/whole";

// Between what someone has in the panel and what their code says: reads the
// code's `changes` into the panel, and says in the same words what's new. What
// the panel plays always comes out exactly. If the words for the whole set
// don't cover something, it's said about the sounds it's in.

type Key = keyof Sound;

/** The app's sounds without what's in `changes`. */
export const ownOf = ({ sounds }: Given) =>
  complete(originals, sounds) as Sounds;

/** Everything as the app's code has it. */
export function inPanel(given: Given): Work {
  const own = ownOf(given);
  const { sounds: named = {}, hover } = given;
  const changes = allChanges(given);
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
    const change = changes[name] as SoundChange | undefined;
    const from = change?.from;
    const sound = (all as Record<string, Sound>)[name];
    // A name can be there with nothing behind it, for now.
    if (!sound) continue;
    if (!from) parts[name] = partFrom(name, sound, all);
    else if (from === "none") parts[name] = { label: titled(name), from: null };
    else {
      const { edits, detached } = howItDiffers(all[from], sound);
      // Its own file, for when the others are files again too.
      const real = isFile(change!) ? { real: change!.real } : undefined;
      const own = real ? { ...detached, ...real } : detached;
      parts[name] = {
        label: titled(name),
        from,
        ...(edits && { edits }),
        ...(own && { detached: own }),
      };
    }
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
  const isOwn = same(own, base);
  const preset = isOwn
    ? undefined
    : [...setNames, ORIGINAL].find((name) => same(setNamed(name), base));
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

/** What there is to save: what the app gives, and what the panel has. */
export interface Saving {
  /** What the app gives `<Sounds />`. */
  given: Given;
  /** What the panel had from that. */
  was: Panel;
  now: Panel;
}

/**
 * For a preset that was picked in the panel and that the app doesn't have: what
 * it would give with that in its code, so that what's left to say is only what
 * was changed about it. The helper puts it there first, or `tonette add`.
 */
export function withPicked(saving: Saving): Saving & { preset?: Picked } {
  const { given, now } = saving;
  const preset = pickedIn(now.base);
  if (!preset || same(now.base, ownOf(given))) return saving;
  const { sounds, changes = {}, hover } = given.app ?? given;
  const next = withPreset({
    preset,
    sounds,
    changes: withoutPreset(changes),
    hover,
  });
  // What the app has besides a preset stays as it is, like a drawer.
  const under = { ...given.under, ...next.under };
  const its = { ...next, under };
  const work = inPanel(its);
  const set = applyLinks(applyMix(work.base, work.mix), work.links);
  return {
    given: its,
    was: { ...work, sounds: applyOwn(set, work) },
    now,
    preset,
  };
}

/**
 * Once the code has the preset that was picked here, the two are one: what the
 * panel has of it, and what undo goes back to, is the app's own from then on.
 */
export function arrived(given: Given): <T extends Work>(work: T) => T {
  const { app, under } = given;
  const preset = app?.preset;
  if (!preset) return (work) => work;
  const its = Object.keys(under!);
  const folder = preset.folder.replace(/\/+$/, "");
  const { parts: own = {} } = inPanel(given);
  return (work) => {
    const picked = pickedIn(work.base);
    const isIt = picked?.name === preset.name;
    const missing = its.filter((name) => !work.parts?.[name]);
    if (!isIt && !missing.length) return work;
    const parts = {
      ...Object.fromEntries(missing.map((name) => [name, own[name]])),
      ...work.parts,
    };
    return {
      ...work,
      ...(isIt && {
        base: ownOf(given),
        detached: movedTo(work.detached, picked.folder, folder),
      }),
      parts: follow(parts, isIt || !picked ? preset : picked),
    };
  };
}

/** What the code doesn't have yet. */
export function newsFor(given: Given, was: Panel, now: Panel): News {
  const own = ownOf(given);
  const { changes = {}, under = {} } = given;
  const moved = !same(
    [now.base, now.mix, now.links],
    [was.base, was.mix, was.links],
  );
  const all = moved ? wholeOf(now, own) : changes.all;
  const news: News = { sounds: {} };
  if (moved && !same(all, changes.all)) news.all = { now: all };

  const set = all ? whole(own, all) : own;
  // What the code would play with only that.
  const played = (words: Changes) =>
    withChanges({ ...own, ...set }, allChanges({ under, changes: words }));
  const there = played(changes);
  for (const id of soundIds) {
    if (same(there[id], now.sounds[id])) continue;
    const values = difference(set[id], now.sounds[id]);
    // Often it was given the sound of another one. With files it always was,
    // and where that one is says nothing to anyone.
    const isOther = isFile(values);
    const twin =
      (isOther || Object.keys(values).length > 2) &&
      soundIds.find(
        (other) =>
          other !== id &&
          !news.sounds[other]?.from &&
          !(changes[other] as SoundChange | undefined)?.from &&
          (isOther
            ? now.sounds[other].real === values.real
            : same(now.sounds[other], now.sounds[id])),
      );
    news.sounds[id] = twin
      ? { from: twin, ...difference(now.sounds[twin], now.sounds[id]) }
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
    } else if (!Object.hasOwn(there, name) || !same(there[name], sound)) {
      const its = under[name] as SoundChange | undefined;
      if (its?.from === part.from) {
        // One of the preset's, so it only has to say what's different.
        const values = difference(
          madeFrom(now.sounds[part.from], { real: its.real }),
          sound,
        );
        news.sounds[name] = Object.keys(values).length ? values : undefined;
      } else
        news.sounds[name] = {
          from: part.from,
          ...difference(now.sounds[part.from], sound),
        };
    }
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
