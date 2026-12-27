import Link from "next/link";
import { buttonClass } from "@/components/button";
import { CompareData } from "@/components/page/compare-data";
import { ComparisonTable } from "@/components/page/comparison-table";
import { Faq, Folds } from "@/components/page/faq";
import type { Question } from "@/components/page/faq-data";
import { OutsideLink, textLinkClass } from "@/components/page/outside-link";
import { PageData } from "@/components/page/page-data";
import { Code } from "@/components/page/text";
import { WidePage, WideSection } from "@/components/page/wide-page";
import { checked, packages, sites, versus } from "@/lib/site/compare";
import { soundTotal } from "@/lib/site/facts";
import { moments, sets } from "@/lib/library/library";
import { pageMetadata } from "@/lib/site/page-metadata";
import { packageName, repo, site } from "@/lib/site/site";

// What people search for, word for word. The line under it is the answer.
const title = "The best UI sound libraries for React and the web";

// Under 160 characters, or search results cut it off.
const description = `The best UI sound libraries for React and the web, compared: ${site.name}, UI SFX, use-sound, Howler.js, soundcn and more, by sounds, size and setup.`;

export const metadata = pageMetadata({
  title: "Compare",
  tab: "Best UI Sound Libraries for React and the Web, Compared",
  description,
  path: "/compare",
});

/** What none of the others has, or not all at once. */
const reasons = [
  {
    title: "It plays by itself",
    text: "Add one line, and buttons, switches, tabs, menus and dialogs sound. It goes by the roles and states your HTML has already, so there’s nothing to call and nothing to mark.",
  },
  {
    title: "You tune it by ear, in your app",
    text: "While you build, a panel sits in your own app. Change a sound, hear it on the real button, and Save writes it to your code. Your production build leaves the panel out.",
  },
  {
    title: "It can match your site",
    text: "Give it a link, and it reads the corners, timing, spacing and lightness of the page. Then it makes a set that suits it: square corners click, round ones hum.",
  },
  {
    title: "The files are there too",
    text: `Not on the web, or not using a package? The library has ${sets.length} presets of the same ${moments.length} sounds as MP3 files, and an MCP server that lets a coding agent suggest some and add them.`,
  },
];

const limits = [
  {
    title: "Recordings",
    text: "A voice, a crowd or a song needs an audio file, and a player like Howler.js. These are sounds for an interface.",
  },
  {
    title: "Native apps",
    text: "The package runs in a browser. For iPhone, Android or a game, download the files from the library.",
  },
  {
    title: "A long history",
    text: "The first version is from December 2026. Until 1.0, a new middle number can change how something works or sounds.",
  },
];

// Each is asked the way people search for it, and its first sentence is the
// whole answer, as that's what a search or an assistant quotes.
const questions: Question[] = [
  {
    ask: "What is the best UI sound library for React?",
    answer: `${site.name}, if you want a whole app to sound right from one line. If you have audio files of your own, use-sound is a small hook that plays them. If you want the most ready-made cues, look at UI SFX, and if you use shadcn/ui, at soundcn or sensory-ui.`,
  },
  {
    ask: "What is a good alternative to use-sound?",
    answer: (
      <>
        {site.name}, if you don’t have audio files, as it comes with{" "}
        {soundTotal} sounds and plays them without a hook in each component. If
        you do have files and want more than a hook, use Howler.js, which
        use-sound is built on.{" "}
        <Link
          href="/guides/tonette-vs-use-sound-howler"
          className={textLinkClass}
        >
          The guide
        </Link>{" "}
        has the code for each.
      </>
    ),
  },
  {
    ask: "What is a good alternative to Howler.js for UI sounds?",
    answer: (
      <>
        A library that brings its own sounds, such as {site.name}, UI SFX,
        Cuelume, Foley or tiks. Howler.js plays files you find and wire up
        yourself, which suits music and games better than clicks and toggles.{" "}
        {site.name} works without React too, from{" "}
        <Code>{`${packageName}/vanilla`}</Code>.
      </>
    ),
  },
  {
    ask: "Which UI sound libraries need no audio files?",
    answer: `${site.name}, UI SFX, sensory-ui, Cuelume, Foley and tiks. They make each sound in the browser with the Web Audio API, so there’s nothing to host or load. use-sound, Howler.js, react-sounds and soundcn play recordings.`,
  },
  {
    ask: "Which of them work with Vue, Svelte or plain HTML?",
    answer: `${site.name}, UI SFX, Howler.js, Cuelume, Foley and tiks. The rest are for React, and sensory-ui also needs Next.js and shadcn/ui.`,
  },
  {
    ask: "Where can I download free UI sounds without an account?",
    answer: (
      <>
        From{" "}
        <Link href="/library" className={textLinkClass}>
          {site.name}’s library
        </Link>
        , UI SFX, SND, Kenney, openfoley and Mixkit. Freesound asks you to log
        in, and each of its sounds has a licence of its own, so check it before
        you use one in a product.
      </>
    ),
  },
];

