import {
  calledFor,
  ideasFor,
  knownAs,
  saidFor,
  USUAL,
  type Ideas,
} from "./library-ideas";
import { SMALL, stem } from "./library-stem";
import { apps, feels, sets, type LibrarySet } from "./library";

// Which presets go with an app, from what someone says about it. An agent
// understands people better than a list of words does, so it can say in our own
// words what was meant (`feels`, `avoid`, `kind`). What it leaves out is taken
// from the description.

export interface Wish {
  /** The app and how it should sound, as someone said it. */
  app: string;
  feels?: string[];
  avoid?: string[];
  kind?: string;
  /** Ones that were turned down. */
  not?: string[];
}

export interface Option {
  set: LibrarySet;
  /** What it has of what was asked for. */
  has: string[];
  /** The kinds of app it's made for, of those it is. */
  fits: string[];
  /** It isn't close to what was asked, and there to compare with. */
  isOther: boolean;
}

const wordsIn = (text: string) =>
  text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
/** One of them, or with an ending: a bookmark isn't a book. */
const starts = (word: string, all: string) =>
  all
    .split(" ")
    .some(
      (one) =>
        word === one ||
        (one.length > 3 &&
          word.length - one.length < 4 &&
          word.startsWith(one)),
    );
/** The words of any kind of app, as a booking is something else than a book. */
const called = new Set(Object.values(calledFor).join(" ").split(" "));
const calls = (word: string, all: string) =>
  called.has(word)
    ? all.split(" ").includes(word)
    : starts(word, all) ||
      all.split(" ").some((one) => stem(one) === stem(word));

const NOT = /^(not|no|never|without|less|avoid|isn|don|nothing)$/;
/** Whoever doesn't want this wants it quiet. */
const LOUD =
  /^(loud|nois|annoy|distract|startl|harsh|intrusiv|jarring|aggressiv|alarming)/;
/** What's said about the sound, and what it shouldn't be. */
export function heardIn(text: string) {
  // A shopping list isn't a shop.
  const words = wordsIn(text.replace(/\bshopping(?=\s+lists?\b)/gi, ""));
  const wanted = new Set<string>();
  const unwanted = new Set<string>();
  words.forEach((word, i) => {
    // As in “not too playful”.
    const isNot = words.slice(Math.max(0, i - 3), i).some((w) => NOT.test(w));
    for (const [feel, said] of Object.entries(saidFor))
      if (starts(word, said)) (isNot ? unwanted : wanted).add(feel);
    if (isNot && LOUD.test(word)) wanted.add("quiet");
  });
  // “A designer portfolio for painters” is a portfolio before all else.
  const end = words.findIndex(
    (word, i) => i && /^(for|to|that|with|in)$/.test(word),
  );
  const head = words
    .slice(0, end < 0 ? undefined : end)
    .findLast((word) => called.has(word));
  const kinds = Object.entries(calledFor)
    .map(([kind, called]) => ({
      kind,
      many:
        words.filter((word) => calls(word, called)).length +
        (head && calls(head, called) ? 0.5 : 0),
    }))
    .filter(({ many }) => many)
    .sort((a, b) => b.many - a.many);
  return {
    feels: [...wanted].filter((feel) => !unwanted.has(feel)),
    avoid: [...unwanted],
    /** An app can be two, like a shop for coffee. */
    kinds: kinds.slice(0, 2).map(({ kind }) => kind),
  };
}

/** How much of something there is, by how early it's named: 1, then less. */
const share = (list: string[], word: string) => {
  const at = list.indexOf(word);
  return at < 0 ? 0 : 1 - at * 0.15;
};
/** What an app is called says nothing about a preset. */
const APP = new Set(
  "app apps web site website like shop store company business page thing startup".split(
    " ",
  ),
);

/** How many of these words are in there: a watch is in Watchmaker too. */
const inIt = (text: string, named: string[]) =>
  named.filter((word) =>
    wordsIn(text).some(
      (one) =>
        one === word ||
        stem(one) === stem(word) ||
        (word.length > 3 && one.startsWith(word)),
    ),
  ).length;

