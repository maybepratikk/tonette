import { soundTotal } from "./facts";

/**
 * The guides on the site, for someone with a question and not yet a library.
 * The ones for people who have the package are in docs/, on GitHub.
 */
export const howTos = {
  click: {
    path: "/guides/react-button-click-sound",
    title: "How to add a click sound to a React button",
    description:
      "Three ways to play a sound when a React button is pressed: an audio file, a few lines of Web Audio, or a library for the whole app. With code to copy.",
    /** When what it says last changed. */
    updated: "2026-12-24",
  },
  next: {
    path: "/guides/nextjs-ui-sounds",
    title: "How to add UI sounds to a Next.js app",
    description:
      "Add interface sounds to Next.js, with the App Router or the Pages Router: which file they go in, server components, sounds for results, and muting.",
    updated: "2026-12-24",
  },
  vs: {
    path: "/guides/tonette-vs-use-sound-howler",
    title:
      "Tonette vs use-sound and Howler.js: Adding UI Sounds to React Without MP3 Files",
    tab: "Tonette vs use-sound and Howler.js: Adding UI Sounds to React Without MP3 Files",
    description: `When to use Tonette, use-sound or Howler.js for UI sounds in React: your own MP3 files, or ${soundTotal} sounds made in the browser with no audio files.`,
    updated: "2026-12-25",
  },
} as const;

export type HowTo = (typeof howTos)[keyof typeof howTos];
