import { moments, sets, things } from "./library";
import { calledFor, knownAs, saidFor } from "./library-ideas";
import { SMALL, stem } from "./library-stem";
import { suggest, type Wish } from "./library-suggest";
import { saidOf, thingsSaidOf, type Said } from "./library-words";

// The library's search, for the page and for agents. It runs where it's asked,
// in about a millisecond, and nothing that's typed is sent anywhere. People say
// what happens in their own words, so it reads those the way they're meant:
// endings, typing mistakes and words written together don't matter, small words
// are left out, and “didn't save” is a failure though it has “save” in it.

/** What a search found, the best first. */
export interface Hit {
  /** One of the moments, or a real thing. */
  id: string;
  points: number;
}

// ---- Words -----------------------------------------------------------------

const split = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    // “Didn't” says that it wasn't, however it's typed.
    .replace(/@(?=\W|d\b|$)|@(?=[a-z])/g, " mention ")
    .replace(/n[’'`´]t\b/g, " not")
    .replace(
      /\b(did|does|do|is|was|are|were|would|could|should|has|have|had)nt\b/g,
      "$1 not",
    )
    .replace(/\b(can not|cannot|cant|wont|unable to)\b/g, " cannot ")
    .replace(/[’'`´]s\b/g, "")
    .replace(/[’'`´]/g, "")
    .match(/[\p{L}\d]+/gu) ?? [];

const set = (words: string) => new Set(words.split(" "));
/** Where it happens, which says little by itself. */
const PLACES = set(
  "app button item file page screen form website site web window list data project document text element object icon image box field area section content new thing account profile post row panel view bar component mobile phone desktop browser ios android",
);
/** They only mean something next to another word. */
const PARTS = set(
  "up down on off in out over back away through together apart not no go into under again all",
);

/** Which words a preset's own description would be asked for with. */
const ABOUTS = sets.flatMap(({ name, about, suits }) =>
  split(`${name} ${about} ${suits}`),
);

const APPS =
  "app apps application website site web platform saas software startup tool product company business brand game games store shop community portal dashboard clone agency service extension plugin portfolio blog marketplace";
const MAYBES =
  "timer reminder tracker planner board journal diary machine controller calculator player recorder editor calendar guide chat messenger video trailer manager helper assistant bot booking monitor simulator scoreboard maker generator system browser network newsletter quiz puzzle book log finder builder reader companion coach organizer notebook flashcards";
/** Words there are, so that they aren't taken for a mistake. */
const PLAIN =
  "after before between behind because first last some many more most much other same such than then both each every few lot day week month year time home house work world life hand part place small large great little own old young long high different early next again still even back well also only over under while during without within along against among around";

interface Term {
  /** Which sound, by its place in `all`. */
  of: number;
  words: string[];
  /** How much it says, before how rare its words are. */
  worth: number;
  isStrong: boolean;
}

const said: Record<string, Said> = { ...saidOf, ...thingsSaidOf };
const all = [...moments, ...things];
const FIRST_THING = moments.length;
const placeOf = new Map(all.map(({ id }, i) => [id, i]));

/** Every word that's written as one, to put “drop down” together. */
const joined = new Set<string>();
const together = (words: string[]) => {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    // “Logged out” is the same as “logout”.
    const both = [words[i], stem(words[i])]
      .map((word) => word + (words[i + 1] ?? ""))
      .find((word) => joined.has(word));
    if (i + 1 < words.length && both) {
      out.push(both);
      i++;
    } else out.push(words[i]);
  }
  return out;
};

/** The words that matter, as stems. */
const meant = (text: string) =>
  together(split(text))
    .filter((word) => !SMALL.has(word))
    .map(stem);

const terms: Term[] = [];
/** The raw words of all terms, for a word that's still being typed. */
const spelled = new Map<string, string>();
/** Stems that any part of the search knows. */
const known = new Set<string>();
const strongIn = new Map<string, Set<number>>();

(() => {
  const lists = all.flatMap(({ id }) => said[id] ?? []);
  for (const list of lists)
    for (const term of (list ?? "").split(", "))
      if (/^\p{L}{5,}$/u.test(term)) joined.add(term);
  joined.add("8bit").add("16bit");
  const learn = (text: string) => {
    for (const word of split(text)) {
      known.add(stem(word));
      if (word.length > 2 && !SMALL.has(word)) spelled.set(word, stem(word));
    }
  };
  all.forEach(({ id, name }, of) => {
    const [is, helps = ""] = said[id];
    const isThing = of >= FIRST_THING;
    const put = (list: string, isStrong: boolean, isName = false) =>
      list.split(", ").forEach((term, i, { length }) => {
        learn(term);
        const words = meant(term);
        if (!words.length) return;
        // “Back” by itself is only the one that's called that.
        if (!isName && words.every((word) => PARTS.has(word))) return;
        // What's named first is the most like it.
        const first = isThing ? 1 : 1 - (0.3 * i) / length;
        terms.push({
          of,
          words,
          isStrong,
          worth: (isStrong ? 4 : 1.5) * first,
        });
        if (isStrong && words.length === 1)
          (
            strongIn.get(words[0]) ??
            strongIn.set(words[0], new Set()).get(words[0])!
          ).add(of);
      });
    if (!isThing) put(name.toLowerCase(), true, true);
    put(is, true);
    put(helps, false);
  });
  for (const words of [
    ...Object.values(calledFor),
    ...Object.values(saidFor),
    ...Object.values(knownAs),
    ...ABOUTS,
    ...SMALL,
    ...PLACES,
    ...PARTS,
    APPS,
    MAYBES,
    PLAIN,
  ])
    learn(words);
})();

/** How many letters have to change, with two that changed places as one. */
function changes(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      row[j] = Math.min(
        last[j] + 1,
        row[j - 1] + 1,
        last[j - 1] + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = last;
    last = row;
  }
  return last[b.length];
}

/** The word that was meant by one that isn't any, or nothing. */
function corrected(word: string): string | undefined {
  if (word.length < 4 || /\d/.test(word)) return undefined;
  const most = word.length > 7 ? 2 : 1;
  let best: string | undefined;
  let least = most + 1;
  for (const other of spelled.keys()) {
    if (other.length < 3) continue;
    // Few get the first letter wrong.
    if (other[0] !== word[0] && (word.length < 6 || other[0] !== word[1]))
      continue;
    const many = changes(word, other, most) + (other[0] === word[0] ? 0 : 0.5);
    if (many < least) [best, least] = [other, many];
  }
  return best;
}

/** “Addtocart”, taken apart into words there are. */
function apart(word: string): string[] | undefined {
  if (word.length < 6) return undefined;
  const isWord = (part: string) =>
    spelled.has(part) || SMALL.has(part) || PARTS.has(part);
  for (let i = word.length - 2; i > 1; i--) {
    const [one, rest] = [word.slice(0, i), word.slice(i)];
    if (!isWord(one)) continue;
    if (isWord(rest) && (one.length > 2 || rest.length > 3)) return [one, rest];
    for (let j = 2; j < rest.length - 2; j++)
      if (isWord(rest.slice(0, j)) && isWord(rest.slice(j)))
        return [one, rest.slice(0, j), rest.slice(j)];
  }
  return undefined;
}

interface Token {
  /** As it was typed. */
  raw: string;
  /** As a word that there is. */
  word: string;
  stem: string;
  /** It says something by itself. */
  isMain: boolean;
  /** The stems it stands for, and how surely. */
  is: Map<string, number>;
}

/** Someone's words, put right. `isTyping` has the last one unfinished. */
function readAll(text: string, isTyping = false): Token[] {
  const words = together(split(text)).flatMap((word) => {
    if (known.has(stem(word)) || SMALL.has(word)) return [word];
    return apart(word) ?? [word];
  });
  return together(words).flatMap((raw, i, { length }) => {
    if (raw === "like" && length > 2) return [];
    if (SMALL.has(raw) && length > 1) return [];
    let word = raw;
    const is = new Map<string, number>();
    const own = stem(raw);
    if (known.has(own)) is.set(own, 1);
    else {
      // “Connectivity” is close enough to “connect”.
      for (const other of known)
        if (
          other.length > 3 &&
          own.length > 3 &&
          Math.abs(other.length - own.length) < 5 &&
          (other.length > 4 || own.length < 7) &&
          (own.startsWith(other) || other.startsWith(own))
        )
          is.set(other, 0.85);
      if (!is.size) {
        const right = corrected(raw);
        if (right) {
          word = right;
          is.set(stem(right), 0.8);
        }
      }
    }
    if (isTyping && i === length - 1 && raw.length > 1)
      for (const [other, its] of spelled)
        if (other.startsWith(raw) && !is.has(its)) is.set(its, 0.6);
    return [
      {
        raw,
        word,
        stem: is.has(own) ? own : ([...is.keys()][0] ?? own),
        isMain: !PLACES.has(word) && !PLACES.has(stem(word)) && !PARTS.has(raw),
        is,
      },
    ];
  });
}

// ---- What went wrong ---------------------------------------------------------

/** What plays when something doesn't work, where most are for when it does. */
const BAD = set("error declined refuse not-verified not-found");
/** They're the same whether it worked or not. */
const EITHER = set(
  "warning info stop undo close back call-end leave toggle-off mic-off uncheck delete backspace refresh pause record-stop time-up collapse step-down",
);
/** What didn't work is in the words for when it does: a face that isn't known. */
const TURNED: Record<string, string[]> = {
  declined: ["paid"],
  refuse: ["drop", "snap", "swap"],
  "not-verified": ["verified", "unlock"],
  "not-found": ["found"],
};
const NOT = set("not no cannot never without nothing none");
const FAILED = new Set(
  "fail wrong invalid incorrect reject refuse decline deny denied unable crash broken error mistake bad"
    .split(" ")
    .map(stem),
);

const list = (lists: Record<string, string>) =>
  new Set(Object.values(lists).flatMap((words) => words.split(" ")));
const KINDS = list(calledFor);
const FEELS = list(saidFor);
const isOne = (word: string, of: Set<string>) =>
  of.has(word) ||
  [...of].some(
    (one) =>
      one.length > 3 && word.length - one.length < 4 && word.startsWith(one),
  );

const isBad = ({ word, stem }: Token) => NOT.has(word) || FAILED.has(stem);

/** They're said of a sound, and of what went wrong as well. */
const HAPPENS = /^(secure|clear|real|fast|strong|trust|reliab|low|old)/;

/** What's left when it's said what it isn't: “without deleting” deletes nothing. */
function read(text: string, isTyping = false): Token[] {
  const tokens = readAll(text, isTyping);
  const gone = new Set<number>();
  tokens.forEach(({ word }, i) => {
    if (!NOT.has(word)) return;
    const next = [i + 1, i + 2].find((at) => tokens[at]?.isMain);
    if (next === undefined) return;
    // And “not a problem” is none.
    if (
      word === "without" ||
      FAILED.has(tokens[next].stem) ||
      // “Not too playful” is how it should sound.
      (isOne(tokens[next].word, FEELS) && !HAPPENS.test(tokens[next].word))
    )
      [i, next].forEach((at) => gone.add(at));
  });
  return tokens.filter((_, i) => !gone.has(i));
}

/** Someone else wrote, so it's one that comes in. */
const INCOMING =
  /\b(friend|someone|somebody|colleague|teammate|coworker|contact|they|he|she|other person|another user|customer)s? (just |has |have )?(repl|sen[dt]|messag|text|writ|wrote|answer)|\b(repl\w+|sen[dt]s?|messag\w+|text\w*|writ\w+|wrote) (to )?me\b/;

// ---- Finding sounds ------------------------------------------------------------

interface Found extends Hit {
  /** The words it was found by. */
  by: Set<number>;
  /** Those of them that are one name together. */
  together: Set<number>;
}

function find(tokens: Token[]): Found[] {
  const stems = tokens.map((token) => token.is);
  const isWrong = tokens.some(isBad);
  /** Where the words of a term are, and how good a match that is. */
  const match = ({ words }: Term) => {
    const at: number[] = [];
    let sure = 1;
    for (const word of words) {
      let best = -1;
      let much = 0;
      stems.forEach((is, i) => {
        const now = is.get(word) ?? 0;
        // The nearest to the one before, if it's there twice.
        const isNearer =
          now === much &&
          best >= 0 &&
          at.length > 0 &&
          Math.abs(i - at.at(-1)! - 1) < Math.abs(best - at.at(-1)! - 1);
        if (!at.includes(i) && now && (now > much || isNearer))
          [best, much] = [i, now];
      });
      if (best < 0) return undefined;
      at.push(best);
      sure *= much;
    }
    const [from, to] = [Math.min(...at), Math.max(...at)];
    // “Log in” is only that when it's said in one go.
    const isTight = words.length > 1 && words.some((word) => PARTS.has(word));
    if (to - from > words.length + (isTight ? 0 : 2)) return undefined;
    const isInOrder = at.every((place, i) => !i || place > at[i - 1]);
    return {
      at,
      sure:
        sure *
        (isInOrder ? 1 : 0.88) *
        (1 - 0.14 * (to - from + 1 - words.length)),
    };
  };
  const matches = all.map(
    () => [] as { points: number; at: number[]; isStrong: boolean }[],
  );
  for (const term of terms) {
    const place = match(term);
    if (!place) continue;
    const { words, of, isStrong, worth } = term;
    // A word that many have says less.
    const many = words.length === 1 ? (strongIn.get(words[0])?.size ?? 1) : 1;
    const isPlace =
      words.length === 1 && place.at.every((i) => !tokens[i].isMain);
    matches[of].push({
      at: place.at,
      isStrong,
      points:
        (worth *
          place.sure *
          (1 + 0.55 * (words.length - 1)) *
          (isPlace ? 0.45 : 1)) /
        (1 + 0.06 * (many - 1)),
    });
  }
  const total = tokens.reduce((sum, { isMain }) => sum + (isMain ? 1 : 0.3), 0);
  const found = matches.map((some, of) => {
    const by = new Set<number>();
    const together = new Set<number>();
    let points = 0;
    let isIt = false;
    // The things need their name, and the rest says which one of theirs.
    for (const one of some.sort(
      (a, b) =>
        (of < FIRST_THING ? 0 : Number(b.isStrong) - Number(a.isStrong)) ||
        b.points - a.points,
    )) {
      const isNew = one.at.some((i) => !by.has(i));
      // “Cross out” is the pencil, and which of its sounds as well.
      const isWhich = of >= FIRST_THING && !one.isStrong;
      if (!isNew && !isWhich) continue;
      if (one.isStrong && one.at.length > 1)
        one.at.forEach((i) => together.add(i));
      points += one.at.every((i) => !by.has(i))
        ? one.points
        : one.points * 0.35;
      isIt ||= one.isStrong;
      one.at.forEach((i) => by.add(i));
    }
    const covered = [...by].reduce(
      (sum, i) => sum + (tokens[i].isMain ? 1 : 0.3),
      0,
    );
    if (points && total) points += (3 * covered) / total;
    if (!isIt) points *= of < FIRST_THING ? 0.55 : 0;
    return { id: all[of].id, points, by, together };
  });
  if (isWrong) {
    for (const [id, from] of Object.entries(TURNED)) {
      const one = found[placeOf.get(id)!];
      for (const other of from.map((id) => found[placeOf.get(id)!]))
        if (other.points * 0.9 > one.points)
          Object.assign(one, { points: other.points * 0.9, by: other.by });
    }
    for (const [of, one] of found.entries()) {
      if (one.id === "error") one.points += 4.5;
      else if (BAD.has(one.id)) one.points += one.points > 3 ? 4.2 : 0;
      else if (of < FIRST_THING && !EITHER.has(one.id)) one.points *= 0.5;
      else if (of >= FIRST_THING && !/stuck|end|fall/.test(one.id))
        one.points *= 0.6;
    }
  }
  const best = Math.max(
    ...found.slice(0, FIRST_THING).map((one) => one.points),
  );
  const top = found.find((one) => one.points === best)!;
  // In “page not found” there's no page to turn.
  for (const one of found.slice(FIRST_THING))
    if (
      one.points &&
      top.by.size > one.by.size &&
      [...one.by].every((i) => top.by.has(i))
    )
      one.points *= 0.5;
  return found.filter(({ points }) => points > 0);
}

// ---- An app, or a sound --------------------------------------------------------

/** What an app is called, whatever it's for. */
const APP = set(APPS);
/** What it can be called too, with something before it that says which kind. */
const MAYBE = set(MAYBES);
/** Before these it's one that's there already, and something's done with it. */
const DONE =
  /^(the|this|that|when|open|opens|opening|close|closes|closing|delete|deletes|deleting|update|updating|install|installing|uninstall|launch|launching|remove|download|downloading|exit|quit|start|starting|set|new)$/;
const FOR =
  /^(for|to|that|where|which|with|about|like|in|of|called|and|or|but)$/;
/** “On the kanban board” is where something happens. */
const WHERE =
  /\b(in|on|from|into|inside|to|of|at) (a|an|the|my|our|your|this|their)( \p{L}+){0,2}$/u;
/** How it sounds, and not what happens. */
const STYLE =
  /\b(vibes?|feel|feeling|style|mood|aesthetics?|melody|melodies|tunes?|timbre|texture|genre|sounding|soundtrack)\b/i;

/** “A chat app” or “a planner for couples”, and not “delete the app”. */
function namesAnApp(text: string, together: Set<string>) {
  return text.split(/[,.;:!?()\n–—]+/).some((part) => {
    const words = split(part);
    // Something in an app that didn't work is what happens there.
    if (words.some((word) => NOT.has(word) || FAILED.has(stem(word))))
      return false;
    return words.some((word, i) => {
      const isMaybe = MAYBE.has(word);
      if (!APP.has(word) && !isMaybe) return false;
      const before = words[i - 1] as string | undefined;
      const after = words[i + 1] as string | undefined;
      if (after && !FOR.test(after)) return false;
      if (before && DONE.test(before)) return false;
      if (WHERE.test(words.slice(0, i).join(" "))) return false;
      if (!isMaybe) return !!before || !!after;
      // Two words that are a sound together, like a kitchen timer.
      if (together.has(word)) return false;
      const isFor = !!after && /^(for|to|that|with)$/.test(after);
      if (!before || /^(an?|my|our)$/.test(before)) return isFor;
      // “Play video” is something that's done.
      const says = (one: string) => isOne(one, KINDS) || isOne(one, FEELS);
      return words.slice(0, i).some(says) || !strongIn.has(stem(before));
    });
  });
}

/** Which presets suit an app, with the mistakes in its description put right. */
export function suggestFor(wish: Wish) {
  const right = new Map(readAll(wish.app).map(({ raw, word }) => [raw, word]));
  const app = together(split(wish.app))
    .map((raw) => right.get(raw) ?? raw)
    .join(" ");
  return suggest({ ...wish, app });
}

export interface Understood {
  /** What fits the words, the best first. */
  sounds: Hit[];
  /** Presets that suit the app or the style. */
  fits?: ReturnType<typeof suggest>;
  /** Which of the two the words are about. */
  first: "sound" | "app" | "none";
}

/** What someone's after: a sound by what happens, or presets by their app. */
export function understand(text: string, isTyping = false): Understood {
  const tokens = read(text, isTyping);
  const fits = suggestFor({ app: text });
  const isStyle = fits.isClear || fits.isNamed;
  if (!tokens.length)
    return isStyle
      ? { sounds: [], fits, first: "app" }
      : { sounds: [], first: "none" };
  const found = find(tokens);
  if (INCOMING.test(text.toLowerCase()))
    for (const one of found) if (one.id === "receive") one.points += 4;
  found.sort((a, b) => b.points - a.points);
  const top = found[0];
  // “No melody” is how it should sound, and nothing that failed.
  const isHow = STYLE.test(text) && isStyle && !top?.together.size;
  const isWrong = !isHow && tokens.some(isBad);
  const by = [...(top?.by ?? [])].map((i) => tokens[i]);
  const says = ({ word }: Token) => isOne(word, KINDS) || isOne(word, FEELS);
  const named = new Set([...(top?.together ?? [])].map((i) => tokens[i].word));
  const main = tokens.filter(({ isMain }) => isMain);
  const isApp =
    isHow ||
    namesAnApp(text, named) ||
    // “Food delivery”: nothing but what an app is about.
    (!isWrong &&
      !named.size &&
      main.filter(({ word }) => isOne(word, KINDS)).length > 1 &&
      main.filter((token) => !says(token)).length < 2 &&
      (/ for /.test(text) ||
        !main.some((token) => !says(token) && strongIn.has(token.stem))));
  // Something that's only near is better than nothing, and less than an app.
  const isSound = !!top && top.points >= (isApp || fits.isClear ? 3.6 : 2.2);
  const sounds = isSound
    ? found
        .filter(
          ({ points }) =>
            points >= Math.max(Math.min(3, top.points), top.points * 0.5),
        )
        .map(({ id, points }) => ({ id, points }))
    : [];

  if (!isSound)
    return isStyle || isApp
      ? { sounds, fits, first: "app" }
      : { sounds, first: "none" };
  if (isApp && isStyle) return { sounds, fits, first: "app" };
  const isMore = tokens.some((token) => !by.includes(token) && says(token));
  return {
    sounds,
    fits: isStyle && !isWrong && (isMore || fits.isNamed) ? fits : undefined,
    first: "sound",
  };
}
