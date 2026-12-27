import Link from "next/link";
import { GuidePage } from "@/components/page/guide-page";
import { OutsideLink, textLinkClass } from "@/components/page/outside-link";
import {
  Code,
  CodeBlock,
  Entry,
  New,
  TextSection,
} from "@/components/page/text";
import { soundTotal } from "@/lib/site/facts";
import { howTos } from "@/lib/site/how-to";
import { pageMetadata } from "@/lib/site/page-metadata";
import { packageName, site } from "@/lib/site/site";
import { cn } from "@/lib/utils";

const guide = howTos.vs;

export const metadata = pageMetadata(guide);

const sections = [
  { id: "side-by-side", title: "Side by side" },
  { id: "setup", title: "Setup" },
  { id: "size", title: "Bundle size" },
  { id: "which", title: "Which one to pick" },
  { id: "faq", title: "FAQ" },
];

const names = [
  site.name,
  "use-sound",
  "Howler.js",
  "react-sounds",
  "soundcn",
] as const;

/** What each one has, in the order of the names. */
const rows: [what: string, values: string[]][] = [
  ["Sounds included", [`${soundTotal}`, "Yours", "Yours", "72", "700+"]],
  ["Size, zipped", ["12 KB", "11 KB", "10 KB", "14 KB", "Varies"]],
  ["Plays by itself", ["Yes", "No", "No", "No", "No"]],
  ["Tuning panel", ["Yes", "No", "No", "No", "No"]],
  ["Made by code", ["Yes", "No", "No", "No", "No"]],
  ["Recordings", ["No", "Yes", "Yes", "Yes", "Yes"]],
  ["Mute is saved", ["Yes", "No", "No", "Yes", "No"]],
  ["Without React", ["Yes", "No", "Yes", "No", "No"]],
  ["Licence", ["MIT", "MIT", "MIT", "MIT", "Varies"]],
];

const DEPENDS = ["Yours", "Varies"];

