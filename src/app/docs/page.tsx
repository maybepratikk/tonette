import Link from "next/link";
import type { ReactNode } from "react";
import { ByHand, ForAgent } from "@/components/page/docs-setup";
import { OutsideLink, textLinkClass } from "@/components/page/outside-link";
import type { Section } from "@/components/page/section-nav";
import {
  Code,
  CodeBlock,
  Entry,
  New,
  TextSection,
} from "@/components/page/text";
import { TextPage } from "@/components/page/text-page";
import { soundTotal } from "@/lib/site/facts";
import { sets } from "@/lib/library/library";
import { pageMetadata } from "@/lib/site/page-metadata";
import { guides, site } from "@/lib/site/site";

export const metadata = pageMetadata({
  title: "Docs",
  tab: "Tonette Docs: Zero-Dependency Web Audio UI Sounds for React and Next.js",
  description: `How to add UI sound effects to your React app with ${site.name}: install it, tune the sounds, play them from your code and let people mute them.`,
  path: "/docs",
});

const sections = [
  {
    id: "getting-started",
    title: "Getting started",
    items: [
      { id: "install", title: "Install" },
      { id: "by-hand", title: "By hand" },
      { id: "tune-it", title: "Tune it" },
    ],
  },
  {
    id: "the-sounds",
    title: "The sounds",
    items: [
      { id: "by-itself", title: "What plays by itself" },
      { id: "the-others", title: "Where the others go" },
    ],
  },
  {
    id: "in-your-code",
    title: "In your code",
    items: [
      { id: "play", title: "Play a sound" },
      { id: "one-thing", title: "Give one thing its sound" },
      { id: "change-the-set", title: "Change the set" },
      { id: "a-preset", title: "A preset from the library" },
      { id: "mute", title: "Let people mute it" },
      { id: "without-react", title: "Without React" },
    ],
  },
  {
    id: "live",
    title: "Once it’s live",
    items: [
      { id: "production", title: "In production" },
      { id: "update", title: "Update" },
    ],
  },
  { id: "more-guides", title: "More guides" },
] as const satisfies Section[];

type PartId = Extract<
  (typeof sections)[number],
  { items: unknown }
>["items"][number]["id"];

const titles = new Map<string, string>(
  sections.flatMap((section) => [
    [section.id, section.title] as const,
    ...("items" in section
      ? section.items.map(({ id, title }) => [id, title] as const)
      : []),
  ]),
);

/** One of the menu's sections, with the title it has there. */
function Chapter({
  id,
  children,
}: {
  id: (typeof sections)[number]["id"];
  children: ReactNode;
}) {
  return (
    <TextSection id={id} title={titles.get(id)!}>
      {children}
    </TextSection>
  );
}

/** What a section opens to in the menu. */
function Part({
  id,
  about,
  children,
}: {
  id: PartId;
  about: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-3"
    >
      <div>
        <h3 id={`${id}-title`} className="text-sm/[1.5]">
          {titles.get(id)}
        </h3>
        <p className="text-body text-pretty">{about}</p>
      </div>
      {children}
    </section>
  );
}

/** The sounds that play by themselves, and what plays them. */
const usual = [
  ["Tap", "A button or a menu item"],
  ["Toggle", "A switch, lower for off"],
  ["Check", "A checkbox, lower when it’s cleared"],
  ["Select", "A radio, a tab or an option"],
  ["Open", "A menu or a popover, lower as it closes"],
  ["Dialog", "A dialog or a drawer, lower as it closes"],
  ["Expand", "An accordion, lower as it closes"],
  ["Tick", "A slider, higher towards the end"],
];

/** Some of the others, and what they're for. The README has all of them. */
const moments = [
  ["Success", "A save or a payment worked"],
  ["Failure", "It didn’t"],
  ["Error", "A field is missing or wrong"],
  ["Copy", "Something is on the clipboard"],
  ["Send", "A message, an invite or a form is on its way"],
  ["Delete, Undo", "Something is removed, or comes back"],
  ["Notify", "A notification comes in"],
];

