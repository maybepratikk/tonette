import Link from "next/link";
import { CodeDemo, FileDemo, LibraryDemo } from "@/components/page/click-demos";
import { GuidePage } from "@/components/page/guide-page";
import { OutsideLink, textLinkClass } from "@/components/page/outside-link";
import { PageSounds } from "@/components/page/page-sounds";
import {
  Code,
  CodeBlock,
  Entry,
  New,
  TextSection,
} from "@/components/page/text";
import { howTos } from "@/lib/site/how-to";
import { pageMetadata } from "@/lib/site/page-metadata";
import { packageName, site } from "@/lib/site/site";

const guide = howTos.click;

export const metadata = pageMetadata(guide);

const sections = [
  { id: "file", title: "With an audio file" },
  { id: "web-audio", title: "Without a file" },
  { id: "whole-app", title: "For the whole app" },
  { id: "which", title: "Which one to pick" },
  { id: "before-you-ship", title: "Before you ship" },
];

export default function ReactButtonClickSound() {
  return (
    <GuidePage
      guide={guide}
      about="Play the sound in the button’s onClick. Use an Audio element if you have a file, or a few lines of Web Audio if you don’t. For every button in an app, use a library."
      sections={sections}
    >
      <PageSounds />
      <TextSection id="file" title="With an audio file">
        <p className="text-body text-pretty">
          Put the file in your <Code>public</Code> folder. If you need one, go
          to the{" "}
          <Link href="/" className={textLinkClass}>
            homepage
          </Link>
          , press Edit, pick a sound and download it. Here it’s called{" "}
          <Code>click.wav</Code>.
        </p>
        <CodeBlock>
          {`"use client";\n\nimport { useRef } from "react";\n\nexport function SaveButton() {\n  const click = useRef<HTMLAudioElement>(null);\n\n  function onClick() {\n`}
          <New>
            {`    click.current ??= new Audio("/click.wav");\n    click.current.currentTime = 0;\n    click.current.play().catch(() => {});\n`}
          </New>
          {`  }\n\n  return <button onClick={onClick}>Save</button>;\n}`}
        </CodeBlock>
        <FileDemo />
        <p className="text-body text-pretty">
          Setting <Code>currentTime</Code> to 0 starts it again when someone
          presses twice quickly. The file loads on the first press, so that one
          can be a little late.
        </p>
      </TextSection>

      <TextSection id="web-audio" title="Without a file">
        <p className="text-body text-pretty">
          The browser can make a click itself: a tone that drops in pitch and
          fades out in 80 milliseconds. There’s nothing to load.
        </p>
        <CodeBlock>
          {`let audio: AudioContext | undefined;\n\nexport function playClick() {\n`}
          <New>
            {`  audio ??= new AudioContext();\n  void audio.resume();\n  const now = audio.currentTime;\n  const tone = audio.createOscillator();\n  const level = audio.createGain();\n  tone.frequency.setValueAtTime(660, now);\n  tone.frequency.exponentialRampToValueAtTime(430, now + 0.02);\n  level.gain.setValueAtTime(0.2, now);\n  level.gain.exponentialRampToValueAtTime(0.001, now + 0.08);\n  tone.connect(level).connect(audio.destination);\n  tone.start(now);\n  tone.stop(now + 0.08);\n`}
          </New>
          {`}\n\n<button onClick={playClick}>Save</button>;`}
        </CodeBlock>
        <CodeDemo />
        <p className="text-body text-pretty">
          Make the audio context once and keep it, as here. Change 660 and 430
          for a higher or lower click, and 0.08 for a longer one.
        </p>
      </TextSection>

      <TextSection id="whole-app" title="For the whole app">
        <p className="text-body text-pretty">
          With {site.name}, buttons need no handler. Run{" "}
          <Code>npm install {packageName}</Code>, then add one component to the
          file that wraps every page.
        </p>
        <CodeBlock>
          <New>{`import { Sounds } from "${packageName}";\n\n<Sounds />;`}</New>
          {"\n\n<button>Save</button>\n<button "}
          <New>{`data-sound="delete"`}</New>
          {">Delete</button>"}
        </CodeBlock>
        <LibraryDemo />
        <p className="text-body text-pretty">
          Switches, tabs, menus and dialogs get sounds of their own too. The{" "}
          <Link href="/docs" className={textLinkClass}>
            docs
          </Link>{" "}
          have the rest, and there’s a guide for{" "}
          <Link href={howTos.next.path} className={textLinkClass}>
            Next.js
          </Link>
          .
        </p>
      </TextSection>

      <TextSection id="which" title="Which one to pick">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="Audio file">
            One or two buttons, and a sound you already have.
          </Entry>
          <Entry label="Web Audio">
            One or two buttons, no file, and you like to tune it in code.
          </Entry>
          <Entry
            label={
              <OutsideLink href="https://github.com/joshwcomeau/use-sound">
                use-sound
              </OutsideLink>
            }
          >
            Files of your own on many buttons, played with a hook.
          </Entry>
          <Entry label={site.name}>
            The whole app, with sounds that go together and no files.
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

      <TextSection id="before-you-ship" title="Before you ship">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="Silence first">
            Browsers{" "}
            <OutsideLink href="https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay">
              block sound
            </OutsideLink>{" "}
            until someone uses the page. A press counts, so a click sound works
            the first time. A sound as the page loads doesn’t.
          </Entry>
          <Entry label="A mute button">
            Some people never want sounds. Give them a way to turn them off, and
            remember it.
          </Entry>
          <Entry label="Short and quiet">
            It’s heard all day. Under a tenth of a second is plenty for a press.
          </Entry>
          <Entry label="Not on its own">
            Show what happened as well. Plenty of people have the sound off or
            can’t hear it.
          </Entry>
        </dl>
      </TextSection>
    </GuidePage>
  );
}
