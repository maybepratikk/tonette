import { soundTotal } from "./facts";
import { moments, sets, soundCount } from "../library/library";

// What /compare says, for the page, its structured data and llms.txt. Each
// fact is from the library's own code or README, or the site's own pages.

/** When all of it was last looked up. */
export const checked = { text: "December 25, 2026", date: "2026-12-25" };

/** `true` and `false` are a tick and a dash. */
export type Value = string | boolean;

export interface Compared {
  name: string;
  href: string;
  /** What it is, in a few words, for search engines. */
  what: string;
  values: Value[];
}

export interface Comparison {
  /** What the first column has. */
  kind: string;
  columns: string[];
  /** Tonette is the first. */
  rows: Compared[];
}

export const packages: Comparison = {
  kind: "Package",
  columns: [
    "Sounds",
    "Size",
    "Plays from",
    "Tuning panel",
    "No audio files",
    "Any framework",
  ],
  rows: [
    {
      name: "Tonette",
      href: "/docs",
      what: "Sounds for a whole app, from one line",
      values: [`${soundTotal}`, "12 KB", "One line", true, true, true],
    },
    {
      name: "UI SFX",
      href: "https://github.com/romainsimon/uisfx",
      what: "Named cues in matching packs",
      values: ["78", "11 KB", "Attributes", false, true, true],
    },
    {
      name: "use-sound",
      href: "https://github.com/joshwcomeau/use-sound",
      what: "A React hook for your own files",
      values: ["Yours", "11 KB", "A hook", false, false, false],
    },
    {
      name: "Howler.js",
      href: "https://github.com/goldfire/howler.js",
      what: "An audio player for any framework",
      values: ["Yours", "10 KB", "Your code", false, false, true],
    },
    {
      name: "react-sounds",
      href: "https://github.com/e3ntity/react-sounds",
      what: "React hooks with recordings",
      values: ["72+", "14 KB", "A hook", false, false, false],
    },
    {
      name: "soundcn",
      href: "https://github.com/kapishdima/soundcn",
      what: "Sounds copied in with shadcn",
      values: ["700+", "Varies", "A hook", false, false, false],
    },
    {
      name: "sensory-ui",
      href: "https://github.com/shadcn-labs/sensory-ui",
      what: "shadcn/ui components with sound",
      values: ["17", "Varies", "Components", false, true, false],
    },
    {
      name: "Cuelume",
      href: "https://github.com/danielwh2/cuelume",
      what: "A small set, by attribute",
      values: ["14", "10 KB", "Attributes", false, true, true],
    },
    {
      name: "Foley",
      href: "https://github.com/eakbulut/foley",
      what: "Cues by attribute, with panning",
      values: ["28", "6 KB", "Attributes", false, true, true],
    },
    {
      name: "tiks",
      href: "https://github.com/rexa-developer/tiks",
      what: "The smallest, called from code",
      values: ["10", "3 KB", "Your code", false, true, true],
    },
  ],
};

export const sites: Comparison = {
  kind: "Site",
  columns: [
    "UI sounds",
    "Matching sets",
    "Licence",
    "No account",
    "MCP server",
  ],
  rows: [
    {
      name: "Tonette",
      href: "/library",
      what: "Hear each in real controls, code and MP3",
      values: [`${soundCount}`, `${sets.length}`, "MIT", true, true],
    },
    {
      name: "UI SFX",
      href: "https://uisfx.com",
      what: "The package’s files, MP3 and Ogg",
      values: ["936", "12", "CC0", true, false],
    },
    {
      name: "SND",
      href: "https://snd.dev",
      what: "Kits with the same interactions",
      values: ["Not stated", "3", "Its own", true, false],
    },
    {
      name: "Kenney",
      href: "https://kenney.nl/assets/interface-sounds",
      what: "A pack made for games",
      values: ["100", false, "CC0", true, false],
    },
    {
      name: "openfoley",
      href: "https://openfoley.com",
      what: "Sounds generated with AI",
      values: ["Not stated", false, "CC0", true, true],
    },
    {
      name: "Pixabay",
      href: "https://pixabay.com/sound-effects/search/ui/",
      what: "Uploads from many people",
      values: ["1,800+", false, "Its own", "Not stated", false],
    },
    {
      name: "Mixkit",
      href: "https://mixkit.co/free-sound-effects/interface/",
      what: "A short list, for videos",
      values: ["15", false, "Its own", true, false],
    },
    {
      name: "Freesound",
      href: "https://freesound.org",
      what: "A huge archive of recordings",
      values: ["Not stated", false, "Per sound", false, false],
    },
  ],
};

