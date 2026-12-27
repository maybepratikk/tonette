import type { MomentId } from "../../../library/moments.mjs";
import type { SoundId } from "./sounds";

// What a set is worked out from besides its settings. An app needs this in
// production as well, so there are no words for people in it: those are in
// about.ts.

interface Traits {
  /** How often it plays, which decides how long and loud it can be. */
  often: "constant" | "frequent" | "rare";
  /** It plays many times a second, so it stays one note whatever the preset. */
  quick?: true;
  /**
   * Its slide says which way something went, so it keeps that unless the
   * preset has one of its own.
   */
  slides?: true;
}

/**
 * The file it plays in an app with a preset of the library. It has to be said
 * for one that the library hasn't got under the same name.
 */
type InLibrary<Id> = Id extends MomentId
  ? { called?: MomentId }
  : { called: MomentId };

export const traits: { [Id in SoundId]: Traits & InLibrary<Id> } = {
  tap: { often: "frequent", called: "click" },
  toggle: { often: "frequent", called: "toggle-on" },
  select: { often: "frequent" },
  tick: { often: "constant", quick: true, called: "slide" },
  type: { often: "constant", quick: true, called: "key" },
  check: { often: "frequent" },
  open: { often: "frequent", slides: true },
  notify: { often: "rare" },
  success: { often: "rare" },
  error: { often: "rare" },
  step: { often: "constant", quick: true, called: "step-up" },
  like: { often: "frequent", slides: true },
  rate: { often: "rare", called: "tab" },
  delete: { often: "rare", slides: true },
  shutter: { often: "rare" },
  digit: { often: "constant", quick: true },
  unlock: { often: "rare" },
  copy: { often: "frequent" },
  undo: { often: "frequent" },
  lift: { often: "frequent", slides: true },
  drop: { often: "frequent", slides: true },
  swipe: { often: "frequent", called: "next" },
  add: { often: "rare" },
  expand: { often: "frequent", slides: true },
  dialog: { often: "rare", slides: true },
  failure: { often: "rare", called: "declined" },
  warning: { often: "rare" },
  info: { often: "rare" },
  accept: { often: "rare" },
  achievement: { often: "rare", called: "celebrate" },
  progress: { often: "constant", quick: true },
  complete: { often: "rare" },
  // It counts down.
  count: { often: "frequent", quick: true, called: "step-down" },
  alarm: { often: "rare", called: "time-up" },
  refresh: { often: "rare", slides: true },
  record: { often: "rare" },
  stop: { often: "rare" },
  send: { often: "frequent", slides: true },
  receive: { often: "rare" },
  ring: { often: "rare" },
  answer: { often: "rare", slides: true },
  hangup: { often: "rare", called: "call-end" },
  connect: { often: "rare", called: "join" },
  disconnect: { often: "rare", called: "leave" },
};
