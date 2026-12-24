export const site = {
  name: "Tonette",
  /** The browser tab and search results. The words people search for are in it. */
  title: "Tonette: UI sound effects for websites and apps",
  /** Under 160 characters, or search results cut it off. */
  description:
    "44 UI sound effects for buttons, switches, alerts and typing. Hear them here, install them in your React app and tune them there. No audio files needed.",
};

export const author = { name: "Pratik", href: "https://maybepratik.com" };

/** Where the code is, on GitHub. */
export const repo = "maybepratikk/tonette";

/** Where the guides are: they're in the repository, a file each. */
export const guides = `https://github.com/${repo}/blob/main`;

/** This site's other pages, in a group of their own under the contents. */
export const pages = [
  { label: "Docs", href: "/docs" },
  { label: "Sounds", href: "/sounds" },
  { label: "Playground", href: "/playground" },
  { label: "Compare", href: "/compare" },
  { label: "FAQ", href: "/faq" },
];

/** The others, which are only at the end of a page. */
export const morePages = [
  { label: "Guides", href: "/guides" },
  { label: "Changelog", href: "/changelog" },
  { label: "Colophon", href: "/colophon" },
];

/** Where else to find this, at the end of a page. GitHub is at the top too. */
export const links = [
  {
    label: "GitHub",
    href: `https://github.com/${repo}`,
    about: "the code, the guides, and where to report a problem",
  },
  {
    label: "Twitter",
    href: "https://x.com/maybepratik",
    about: "who makes it",
  },
];

/** Where people can support this. The footer's button goes there. */
export const supportUrl = "https://buymeacoffee.com/hisql";

/** What people install, and import the sounds from. */
export const packageName = "tonette";
/** The version `pnpm build:package` makes. CHANGELOG.md says what's in it. */
export const packageVersion = "0.1.5";
