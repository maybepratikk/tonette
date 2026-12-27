import Link from "next/link";
import { IconClaudeai, IconCursor, IconOpenai } from "@/components/icons";
import { Faq } from "@/components/page/faq";
import type { Question } from "@/components/page/faq-data";
import { ConnectMenu, GetPreset } from "@/components/library/get";
import { KindLinks } from "@/components/library/kind-links";
import { Library } from "@/components/library/library";
import { LibraryData } from "@/components/library/library-data";
import { Steps, type Asked } from "@/components/library/steps";
import { OutsideLink, textLinkClass } from "@/components/page/outside-link";
import { PageData } from "@/components/page/page-data";
import { Code } from "@/components/page/text";
import { WidePage, WideSection } from "@/components/page/wide-page";
import { addCommand } from "@/lib/library/add-command";
import { moments, sets, soundCount, things } from "@/lib/library/library";
import { suggestFor } from "@/lib/library/library-search";
import { pageMetadata } from "@/lib/site/page-metadata";
import { guides, site } from "@/lib/site/site";
import { siteUrl } from "@/lib/site/site-url";
import { kindOfSound } from "@/lib/library/sound-kinds";

const count = soundCount.toLocaleString("en");

// Under 160 characters, or search results cut it off.
const description = `${count} free UI sound effects in ${sets.length} matching presets, for clicks, toggles, alerts and more. Add them with one command or your agent, or download MP3s.`;

export const metadata = pageMetadata({
  title: "Library",
  tab: `${count} Free UI Sound Effects in ${sets.length} Matching Presets: ${site.name}`,
  description,
  path: "/library",
});

const heading = "Free UI sound effects that match across your whole app";

const recorded = sets.filter(({ kind }) => kind === "recorded");

// Each is asked the way people search for it, and its first sentence is the
// whole answer, as that's what a search or an assistant quotes.
const questions: Question[] = [
  {
    ask: "What are UI sound effects?",
    answer:
      "UI sound effects are the short sounds an app or a website makes as you use it: a click on a button, a tick on a switch, a chime when something is saved. They tell you that it worked, without having to look for it.",
  },
  {
    ask: "Are these UI sound effects free for commercial use?",
    answer: (
      <>
        Yes, all {count} are free and royalty-free, for websites, apps, games
        and videos, in work you’re paid for too. There’s no account. They’re
        under the{" "}
        <OutsideLink href={`${guides}/LICENSE`}>MIT licence</OutsideLink>, which
        asks you to keep its short notice with the files.
      </>
    ),
  },
  {
    ask: "How do I find UI sounds that go together?",
    answer: `Take them all from one preset. Each of the ${sets.length} here covers the same ${moments.length} interactions in one style, where a stock library has thousands of single sounds to match by ear. The file names are the same in every preset, so swapping one folder changes how your whole app sounds.`,
  },
  {
    ask: "Are the sounds recordings?",
    answer: (
      <>
        Some are. {recorded.length} presets and all {things.length} real things
        are put together from recordings of real instruments and objects, all in
        the public domain. Code works out the others from how things sound: a
        pebble clicks by its size, and a bubble’s pitch comes from its radius.
        The{" "}
        <OutsideLink href={`${guides}/docs/library-sounds.md`}>
          papers and numbers behind them
        </OutsideLink>{" "}
        are public.
      </>
    ),
  },
  {
    ask: "Which UI sounds does an app need?",
    answer:
      "Start with four: click, toggle, success and error. Add a notification sound if your app has news for people who are looking elsewhere. Leave out hover unless it adds something, as it plays far more often than the rest.",
  },
  {
    ask: "How do I add UI sounds to a React, Next.js or Vue app?",
    answer: (
      <>
        Run <Code>{addCommand("halo")}</Code> in your app’s folder, with the
        name of any preset. It installs {site.name}, saves the sounds in your
        app and turns them on, so buttons, switches, tabs, menus and dialogs
        sound by themselves. Another preset later is the same command.
      </>
    ),
  },
  {
    ask: "How do I add a click sound to a button in HTML or React?",
    answer: (
      <>
        Put click.mp3 in your site’s public folder, in one called sounds, and
        run <Code>{`new Audio("/sounds/click.mp3").play()`}</Code> when the
        button is pressed. In React, that goes in its <Code>onClick</Code>. The
        guide to{" "}
        <Link href="/guides/react-button-click-sound" className={textLinkClass}>
          click sounds on React buttons
        </Link>{" "}
        has the code, and what to do about fast clicks.
      </>
    ),
  },
  {
    ask: "Is WAV or MP3 better for UI sounds?",
    answer:
      "MP3 for almost everything. Browsers, iPhones, Android and game engines all play it, and a whole preset is about 1 MB, where WAV would be ten times that. WAV is for sounds you’ll go on editing. Every sound here is an MP3 at 48 kHz in stereo.",
  },
  {
    ask: "Can I use these sounds in iPhone, Android and game apps?",
    answer:
      "Yes. The sounds folder in each download has ordinary MP3 files, which Xcode, Android Studio, Unity and Godot all take. For Android’s raw folder, change the hyphens in the names to underscores, as it doesn’t allow hyphens.",
  },
  {
    ask: "Should a website have sound effects?",
    answer:
      "Yes, if they answer something a person did, stay quiet and can be turned off. Don’t play one as the page loads: browsers hold sound back until someone presses something. Always show what a sound says too, for people who can’t hear it.",
  },
  {
    ask: "How can Claude, Cursor or Codex add sounds to my app?",
    answer: (
      <>
        <a href="#connect" className={textLinkClass}>
          Connect your agent
        </a>{" "}
        to {site.name}’s MCP server, which is free, with no key and no limits.
        Then describe your app and how it should sound. It suggests a few
        presets with a link to hear them, and puts the one you pick in your
        project, ready to play.
      </>
    ),
  },
  {
    ask: "Can I give the download to Claude?",
    answer:
      "Yes. Put the folder in your project or attach the zip, and say “Add these sounds to my app”. A guide for agents is inside, and it also works as a Claude skill.",
  },
  {
    ask: `Does ${site.name}’s side panel work with these sounds?`,
    answer: (
      <>
        Yes, in a web app that has them from the command or from your agent. On
        localhost it opens from the corner of your app, and changes the pitch,
        length, brightness and room of all the sounds or a single one.{" "}
        <Link href="/docs" className={textLinkClass}>
          Save puts it in your code
        </Link>
        . The MP3s alone don’t have it.
      </>
    ),
  },
];

