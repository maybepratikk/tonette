import type { Part } from "@/lib/studio/parts";
import { soundGroups } from "@/lib/sound/about";
import type { SoundId } from "@/lib/sound/sounds";

// What to suggest for something that's picked, by what it is, what it plays and
// the words on it. What each sound means is in `src/lib/sound/about.ts`.

/** The sounds that go well with something, for the short list. */
const SUITS: Record<string, SoundId[]> = {
  switch: ["toggle", "check", "tap", "select", "tick", "unlock"],
  checkbox: ["check", "toggle", "select", "tap", "tick", "accept"],
  slider: ["tick", "step", "select", "rate", "digit", "progress"],
  field: ["type", "tick", "digit", "tap", "select", "copy"],
  dialog: ["dialog", "open", "expand", "swipe", "tap", "notify"],
  open: ["open", "expand", "dialog", "tap", "select", "swipe"],
  expand: ["expand", "open", "swipe", "tap", "select", "tick"],
  choice: ["select", "tick", "tap", "step", "swipe", "digit"],
  press: ["tap", "select", "tick", "add", "like", "delete"],
  good: ["success", "accept", "complete", "copy", "check", "send"],
  bad: ["failure", "error", "warning", "info", "disconnect", "stop"],
};
const CHOICES = ["radio", "tab", "option", "select", "tree item", "combobox"];

/** What to choose from first, for this kind of thing. */
export function suiting(
  word: string | undefined,
  plays: SoundId,
  on?: { part: Part },
  call?: string,
): SoundId[] {
  if (call) {
    const like = on?.part.before?.from ?? plays;
    const own = [SUITS.good, SUITS.bad].find((some) => some.includes(like));
    const group = soundGroups.find(({ sounds }) => sounds.includes(like));
    return own ?? [...new Set([like, ...(group?.sounds ?? [])])];
  }
  const usual = on ? on.part.before?.from : plays;
  return (
    SUITS[word ?? ""] ??
    (usual && SUITS[usual]) ??
    SUITS[CHOICES.includes(word ?? "") ? "choice" : "press"]
  );
}

/** What the words on it often mean. */
const MEANS: [SoundId, RegExp][] = [
  ["copy", /\bcop(y|ied)\b/i],
  ["success", /\b(save|submit|update|confirm)\b/i],
  ["send", /\b(send|share|post|publish|invite)\b/i],
  ["add", /\b(add|create|new)\b/i],
  ["delete", /\b(delete|remove|trash|clear)\b/i],
  ["undo", /\b(undo|restore|revert)\b/i],
  ["like", /\b(like|love|fav|star)/i],
];

/** What to ask first about this one. The likely ones are at the top. */
export function mayDo(text: string): SoundId[] {
  const likely = MEANS.filter(([, words]) => words.test(text));
  return [
    ...new Set<SoundId>([
      "tap",
      ...likely.map(([id]) => id),
      "copy",
      "success",
      "delete",
      "like",
      "open",
    ]),
  ].slice(0, 7);
}