export function suggest(wish: Wish, count = 4) {
  const heard = heardIn(wish.app);
  const wanted = wish.feels?.length ? wish.feels : heard.feels;
  const avoid = wish.avoid?.length ? wish.avoid : heard.avoid;
  const [kind, second] = [
    ...new Set([...(wish.kind ? [wish.kind] : []), ...heard.kinds]),
  ];
  const named = wordsIn(wish.app).filter(
    (w) => w.length > 2 && !SMALL.has(w) && !APP.has(w),
  );
  const all = sets
    .filter(({ id }) => !wish.not?.includes(id))
    .map((set) => {
      const own = inIt(
        `${set.name} ${set.about} ${knownAs[set.id] ?? ""}`,
        named,
      );
      const points =
        wanted.reduce(
          (sum, feel, i) => sum + 3 * share(set.feels, feel) * (1 - i * 0.12),
          0,
        ) -
        avoid.reduce((sum, feel) => sum + 4 * share(set.feels, feel), 0) +
        (kind ? 2.5 * share(set.fits, kind) : 0) +
        (second ? 1.5 * share(set.fits, second) : 0) +
        // “Like a piano” is what it's made of, and as clear as it gets.
        Math.min(6, 3 * own) +
        Math.min(2, inIt(set.suits, named));
      return { set, points, own };
    })
    .sort((a, b) => b.points - a.points);
  const picked: typeof all = [];
  const left = [...all];
  /** How much two presets are the same to choose between. */
  const alike = (a: LibrarySet, b: LibrarySet) =>
    (a.kind === b.kind ? 0.8 : 0) +
    0.5 * a.feels.filter((feel) => b.feels.includes(feel)).length;
  while (picked.length < count - 1 && left.length) {
    const worth = (one: (typeof all)[number]) =>
      one.points -
      0.6 * Math.max(0, ...picked.map(({ set }) => alike(set, one.set)));
    left.sort((a, b) => worth(b) - worth(a));
    picked.push(left.shift()!);
  }
  // One that nobody asked for, as people know what they want when they hear it.
  // It still has to have something of it.
  const least = (picked.at(-1)?.points ?? 0) / 2;
  const other = left
    .filter(({ points }) => points > 0 && points >= least)
    .sort((a, b) => {
      const far = ({ set }: typeof a) =>
        Math.max(...picked.map((one) => alike(set, one.set)));
      return far(a) - far(b) || b.points - a.points;
    })[0];
  if (other) picked.push(other);
  else if (left.length) picked.push(left[0]);
  const options: Option[] = picked.map(({ set }, i) => ({
    set,
    has: wanted.filter((feel) => set.feels.includes(feel)),
    fits: [kind, second].filter((one) => one && set.fits.includes(one)),
    isOther: i === count - 1,
  }));
  return {
    options,
    wanted,
    avoid,
    kind,
    /** Whether they said how it should sound, or what it's for. */
    isClear: !!(wanted.length || avoid.length || kind),
    /** Whether a preset is made of what they named, like a piano. */
    isNamed: all.some(({ own }) => own),
  };
}

/** Those that someone who likes this one would like too, the closest first. */
export function near(id: string, count: number): LibrarySet[] {
  const one = sets.find((set) => set.id === id)!;
  const both = (own: string[], others: string[]) =>
    own.reduce((sum, word) => sum + share(own, word) * share(others, word), 0);
  const points = ({ feels, fits }: LibrarySet) =>
    2 * both(one.feels, feels) + both(one.fits, fits);
  return sets
    .filter((set) => set !== one)
    .sort((a, b) => points(b) - points(a))
    .slice(0, count);
}

/** The sounds an app of this kind has a use for, and ideas for them. */
export function ideas(kind?: string): Ideas {
  const own = kind ? ideasFor[kind] : undefined;
  return {
    moments: [...new Set([...USUAL, ...(own?.moments ?? ["notify", "copy"])])],
    things: own?.things ?? [],
    ideas: own?.ideas ?? [],
  };
}

export const feelIds = Object.keys(feels);
export const appIds = Object.keys(apps);