/** What people could ask, with what the MCP link answers to it. */
const asked: Asked[] = [
  {
    id: "journal",
    name: "Journal",
    text: "Suggest some sounds for my journal. It should feel calm and warm.",
  },
  {
    id: "game",
    name: "Game",
    text: "Suggest some sounds for my puzzle game. Make them bright and playful.",
  },
  {
    id: "editor",
    name: "Editor",
    text: "Suggest some sounds for my code editor. Short and precise.",
  },
].map((one) => ({
  ...one,
  presets: suggestFor({ app: one.text }).options.map(({ set }) => set.id),
}));

/** Where each sound can be heard from every preset. */
const kinds = Object.fromEntries(
  moments.flatMap(({ id }) => {
    const kind = kindOfSound(id);
    return kind ? [[id, `/library/${kind.slug}`]] : [];
  }),
);

const agents = (
  <span aria-hidden className="flex -space-x-1">
    {[IconClaudeai, IconOpenai, IconCursor].map((Icon, i) => (
      <span
        key={i}
        // The next one is cut out of it, so the button shows between them.
        className="flex size-6 items-center justify-center rounded-full bg-background text-foreground not-last:mask-[radial-gradient(circle_at_32px_50%,transparent_13.5px,black_14px)]"
      >
        <Icon size={13} />
      </span>
    ))}
  </span>
);

export default function LibraryPage() {
  return (
    <WidePage
      title={heading}
      about={
        <>
          {count} sounds in {sets.length} presets. Search for a moment or
          describe your app, then add what you like with one command.
        </>
      }
      action={
        <ConnectMenu
          siteUrl={siteUrl}
          className="gap-2 pr-3.5 pl-1 pointer-coarse:pl-2"
        >
          {agents}
          Connect your agent
        </ConnectMenu>
      }
      start={<GetPreset />}
    >
      <PageData trail={[{ title: "Library", path: "/library" }]} />
      <LibraryData name={heading} description={description} />

      <Library kinds={kinds} />

      <WideSection
        id="kinds"
        title="One sound, in every style"
        about={`Only after a click or a notification? Hear the same one from all ${sets.length} presets.`}
      >
        <KindLinks />
      </WideSection>

      <WideSection
        id="connect"
        title="Put them in your app"
        about="Free, with no account, no key and no limits."
      >
        <Steps siteUrl={siteUrl} asked={asked} />
      </WideSection>

      <WideSection
        id="questions"
        title="UI sound effects FAQ"
        narrow
        className="pb-28"
      >
        <Faq questions={questions} />
      </WideSection>
    </WidePage>
  );
}