function Rows({ of }: { of: string[][] }) {
  return (
    <dl className="mt-1 flex flex-col gap-2 text-body">
      {of.map(([label, about]) => (
        <Entry key={label} label={label}>
          {about}
        </Entry>
      ))}
    </dl>
  );
}

const guide = (name: string) => `${guides}/docs/${name}.md`;

export default function Docs() {
  return (
    <TextPage
      path="/docs"
      title="Tonette docs"
      about="From one line to an app with its own sounds. This is what most people need, and the guides at the end have the rest."
      sections={sections}
      className="gap-20"
    >
      <Chapter id="getting-started">
        <div className="flex flex-col gap-10">
          <Part
            id="install"
            about="Paste this to your coding agent, in your own project. It installs the package, adds one line and goes through your app for the moments that need a sound of their own."
          >
            <ForAgent />
          </Part>
          <Part
            id="by-hand"
            about="Run this in your app’s folder, then add two lines to the file that wraps every page, and two to your config. It needs React 18 or newer, and there’s a line for everything else."
          >
            <ByHand />
            <p className="text-body text-pretty">
              With Vite, the config gets <Code>tonette()</Code> from{" "}
              <Code>{`"tonette/vite"`}</Code>, in its plugins.
            </p>
            <p className="text-body text-pretty">
              Then press something. If it’s silent,{" "}
              <OutsideLink href={guide("troubleshooting")}>
                Troubleshooting
              </OutsideLink>{" "}
              says why.
            </p>
          </Part>
          <Part
            id="tune-it"
            about="There’s a small button at the bottom right of your app now, only on localhost. It opens the panel, and everything in it can be undone."
          >
            <dl className="mt-1 flex flex-col gap-3.5 text-body">
              <Entry label="Preset">
                Changes all {soundTotal} sounds at once. Pick the one that suits
                your app, like Glass or Soft.
              </Entry>
              <Entry label="Sliders">
                Pitch, length, loudness, brightness and room, for when the set
                is nearly right.
              </Entry>
              <Entry label="Select">
                Press it, click anything in your app and choose its sound, or
                none.
              </Entry>
              <Entry label="Missing sounds">
                Lists what has no fitting sound yet, like a Delete button that
                only taps. Press one to give it the sound.
              </Entry>
              <Entry label="Save">
                Your changes stay in your browser until they’re in your code.
                This puts them there. What it can’t be certain about, Copy
                prompt has for your agent.
              </Entry>
            </dl>
          </Part>
        </div>
      </Chapter>

      <Chapter id="the-sounds">
        <div className="flex flex-col gap-10">
          <Part
            id="by-itself"
            about="It goes by what an element is, not by which library made it. One action plays one sound."
          >
            <Rows of={usual} />
            <p className="mt-1 text-body text-pretty">
              Links, typing and hovering are silent.{" "}
              <Code>{"<Sounds links typing hover />"}</Code> turns them on.
            </p>
          </Part>
          <Part
            id="the-others"
            about="These are for moments that only your app knows about. Your agent puts them in when it sets up the package."
          >
            <Rows of={moments} />
            <p className="mt-1 text-body text-pretty">
              The{" "}
              <OutsideLink
                href={`${guides}/package/README.md#where-each-sound-goes`}
              >
                README
              </OutsideLink>{" "}
              has the moment for each of the {soundTotal}.
            </p>
          </Part>
        </div>
      </Chapter>

      <Chapter id="in-your-code">
        <div className="flex flex-col gap-10">
          <Part
            id="play"
            about="For what can’t be seen from outside, like whether a save worked."
          >
            <CodeBlock>
              {`import { play } from "tonette";\n\n`}
              <New>{`play((await save()) ? "success" : "failure");`}</New>
            </CodeBlock>
          </Part>
          <Part
            id="one-thing"
            about="When the press is the moment, name the sound on the element. It needs no handler, and it works in server components."
          >
            <CodeBlock>
              {"<button "}
              <New>{`data-sound="delete"`}</New>
              {">Delete</button>\n<button "}
              <New>{`data-sound="none"`}</New>
              {">Quiet</button>"}
            </CodeBlock>
          </Part>
          <Part
            id="change-the-set"
            about="What Save in the panel writes for you. What you leave out stays as it is."
          >
            <CodeBlock>
              {`import { Sounds, type Changes } from "tonette";\n\nconst changes: Changes = {\n`}
              <New>{`  all: { preset: "Glass", pitch: 2 },\n  tap: { decay: 90 },\n`}</New>
              {"};\n\n<Sounds changes={changes} />;"}
            </CodeBlock>
          </Part>
          <Part
            id="a-preset"
            about={
              <>
                The{" "}
                <Link href="/library" className={textLinkClass}>
                  library
                </Link>{" "}
                has {sets.length} presets, like a piano, a typewriter and water.
                One command puts one in your app and turns it on, and the panel
                tunes it like any other.
              </>
            }
          >
            <CodeBlock>
              <New>npx tonette@latest add upright</New>
            </CodeBlock>
            <p className="text-body text-pretty">
              Where it can’t be certain, it changes nothing in your code and
              says which lines to add.{" "}
              <OutsideLink
                href={`${guide("using-the-sounds")}#a-preset-from-the-library`}
              >
                More about presets
              </OutsideLink>
            </p>
          </Part>
          <Part
            id="mute"
            about="Not everyone wants sounds, so put this in your app’s settings. It’s a switch and a volume slider, and remembers what they choose."
          >
            <CodeBlock>
              {`import { SoundSettings } from "tonette";\n\n`}
              <New>{"<SoundSettings />;"}</New>
            </CodeBlock>
            <p className="text-body text-pretty">
              It has the font and colour of your page. For a control of your
              own, there’s{" "}
              <OutsideLink href={`${guide("toolbar")}#let-people-mute-it`}>
                useMuted and useVolume
              </OutsideLink>
              .
            </p>
          </Part>
          <Part
            id="without-react"
            about="For Vue, Svelte or no framework at all. Put it in the file that starts your app, and you have the same sounds and the same panel."
          >
            <CodeBlock>
              {`import { start } from "tonette/vanilla";\n\n`}
              <New>start();</New>
            </CodeBlock>
          </Part>
        </div>
      </Chapter>

      <Chapter id="live">
        <div className="flex flex-col gap-10">
          <Part
            id="production"
            about="There’s nothing to switch off. Your production build keeps the sounds, about 12 KB zipped, and leaves the panel out."
          />
          <Part
            id="update"
            about="Nothing updates by itself. The panel says when there’s a newer version. If you added the lines to your config, pressing Update there installs it."
          >
            <p className="text-body text-pretty">
              Without them, run <Code>npm install tonette@latest</Code> and
              start your dev server again.
            </p>
          </Part>
        </div>
      </Chapter>

      <Chapter id="more-guides">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry
            label={
              <OutsideLink href={guide("toolbar")}>The toolbar</OutsideLink>
            }
          >
            Everything the panel does, and what it can’t
          </Entry>
          <Entry
            label={
              <OutsideLink href={guide("using-the-sounds")}>
                Using the sounds
              </OutsideLink>
            }
          >
            Options, movement and sounds of your own
          </Entry>
          <Entry
            label={
              <OutsideLink href={guide("sounds")}>
                All {soundTotal} sounds
              </OutsideLink>
            }
          >
            What each one is for
          </Entry>
          <Entry
            label={
              <OutsideLink href={guide("troubleshooting")}>
                Troubleshooting
              </OutsideLink>
            }
          >
            No sound, the wrong one, or no panel
          </Entry>
          <Entry
            label={<OutsideLink href={guide("privacy")}>Privacy</OutsideLink>}
          >
            What it keeps in the browser, and what it asks npm
          </Entry>
        </dl>
        <p className="mt-2 text-body text-pretty">
          For a short answer, try the{" "}
          <Link href="/faq" className={textLinkClass}>
            FAQ
          </Link>
          . To see how it differs from other libraries,{" "}
          <Link href="/compare" className={textLinkClass}>
            compare
          </Link>{" "}
          them.
        </p>
      </Chapter>
    </TextPage>
  );
}
