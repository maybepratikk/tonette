import type { SoundId } from "./sounds";

/** The live examples, in page order: their words and the sounds they play. */
export const exampleGroups = [
  {
    id: "press",
    title: "Pressing",
    examples: [
      {
        id: "buttons",
        title: "Buttons",
        about: "One short tap for anything you press.",
        sounds: ["tap"],
      },
      {
        id: "switches",
        title: "Switches",
        about:
          "The same sound both ways, lower when it turns off, so you can tell without looking.",
        sounds: ["toggle"],
      },
      {
        id: "tabs",
        title: "Tabs",
        about: "Lighter than a button, as people flick between them.",
        sounds: ["select"],
      },
      {
        id: "sliders",
        title: "Sliders",
        about: "A tick for every step, its pitch following the value.",
        sounds: ["tick"],
      },
      {
        id: "quantity",
        title: "Quantity",
        about: "Higher as the number goes up, lower as it comes down.",
        sounds: ["step"],
      },
      {
        id: "likes",
        title: "Likes",
        about:
          "A small pop that slides up, and back down when you change your mind.",
        sounds: ["like"],
      },
      {
        id: "ratings",
        title: "Ratings",
        about: "Each star is the next note of a scale.",
        sounds: ["rate"],
      },
      {
        id: "hold",
        title: "Hold to delete",
        about: "Silent while you hold, then a falling thud once it’s gone.",
        sounds: ["delete"],
      },
      {
        id: "camera",
        title: "Camera",
        about: "Two clicks of noise, like a shutter opening and closing.",
        sounds: ["shutter"],
      },
    ],
  },
  {
    id: "write",
    title: "Writing",
    examples: [
      {
        id: "typing",
        title: "Typing",
        about:
          "One per key, each a little different. Deleting is lower, and a new line lower still.",
        sounds: ["type"],
      },
      {
        id: "checklists",
        title: "Checklists",
        about: "Two rising notes for something finished.",
        sounds: ["check"],
      },
      {
        id: "passcode",
        title: "Passcode",
        about:
          "Every digit has its own pitch, and the last one opens the lock. Any four will do.",
        sounds: ["digit", "unlock"],
      },
      {
        id: "copying",
        title: "Copying",
        about: "Two quick clicks, one for each copy.",
        sounds: ["copy"],
      },
      {
        id: "undo",
        title: "Undo and redo",
        about: "Steps back down for undo, and higher for redo.",
        sounds: ["undo"],
      },
    ],
  },
  {
    id: "move",
    title: "Moving",
    examples: [
      {
        id: "reorder",
        title: "Reordering",
        about: "Light as you pick a row up, heavy as you put it down.",
        sounds: ["lift", "drop"],
      },
      {
        id: "carousel",
        title: "Carousel",
        about:
          "A brush of air as the next one slides in, lower on the way back.",
        sounds: ["swipe"],
      },
      {
        id: "bag",
        title: "Adding to a bag",
        about: "A bright drop into the bag, and lower when you take it out.",
        sounds: ["add"],
      },
    ],
  },
  {
    id: "open",
    title: "Opening",
    examples: [
      {
        id: "menus",
        title: "Menus",
        about: "Slides up as it opens, and plays lower as it closes.",
        sounds: ["open"],
      },
      {
        id: "accordion",
        title: "Accordion",
        about: "A softer, shorter slide for something that opens in place.",
        sounds: ["expand"],
      },
      {
        id: "dialog",
        title: "Dialog",
        about: "Low and slow, because it stops everything else.",
        sounds: ["dialog"],
      },
    ],
  },
  {
    id: "outcome",
    title: "Outcomes",
    examples: [
      {
        id: "success",
        title: "Success",
        about: "Three rising notes for when it went through.",
        sounds: ["success"],
      },
      {
        id: "failure",
        title: "Failure",
        about: "Three heavy falling notes for when something broke.",
        sounds: ["failure"],
      },
      {
        id: "warning",
        title: "Warning",
        about:
          "The same note twice. It doesn’t rise or fall, because nothing has gone wrong yet.",
        sounds: ["warning"],
      },
      {
        id: "information",
        title: "Information",
        about: "One clear note that asks for nothing.",
        sounds: ["info"],
      },
      {
        id: "form",
        title: "Checking a form",
        about:
          "A quick yes, or a short no with a shake. Break the address to hear it.",
        sounds: ["accept", "error"],
      },
      {
        id: "achievement",
        title: "Achievement",
        about: "Five notes climbing, saved for what’s worth celebrating.",
        sounds: ["achievement"],
      },
    ],
  },
  {
    id: "wait",
    title: "Waiting",
    examples: [
      {
        id: "upload",
        title: "Upload",
        about: "Climbs with the bar, then two warm notes when it’s done.",
        sounds: ["progress", "complete"],
      },
      {
        id: "countdown",
        title: "Countdown",
        about: "A beep for each second, and four quick ones when time’s up.",
        sounds: ["count", "alarm"],
      },
      {
        id: "refresh",
        title: "Refresh",
        about: "A sweep of noise that turns with the arrow.",
        sounds: ["refresh"],
      },
      {
        id: "recording",
        title: "Recording",
        about:
          "Up when it starts and down when it stops, so you know which without looking.",
        sounds: ["record", "stop"],
      },
    ],
  },
  {
    id: "people",
    title: "People",
    examples: [
      {
        id: "notifications",
        title: "Notifications",
        about:
          "It arrives on its own, so it can ring for longer than the rest.",
        sounds: ["notify"],
      },
      {
        id: "messages",
        title: "Messages",
        about:
          "Yours leaves with a whoosh, and theirs lands with two soft notes.",
        sounds: ["send", "receive"],
      },
      {
        id: "calls",
        title: "Calls",
        about:
          "Rings until you pick up. Answering lifts, and hanging up falls away.",
        sounds: ["ring", "answer", "hangup"],
      },
      {
        id: "connection",
        title: "Connection",
        about:
          "A wide leap up as it connects, and the same leap down as it drops.",
        sounds: ["connect", "disconnect"],
      },
    ],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  examples: readonly {
    id: string;
    title: string;
    about: string;
    sounds: readonly SoundId[];
  }[];
}[];

export type ExampleId =
  (typeof exampleGroups)[number]["examples"][number]["id"];

/** Every sound under its group's title, for the panel's list. */
export const soundGroups = exampleGroups.map(({ title, examples }) => ({
  title,
  sounds: examples.flatMap(({ sounds }): readonly SoundId[] => sounds),
}));