function SideBySide() {
  return (
    <table
      aria-labelledby="side-by-side-title"
      className="w-full table-fixed border-separate border-spacing-0 text-center text-sm/[1.5]"
    >
      <thead>
        <tr className="*:border-b">
          <td className="w-[28%] sm:w-28" />
          {names.map((name, i) => (
            <th
              key={name}
              scope="col"
              className={cn(
                "h-29 pb-2.5 align-bottom text-[12px]/[16px] font-[525] sm:h-16 sm:text-[13px]/[18px]",
                !i && "w-[16%] rounded-t-3xl bg-card sm:w-16",
              )}
            >
              <span className="inline-block max-sm:rotate-180 max-sm:[writing-mode:vertical-rl] sm:w-min">
                {name}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([what, values]) => (
          <tr key={what} className="not-last:*:border-b">
            <th
              scope="row"
              className="h-10 text-left font-normal text-muted-foreground"
            >
              {what}
            </th>
            {values.map((value, i) => (
              <td
                key={names[i]}
                className={cn(
                  "relative",
                  !i && "bg-card [tr:last-child>&]:rounded-b-3xl",
                  DEPENDS.includes(value) && "text-muted-foreground",
                )}
              >
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function TonetteVsUseSoundHowler() {
  return (
    <GuidePage
      guide={guide}
      about="If you already have your own MP3 or WAV files and want playback control, use Howler.js, or use-sound if you want a React hook around Howler. If you want UI click, toggle and notification sounds across a React or Next.js app without hunting for audio files or wiring every button by hand, use Tonette."
      sections={sections}
    >
      <TextSection id="side-by-side" title="Side by side">
        <p className="text-body text-pretty">
          What each one comes with, before you add audio files of your own.
        </p>
        <SideBySide />
        <p className="text-body text-pretty">
          {site.name} is 17 KB if you change the whole set. Howler.js has a
          smaller core build, without 3D sound. soundcn’s size and licence
          depend on the sounds you add. Sizes are zipped, without React or audio
          files.
        </p>
      </TextSection>

      <TextSection id="setup" title="Setup">
        <p className="text-body text-pretty">
          With Howler.js or <Code>use-sound</Code>, you find or record your own
          MP3 or WAV files, drop them into <Code>public</Code>, import them, and
          attach a play call to each button or toggle you want to sound. That
          gives you full control over recorded audio, and it gets tedious when
          you just want an interface to feel responsive.
        </p>
        <p className="text-body text-pretty">
          With {site.name}, install the package and add{" "}
          <Code>{"<Sounds />"}</Code> once in your root layout:{" "}
          <Code>app/layout.tsx</Code> in Next.js, or <Code>src/App.tsx</Code>{" "}
          with Vite. Buttons, switches, checkboxes, tabs, menus, dialogs,
          accordions and sliders play by themselves, going by their roles and
          states.
        </p>
        <CodeBlock>
          <New>{`npm install ${packageName}`}</New>
          {`\n\n`}
          <New>{`import { Sounds } from "${packageName}";\n\n<Sounds />;`}</New>
        </CodeBlock>
        <p className="text-body text-pretty">
          For what isn’t tied to a press, such as a save finishing, call{" "}
          <Code>{`play("success")`}</Code>. To override or mute a specific
          element, add <Code>{`data-sound="delete"`}</Code> or{" "}
          <Code>{`data-sound="none"`}</Code>. In development, {site.name} brings
          a localhost tuning panel so you can adjust pitch and decay while you
          listen. Production builds leave the panel out.
        </p>
        <CodeBlock>
          {"<button "}
          <New>{`data-sound="delete"`}</New>
          {">Delete</button>\n<button "}
          <New>{`data-sound="none"`}</New>
          {">Quiet</button>"}
        </CodeBlock>
      </TextSection>

      <TextSection id="size" title="Bundle size">
        <p className="text-body text-pretty">
          {site.name} is 12 KB zipped without React, or 17 KB if you change the
          whole set. Every sound is synthesized in the browser with the Web
          Audio API as it plays, so there are no network requests for MP3 or WAV
          files, nothing to host in <Code>public</Code>, and no audio assets to
          preload before someone clicks.
        </p>
      </TextSection>

      <TextSection id="which" title="Which one to pick">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label={site.name}>
            You want your whole React or Next.js app to sound consistent from
            one line, with no audio files and a localhost panel to tune sounds
            by ear.
          </Entry>
          <Entry
            label={
              <OutsideLink href="https://github.com/joshwcomeau/use-sound">
                use-sound
              </OutsideLink>
            }
          >
            You already have audio files of your own, and want a small React
            hook to play them.
          </Entry>
          <Entry
            label={
              <OutsideLink href="https://github.com/goldfire/howler.js">
                Howler.js
              </OutsideLink>
            }
          >
            You are playing recordings, such as voice, music or ambient audio,
            or you need a framework-agnostic audio player.
          </Entry>
          <Entry
            label={
              <OutsideLink href="https://github.com/e3ntity/react-sounds">
                react-sounds
              </OutsideLink>
            }
          >
            You want ready-made audio files, like coins, chimes or rain, without
            searching for them yourself.
          </Entry>
          <Entry
            label={
              <OutsideLink href="https://github.com/kapishdima/soundcn">
                soundcn
              </OutsideLink>
            }
          >
            You use shadcn/ui, and want to pick from over 700 audio snippets
            copied directly into your codebase.
          </Entry>
        </dl>
        <p className="text-body text-pretty">
          There are more, and{" "}
          <Link href="/compare" className={textLinkClass}>
            Compare
          </Link>{" "}
          has them side by side.
        </p>
      </TextSection>

      <TextSection id="faq" title="FAQ">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm/[1.5]">
              Can I add UI sound effects to React without MP3 files?
            </h3>
            <p className="text-body text-pretty">
              Yes. {site.name} generates all {soundTotal} UI sounds at runtime
              using the Web Audio API, so you do not need any MP3, WAV or OGG
              files in your project.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm/[1.5]">
              What is the difference between use-sound and Howler.js?
            </h3>
            <p className="text-body text-pretty">
              <Code>use-sound</Code> is a React hook built on top of Howler.js.
              Both expect you to supply your own audio files and wire handlers
              yourself. Howler.js also works outside React.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm/[1.5]">
              Does {site.name} work with Next.js App Router and without React?
            </h3>
            <p className="text-body text-pretty">
              Yes. Place <Code>{"<Sounds />"}</Code> in{" "}
              <Code>app/layout.tsx</Code> for Next.js App Router, or import{" "}
              <Code>{`${packageName}/vanilla`}</Code> if you are not using
              React.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm/[1.5]">
              Why do browser UI sounds stay silent until the first click?
            </h3>
            <p className="text-body text-pretty">
              Browsers block audio until someone interacts with the page: a
              click, a tap or a key press. That applies to Web Audio API
              libraries and audio files alike.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm/[1.5]">
              How can users mute sounds in {site.name}?
            </h3>
            <p className="text-body text-pretty">
              Use the <Code>useMuted</Code> hook in React, or{" "}
              <Code>setMuted(true)</Code> anywhere else. The browser remembers
              the setting.
            </p>
          </div>
        </div>
      </TextSection>
    </GuidePage>
  );
}
