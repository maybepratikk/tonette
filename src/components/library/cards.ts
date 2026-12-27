import type { ComponentType } from "react";
import { byKind, sets } from "@/lib/library/library";
import {
  Lock,
  Messages,
  Notification,
  Streak,
  Toasts,
  Upload,
} from "./demos/answers";
import { Grouping, Inbox, MapView, SnapToGrid } from "./demos/arranging";
import {
  Checklist,
  Options,
  Stepper,
  Switches,
  Volume,
} from "./demos/choosing";
import { Cloud, CommandMenu, Filter, Sharing, Table } from "./demos/finding";
import { Bag, Copy, Files, Like, Reorder } from "./demos/handling";
import {
  Applause,
  Camera,
  Goals,
  Mention,
  Passcode,
  Player,
  Recorder,
  Timer,
} from "./demos/keeping";
import type { DemoProps } from "./demos/kinds";
import { Days, Refresh, TabBar, Typing } from "./demos/moving";
import { Accordion, Dialog, Menu } from "./demos/opening";
import { Checkout, PromoCode } from "./demos/paying";
import { Buttons, Hold, Rename, Talk } from "./demos/pointing";
import {
  Assistant,
  Autocomplete,
  Meeting,
  Microphone,
  PhoneCall,
} from "./demos/talking";
import { thingCards } from "./thing-cards";

export interface Card {
  title: string;
  /** What it plays, the most important one first. */
  sounds: string[];
  Demo: ComponentType<DemoProps>;
  /** The one of them that someone searched for. */
  best?: string;
}

// Every sound is in one of these, as part of something that uses it.

export const cards: Card[] = [
  { title: "Button", sounds: ["click", "hover"], Demo: Buttons },
  { title: "Switch", sounds: ["toggle-on", "toggle-off"], Demo: Switches },
  { title: "Checklist", sounds: ["check", "uncheck"], Demo: Checklist },
  { title: "Tab bar", sounds: ["tab"], Demo: TabBar },
  {
    title: "Toast",
    sounds: ["success", "error", "warning", "info"],
    Demo: Toasts,
  },
  { title: "Slider", sounds: ["slide"], Demo: Volume },
  { title: "Text field", sounds: ["key", "backspace", "enter"], Demo: Typing },
  { title: "Like", sounds: ["like"], Demo: Like },
  { title: "Menu", sounds: ["open", "close"], Demo: Menu },
  { title: "Options", sounds: ["select"], Demo: Options },
  { title: "Chat", sounds: ["send", "receive"], Demo: Messages },
  { title: "Stepper", sounds: ["step-up", "step-down"], Demo: Stepper },
  { title: "Drag and drop", sounds: ["lift", "drop"], Demo: Reorder },
  { title: "Notification", sounds: ["notify"], Demo: Notification },
  { title: "Shopping bag", sounds: ["add"], Demo: Bag },
  { title: "Carousel", sounds: ["next", "back"], Demo: Days },
  { title: "Files", sounds: ["delete", "undo"], Demo: Files },
  { title: "Upload", sounds: ["progress", "complete"], Demo: Upload },
  { title: "Dialog", sounds: ["dialog"], Demo: Dialog },
  { title: "Lock", sounds: ["lock", "unlock"], Demo: Lock },
  { title: "Push to talk", sounds: ["press", "release"], Demo: Talk },
  { title: "Accordion", sounds: ["expand", "collapse"], Demo: Accordion },
  { title: "Copy button", sounds: ["copy"], Demo: Copy },
  { title: "Refresh", sounds: ["refresh"], Demo: Refresh },
  { title: "Reactions", sounds: ["long-press"], Demo: Hold },
  { title: "Folder", sounds: ["double-click"], Demo: Rename },
  { title: "Milestone", sounds: ["celebrate"], Demo: Streak },
  {
    title: "Assistant",
    sounds: ["answer", "thinking", "answer-done", "stop"],
    Demo: Assistant,
  },
  {
    title: "Phone call",
    sounds: ["ring", "call-start", "call-end"],
    Demo: PhoneCall,
  },
  { title: "Checkout", sounds: ["paid", "declined"], Demo: Checkout },
  {
    title: "Snap to grid",
    sounds: ["snap", "swap", "refuse"],
    Demo: SnapToGrid,
  },
  {
    title: "Command menu",
    sounds: ["command", "found", "not-found"],
    Demo: CommandMenu,
  },
  {
    title: "Passcode",
    sounds: ["digit", "verified", "not-verified"],
    Demo: Passcode,
  },
  { title: "Player", sounds: ["play", "pause"], Demo: Player },
  { title: "Meeting", sounds: ["join", "leave"], Demo: Meeting },
  {
    title: "Autocomplete",
    sounds: ["accept", "suggestion"],
    Demo: Autocomplete,
  },
  { title: "Microphone", sounds: ["mic-on", "mic-off"], Demo: Microphone },
  { title: "Inbox", sounds: ["archive"], Demo: Inbox },
  { title: "Cloud", sounds: ["upload", "download"], Demo: Cloud },
  { title: "Map", sounds: ["zoom-in", "zoom-out"], Demo: MapView },
  { title: "Grouping", sounds: ["group", "ungroup"], Demo: Grouping },
  { title: "Camera", sounds: ["shutter"], Demo: Camera },
  { title: "Recorder", sounds: ["record", "record-stop"], Demo: Recorder },
  { title: "Table", sounds: ["sort"], Demo: Table },
  { title: "Filter", sounds: ["filter"], Demo: Filter },
  { title: "Mention", sounds: ["mention"], Demo: Mention },
  { title: "Applause", sounds: ["reaction"], Demo: Applause },
  { title: "Sharing", sounds: ["share"], Demo: Sharing },
  { title: "Promo code", sounds: ["coupon"], Demo: PromoCode },
  { title: "Timer", sounds: ["time-up"], Demo: Timer },
  { title: "Goals", sounds: ["goal", "level-up"], Demo: Goals },
];

/**
 * What uses some sounds, with the real things after the first one, as they're
 * the ones that people wouldn't expect. Always whole rows of three.
 */
export function cardsWith(sounds: string[], real: string[] = []) {
  const using = (cards: Card[], ids: string[]) => [
    ...new Set(
      ids.flatMap((id) => cards.find((card) => card.sounds.includes(id)) ?? []),
    ),
  ];
  const [first, ...rest] = using(cards, sounds);
  const all = [first, ...using(thingCards, real), ...rest];
  return all.slice(0, all.length < 6 ? 3 : 6);
}

/** One of each kind, then the next of each, so that the first few are all kinds. */
export const mixed = Array.from({ length: sets.length }, (_, i) =>
  byKind.flatMap(({ sets }) => sets[i] ?? []),
).flat();

/** What uses the sounds that were found, each with the one it's there for. */
export function cardsFor(sounds: string[]) {
  const best = new Map<Card, string>();
  for (const id of sounds) {
    const card = [...cards, ...thingCards].find((card) =>
      card.sounds.includes(id),
    );
    if (card && !best.has(card)) best.set(card, id);
  }
  return [...best].map(([card, best]) => ({ ...card, best }));
}