/** What tells Tonette from each of them, and who should pick the other. */
export const versus: { name: string; text: string; pick: string }[] = [
  {
    name: "use-sound",
    text: `use-sound is a React hook that plays audio files you bring, on top of Howler.js. Tonette comes with the sounds: ${soundTotal} of them, made by code, which play on your buttons, switches and menus without a hook in each one.`,
    pick: "you already have recordings, and want to choose exactly where each one plays.",
  },
  {
    name: "Howler.js",
    text: "Howler.js is an audio player for files you bring, with sprites, fades and 3D sound. It has no sounds, and doesn’t know what a button is. Tonette is only for interfaces, so it brings the sounds and works out which one each control needs.",
    pick: "you’re playing music, speech or a game’s audio, in any framework.",
  },
  {
    name: "UI SFX",
    text: "UI SFX is the closest to Tonette: 78 cues in 12 packs that match, and more sounds than Tonette has. You call each cue or mark each element. Tonette reads the roles and states already in your HTML, so nothing needs marking, and its panel lets you change a sound inside your own app and saves it to your code.",
    pick: "you want the most cues ready-made, sounds that loop, or audio in the public domain.",
  },
  {
    name: "react-sounds",
    text: "react-sounds has hooks and components for React, with 72 or more recordings that load from a CDN as they’re used. Tonette’s sounds are made in the browser, so there’s nothing to load, host or wait for, and they play without a hook.",
    pick: "you want recordings such as coins, rain and game sounds.",
  },
  {
    name: "soundcn",
    text: `soundcn is a registry of over 700 sounds that the shadcn command copies into your project. You pick each one and call it yourself. Tonette’s ${soundTotal} are designed as one set, so they already go together. Check soundcn’s licences: its World of Warcraft sounds aren’t free to use commercially.`,
    pick: "you use shadcn/ui, and like to own every file.",
  },
  {
    name: "sensory-ui",
    text: "sensory-ui replaces your shadcn/ui components with 24 that can make a sound. Tonette works with the components you have, from any library or your own, and outside React too.",
    pick: "you’re starting a new app with Next.js and shadcn/ui.",
  },
  {
    name: "Cuelume",
    text: `Cuelume is 14 careful sounds made by code, for the elements you mark with an attribute. Tonette has ${soundTotal}, needs no attributes, and can be tuned.`,
    pick: "you want very few sounds, on very few things.",
  },
  {
    name: "Foley",
    text: "Foley has 28 cues made by code, on the elements you mark. It can place a sound where its element is on the screen, and it has a sound designer on its site. Tonette’s panel is in your own app, where you hear a change on the button it’s for.",
    pick: "you want sounds that move from left to right, or a smaller package.",
  },
  {
    name: "tiks",
    text: `tiks is the smallest here, at 3 KB, with 10 sounds that you call from your code. Tonette is 12 KB, has ${soundTotal}, and plays them by itself.`,
    pick: "every kilobyte counts and ten sounds are enough.",
  },
  {
    name: "Tone.js and web-kits audio",
    text: "These are for making sounds rather than having them. Tone.js is for music and instruments, and web-kits audio plays sounds you describe in code. With Tonette you change a sound with sliders and hear it as you go.",
    pick: "you’re building an instrument, or want to write each sound yourself.",
  },
  {
    name: "Pixabay, Mixkit and Freesound",
    text: `These have every kind of sound, from thousands of people. Finding a click is easy. Finding the toggle, the error and the notification that go with it is the hard part. A Tonette preset has all ${moments.length} in one style, under the same names as the other ${sets.length - 1}.`,
    pick: "you need a one-off, like a door, a crowd or rain.",
  },
  {
    name: "Kenney and SND",
    text: `Both are made for interfaces, and both are free. Kenney has 100 sounds for games in one pack, and SND has three kits of the same interactions. Tonette has ${sets.length} presets, and you can try each sound in a real button, switch or menu before you download it.`,
    pick: "one of their styles is just what you’re after.",
  },
  {
    name: "openfoley",
    text: "openfoley’s sounds are generated with AI, from a description, and people share the ones they like. Tonette’s are designed as sets, so the parts of one app sound related. Both have an MCP server that a coding agent can use without a key.",
    pick: "you need something nobody has made yet.",
  },
];
