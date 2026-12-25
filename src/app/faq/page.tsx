import Link from "next/link";
import type { ReactNode } from "react";
import { OutsideLink, textLinkClass } from "@/components/outside-link";
import { Code, New, TextSection } from "@/components/text";
import { TextPage } from "@/components/text-page";
import { pageMetadata } from "@/lib/page-metadata";
import { guides, repo, site } from "@/lib/site";

export const metadata = pageMetadata({
  title: "FAQ",
  tab: "UI Sound Effects in React and Web Audio API: Tonette FAQ",
  description: `Short answers about ${site.name}: what it costs, what it works with, how much it adds, why there’s no sound, and how people mute it.`,
  path: "/faq",
});

/** The words of an answer, for the FAQ structured data. */
function plain(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plain).join("");
  if (typeof node === "object" && "props" in node) {
    return plain((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

/** A link to another page of this site. */
function To({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={textLinkClass}>
      {children}
    </Link>
  );
}

const topics: {
  id: string;
  title: string;
  questions: { ask: string; answer: ReactNode }[];
}[] = [
  {
    id: "before-you-install",
    title: "Before you install",
    questions: [
      {
        ask: "What is Tonette?",
        answer:
          "44 interface sounds for your web app, and a panel to tune them in. You add one line, and buttons, switches, tabs, menus and dialogs sound by themselves.",
      },
      {
        ask: "Is it free?",
        answer:
          "Yes, in work you’re paid for too. It’s open source, under the MIT licence, with no account and no key.",
      },
      {
        ask: "Does it work with my app?",
        answer: (
          <>
            If it’s made with React 18 or newer, yes. It’s tested with Next.js
            and Vite. Vue, Svelte and plain pages work too, with{" "}
            <To href="/docs#without-react">a line of their own</To>.
          </>
        ),
      },
      {
        ask: "How much does it add?",
        answer:
          "About 11 KB zipped, or 17 if you change the whole set. It has no dependencies and no audio files, and your production build leaves the panel out.",
      },
      {
        ask: "Do I need to know about sound?",
        answer:
          "No. Pick one of the nine presets, and stop there if you like it. All 44 share one scale and one beat, so they already go together.",
      },
      {
        ask: "How is it different from other sound libraries?",
        answer: (
          <>
            Most give you files and a function to play them. This one works out
            what was pressed and plays the sound for it.{" "}
            <To href="/compare">Compare them</To> side by side.
          </>
        ),
      },
    ],
  },
  {
    id: "in-your-app",
    title: "In your app",
    questions: [
      {
        ask: "Why is there no sound?",
        answer: (
          <>
            Press something first, as browsers keep a page silent until someone
            does. Then check that nothing is muted, and that{" "}
            <Code>{"<Sounds />"}</Code> is in the file that wraps every page.{" "}
            <OutsideLink
              href={`${guides}/docs/troubleshooting.md#theres-no-sound-at-all`}
            >
              More reasons
            </OutsideLink>
          </>
        ),
      },
      {
        ask: "Why does one thing stay silent?",
        answer: (
          <>
            It’s probably a <Code>div</Code> with a click handler. Make it a{" "}
            <Code>button</Code>, which also makes it work with a keyboard, or
            give it a <Code>data-sound</Code>. Links and typing are silent until
            you ask for them. <New>Missing sounds</New> in the panel lists the
            ones on your page.
          </>
        ),
      },
      {
        ask: "How do I change the sound of one thing?",
        answer: (
          <>
            Press <New>Select</New> in the panel, click it in your app and
            choose. It’s for all of its kind, or just that one.
          </>
        ),
      },
      {
        ask: "How do I keep what I changed?",
        answer: (
          <>
            Press <New>Save</New>, and it’s in your code. That takes the{" "}
            <To href="/docs#by-hand">two lines in your config</To>. Without
            them, press <New>Copy prompt</New> and paste it to your coding
            agent.
          </>
        ),
      },
      {
        ask: "Can I play a sound from my code?",
        answer: (
          <>
            Yes, with <Code>{`play("success")`}</Code>. It’s for what can’t be
            seen from outside, like whether a save worked.
          </>
        ),
      },
      {
        ask: "How do I update it?",
        answer: (
          <>
            The panel’s button gets a dot when a newer version is out. With the{" "}
            <To href="/docs#by-hand">two lines in your config</To>, pressing{" "}
            <New>Update</New> does all of it. Without them it copies the command
            for you to run.
          </>
        ),
      },
    ],
  },
  {
    id: "the-people-who-use-it",
    title: "The people who use it",
    questions: [
      {
        ask: "Won’t sounds annoy them?",
        answer: (
          <>
            Some people never want any, so give them{" "}
            <To href="/docs#mute">a switch and a volume slider</To>. They’re one
            line, and what people choose is remembered. For everyone else, the
            more often a sound plays, the shorter and quieter it is.
          </>
        ),
      },
      {
        ask: "Does it work on phones?",
        answer:
          "Yes, it’s tested on real ones. An iPhone that’s set to silent also silences web pages.",
      },
      {
        ask: "Does it track anyone?",
        answer: (
          <>
            No. A live app sends nothing anywhere. While you build, the panel
            asks npm for the newest version. This website counts visits and
            presses, but never what you type.{" "}
            <OutsideLink href={`${guides}/docs/privacy.md`}>
              Privacy
            </OutsideLink>{" "}
            has the details.
          </>
        ),
      },
    ],
  },
  {
    id: "on-this-website",
    title: "On this website",
    questions: [
      {
        ask: "Do my changes here end up in my app?",
        answer:
          "No, the panel here is just an example. Your app gets its own, on localhost, and that’s where you make the sounds yours.",
      },
      {
        ask: "What does Match do?",
        answer:
          "It reads the corners, timing, easing, spacing and lightness of a page, and makes a set that suits it: square corners click, round ones hum.",
      },
      {
        ask: "Can I use the sounds in a video or a native app?",
        answer: (
          <>
            Yes. Open a sound in the panel on the homepage and press{" "}
            <New>WAV</New>. The file has what you changed there.
          </>
        ),
      },
    ],
  },
];

export default function Faq() {
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: topics.flatMap(({ questions }) =>
      questions.map(({ ask, answer }) => ({
        "@type": "Question",
        name: ask,
        acceptedAnswer: {
          "@type": "Answer",
          text: plain(answer).replace(/\s+/g, " ").trim(),
        },
      })),
    ),
  };
  return (
    <TextPage
      path="/faq"
      title="UI sound effects in React and Web Audio API: FAQ"
      about={
        <>
          Short answers to what people ask before and after they install it. The{" "}
          <To href="/docs">docs</To> have the long ones.
        </>
      }
      sections={topics.map(({ id, title }) => ({ id, title }))}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faq).replace(/</g, "\\u003c"),
        }}
      />
      {topics.map(({ id, title, questions }) => (
        <TextSection key={id} id={id} title={title}>
          <div className="flex flex-col gap-6">
            {questions.map(({ ask, answer }) => (
              <div key={ask} className="flex flex-col gap-1">
                <h3 className="text-sm/[1.5]">{ask}</h3>
                <p className="text-body text-pretty">{answer}</p>
              </div>
            ))}
          </div>
        </TextSection>
      ))}
      <p className="text-body text-pretty">
        Yours isn’t here?{" "}
        <OutsideLink
          href={`https://github.com/${repo}/issues/new?template=bug_report.yml`}
        >
          Ask on GitHub
        </OutsideLink>
        , and say what you pressed, what you heard, and which browser and
        framework you use.
      </p>
    </TextPage>
  );
}
