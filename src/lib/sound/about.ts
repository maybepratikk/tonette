import type { SoundId } from "./sounds";

// What each sound means, in one place, for the panel and the site: the lists
// and menus are made from this. It never gets into a production build. What
// that needs to know of a sound is in traits.ts.

/** The groups they're listed in, in order. */
export const groupTitles = {
  press: "Pressing",
  write: "Writing",
  move: "Moving",
  open: "Opening",
  outcome: "Outcomes",
  wait: "Waiting",
  people: "People",
} as const;

interface About {
  name: string;
  group: keyof typeof groupTitles;
  /** The control that plays it by itself, if there's one. */
  control?: string;
  /** What a button with it does, for "What does it do?". */
  does?: string;
  /** Whether that can also fail, so it's for what comes of a press. */
  canFail?: true;
}

/** In the order they're listed. */
export const about: Record<SoundId, About> = {
  tap: { name: "Tap", group: "press", control: "button", does: "Just a press" },
  toggle: { name: "Toggle", group: "press", control: "switch" },
  select: { name: "Select", group: "press", control: "choice" },
  tick: { name: "Tick", group: "press", control: "slider" },
  step: { name: "Step", group: "press" },
  like: { name: "Like", group: "press", does: "Likes" },
  rate: { name: "Rate", group: "press" },
  delete: { name: "Delete", group: "press", does: "Deletes", canFail: true },
  shutter: { name: "Shutter", group: "press" },
  type: { name: "Type", group: "write" },
  check: { name: "Check", group: "write", control: "checkbox" },
  digit: { name: "Digit", group: "write" },
  unlock: { name: "Unlock", group: "write" },
  copy: { name: "Copy", group: "write", does: "Copies", canFail: true },
  undo: { name: "Undo", group: "write", does: "Undoes", canFail: true },
  lift: { name: "Lift", group: "move" },
  drop: { name: "Drop", group: "move" },
  swipe: { name: "Swipe", group: "move" },
  add: { name: "Add", group: "move", does: "Adds", canFail: true },
  open: { name: "Open", group: "open", control: "menu", does: "Opens" },
  expand: { name: "Expand", group: "open", control: "accordion" },
  dialog: { name: "Dialog", group: "open", control: "dialog" },
  success: { name: "Success", group: "outcome", does: "Saves", canFail: true },
  failure: { name: "Failure", group: "outcome" },
  warning: { name: "Warning", group: "outcome" },
  info: { name: "Info", group: "outcome" },
  accept: { name: "Accept", group: "outcome", canFail: true },
  error: { name: "Error", group: "outcome" },
  achievement: { name: "Achievement", group: "outcome" },
  progress: { name: "Progress", group: "wait" },
  complete: { name: "Complete", group: "wait", canFail: true },
  count: { name: "Count", group: "wait" },
  alarm: { name: "Time’s up", group: "wait" },
  refresh: { name: "Refresh", group: "wait" },
  record: { name: "Record", group: "wait" },
  stop: { name: "Stop", group: "wait" },
  notify: { name: "Notify", group: "people" },
  send: { name: "Send", group: "people", does: "Sends", canFail: true },
  receive: { name: "Receive", group: "people" },
  ring: { name: "Ring", group: "people" },
  answer: { name: "Answer", group: "people" },
  hangup: { name: "Hang up", group: "people" },
  connect: { name: "Connect", group: "people" },
  disconnect: { name: "Disconnect", group: "people" },
};

/**
 * Mixing these up means misreading what happened, so they have to be further
 * apart than the rest. The checker goes through them in this order, and moves
 * the second of the two.
 */
export const opposites: [SoundId, SoundId][] = [
  ["success", "failure"],
  ["success", "error"],
  ["success", "warning"],
  ["accept", "error"],
  ["error", "warning"],
  ["failure", "warning"],
  ["complete", "failure"],
  ["record", "stop"],
  ["connect", "disconnect"],
  ["answer", "hangup"],
  ["info", "warning"],
];

const listed = Object.entries(about) as [SoundId, About][];

export const soundNames = Object.fromEntries(
  listed.map(([id, { name }]) => [id, name]),
) as Record<SoundId, string>;

/** Every sound under its group's title, for the panel's list. */
export const soundGroups = Object.entries(groupTitles).map(
  ([group, title]) => ({
    title,
    sounds: listed.flatMap(([id, one]) => (one.group === group ? [id] : [])),
  }),
);
