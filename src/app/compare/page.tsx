import type { ReactNode } from "react";
import { ComparisonTable } from "@/components/comparison-table";
import { OutsideLink } from "@/components/outside-link";
import { Entry } from "@/components/text";
import { TextPage } from "@/components/text-page";
import { pageMetadata } from "@/lib/page-metadata";
import { repo, site } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Compare",
  tab: "Tonette vs use-sound, Howler.js, react-sounds and soundcn: React UI Sound Libraries",
  description: `${site.name} beside use-sound, Howler.js, react-sounds, soundcn and Cuelume: what each one comes with, how much it adds, and which one suits your app.`,
  path: "/compare",
});

/** When everything on this page was last looked up. */
const CHECKED = "December 25, 2026";

const sections = [
  {
    id: "side-by-side",
    title: "Side by side",
    about: "What each one comes with, before you add to it.",
  },
  {
    id: "which-one",
    title: "Which one to pick",
    about: "Each of these is good at something. Go by what you need.",
  },
  {
    id: "limits",
    title: `What ${site.name} can’t do`,
    about: "Better to know before you install it.",
  },
];

/** Where each one is, and who it's for. */
const others = [
  {
    name: "use-sound",
    href: "https://github.com/joshwcomeau/use-sound",
    pick: "You have audio files of your own, and want a small hook that plays them.",
  },
  {
    name: "Howler.js",
    href: "https://github.com/goldfire/howler.js",
    pick: "You already have MP3 or WAV files and want a well-tested audio player that works in any framework.",
  },
  {
    name: "react-sounds",
    href: "https://github.com/e3ntity/react-sounds",
    pick: "You want ready-made files, like rain, coins and chimes, without looking for them yourself.",
  },
  {
    name: "soundcn",
    href: "https://github.com/kapishdima/soundcn",
    pick: "You use shadcn/ui, and want to pick from over 700 and have each one copied into your code.",
  },
  {
    name: "Cuelume",
    href: "https://github.com/danielwh2/cuelume",
    pick: "You want a small, careful set made by code too, on the elements you mark, in any framework.",
  },
  {
    name: "web-kits audio",
    href: "https://github.com/raphaelsalaja/audio",
    pick: "You’d rather write each sound yourself, as a short description in code.",
  },
  {
    name: "Tone.js",
    href: "https://github.com/Tonejs/Tone.js",
    pick: "You’re making music or an instrument, not an interface.",
  },
];

function Chapter({
  of: { id, title, about },
  children,
}: {
  of: (typeof sections)[number];
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-title">
          {title}
        </h2>
        <p className="text-body text-pretty">{about}</p>
      </div>
      {children}
    </section>
  );
}

export default function Compare() {
  const [table, pick, limits] = sections;
  return (
    <TextPage
      path="/compare"
      title="Compare Tonette to use-sound, Howler.js, react-sounds and soundcn"
      about={`${site.name} beside other ways to give an app its sounds, and when one of those suits you better.`}
      sections={sections.map(({ id, title }) => ({ id, title }))}
    >
      <Chapter of={table}>
        <ComparisonTable labelledBy={`${table.id}-title`} />
        <div className="flex flex-col gap-4 text-body text-pretty">
          <p>
            Cuelume plays what you mark, and soundcn’s size and licence depend
            on the sounds you add. Howler.js is about 7 KB for its core build.
            Sizes are zipped, without React or audio files. {site.name} is 17 KB
            if you change the whole set.
          </p>
          <p>
            Checked on {CHECKED}. Out of date?{" "}
            <OutsideLink href={`https://github.com/${repo}/issues/new/choose`}>
              Say so on GitHub
            </OutsideLink>
            .
          </p>
        </div>
      </Chapter>

      <Chapter of={pick}>
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label={site.name}>
            Your whole app should sound right from one line, and you want to
            tune it by ear while you use it.
          </Entry>
          {others.map(({ name, href, pick }) => (
            <Entry
              key={name}
              label={<OutsideLink href={href}>{name}</OutsideLink>}
            >
              {pick}
            </Entry>
          ))}
        </dl>
      </Chapter>

      <Chapter of={limits}>
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="Recordings">
            A voice, a crowd or a song needs an audio file. These are sounds for
            an interface.
          </Entry>
          <Entry label="Native apps">
            It runs in a browser. For anything else, save a sound as a WAV file
            on the homepage.
          </Entry>
          <Entry label="A long history">
            The first version is from December 2026. Until 1.0, a new middle
            number can change how something works or sounds.
          </Entry>
        </dl>
      </Chapter>
    </TextPage>
  );
}