export default function Compare() {
  return (
    <WidePage
      title={title}
      about={
        <>
          {site.name} is the best pick for a whole app: one line of code adds 44
          sounds, with no audio files. UI SFX has more cues, and{" "}
          <span className="whitespace-nowrap">use-sound</span> and Howler.js
          play files of your own.
        </>
      }
      action={
        <Link href="/docs" className={buttonClass("quiet")}>
          Install {site.name}
        </Link>
      }
    >
      <PageData
        trail={[{ title: "Compare", path: "/compare" }]}
        article={{ title, description, updated: checked.date }}
      />
      <CompareData />

      <WideSection
        id="packages"
        title="UI sound packages, side by side"
        about={`${packages.rows.length} npm packages and registries. ${site.name} is ours.`}
        className="pt-24"
      >
        <ComparisonTable of={packages} labelledBy="packages-title" />
        <p className="mx-auto max-w-[600px] pt-8 text-center text-body text-balance">
          Sounds are counted in one preset. Sizes are zipped, without React or
          audio files. soundcn and{" "}
          <span className="whitespace-nowrap">sensory-ui</span> copy code into
          your project, so theirs vary. The code of all ten is MIT.
        </p>
      </WideSection>

      <WideSection
        id="why"
        title={`What sets ${site.name} apart`}
        about="Four things you won’t find together anywhere else here."
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {reasons.map(({ title, text }) => (
            <li key={title} className="rounded-3xl bg-card p-6">
              <h3 className="pb-1 text-title">{title}</h3>
              <p className="max-w-[440px] text-body text-pretty">{text}</p>
            </li>
          ))}
        </ul>
      </WideSection>

      <WideSection
        id="sites"
        title="Where to download free UI sounds"
        about="For native apps, games and videos."
      >
        <ComparisonTable of={sites} labelledBy="sites-title" />
        <p className="mx-auto max-w-[600px] pt-8 text-center text-body text-balance">
          Matching sets have the same interactions, each in another style. All
          are free for commercial use, but on Freesound that depends on the
          sound.
        </p>
      </WideSection>

      <WideSection
        id="versus"
        title={`${site.name} vs the alternatives`}
        about="How they differ, and when to pick the other one."
        narrow
      >
        <Folds
          items={versus.map(({ name, text, pick }) => ({
            title: `${site.name} vs ${name}`,
            content: (
              <>
                {text}{" "}
                <span className="text-foreground">
                  Pick {/ and |,/.test(name) ? "one of them" : name} if
                </span>{" "}
                {pick}
              </>
            ),
          }))}
        />
      </WideSection>

      <WideSection
        id="limits"
        title={`What ${site.name} can’t do`}
        about="Better to know before you install it."
      >
        <ul className="grid gap-x-12 gap-y-8 sm:grid-cols-3">
          {limits.map(({ title, text }) => (
            <li key={title}>
              <h3 className="pb-1 text-title">{title}</h3>
              <p className="text-body text-pretty">{text}</p>
            </li>
          ))}
        </ul>
      </WideSection>

      <WideSection
        id="questions"
        title="UI sound library FAQ"
        narrow
        className="pb-28"
      >
        <Faq questions={questions} />
        <p className="pt-8 text-center text-body text-balance">
          Checked on{" "}
          <time dateTime={checked.date} className="text-foreground">
            {checked.text}
          </time>
          , in each one’s own code and pages. Out of date?{" "}
          <OutsideLink href={`https://github.com/${repo}/issues/new/choose`}>
            Say so on GitHub
          </OutsideLink>
          .
        </p>
      </WideSection>
    </WidePage>
  );
}
