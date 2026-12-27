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
import { howTos } from "@/lib/site/how-to";
import { pageMetadata } from "@/lib/site/page-metadata";
import { guides, packageName, site } from "@/lib/site/site";

const guide = howTos.next;

export const metadata = pageMetadata(guide);

const sections = [
  { id: "app-router", title: "App Router" },
  { id: "pages-router", title: "Pages Router" },
  { id: "one-element", title: "One element" },
  { id: "results", title: "When something worked" },
  { id: "mute", title: "Let people mute it" },
  { id: "silent", title: "If it’s silent" },
];

export default function NextjsUiSounds() {
  return (
    <GuidePage
      guide={guide}
      about={
        <>
          Run <Code>npm install {packageName}</Code>, then add{" "}
          <Code>{"<Sounds />"}</Code> to your root layout. Buttons, switches,
          tabs, menus and dialogs then play by themselves, with no audio files.
        </>
      }
      sections={sections}
    >
      <TextSection id="app-router" title="App Router">
        <p className="text-body text-pretty">
          It goes in <Code>app/layout.tsx</Code>, inside the body. The layout
          stays a server component, so don’t add <Code>{`"use client"`}</Code>.
        </p>
        <CodeBlock>
          <New>{`import { Sounds } from "${packageName}";`}</New>
          {`\n\nexport default function RootLayout({\n  children,\n}: {\n  children: React.ReactNode;\n}) {\n  return (\n    <html lang="en">\n      <body>\n        {children}\n`}
          <New>{"        <Sounds />\n"}</New>
          {"      </body>\n    </html>\n  );\n}"}
        </CodeBlock>
        <p className="text-body text-pretty">
          Start your app and press a button. A small panel at the bottom right
          changes the sounds while you listen. It’s only there in development.
        </p>
      </TextSection>

      <TextSection id="pages-router" title="Pages Router">
        <p className="text-body text-pretty">
          The same line goes in <Code>pages/_app.tsx</Code>, after the page.
        </p>
        <CodeBlock>
          {`import type { AppProps } from "next/app";\n`}
          <New>{`import { Sounds } from "${packageName}";`}</New>
          {`\n\nexport default function App({ Component, pageProps }: AppProps) {\n  return (\n    <>\n      <Component {...pageProps} />\n`}
          <New>{"      <Sounds />\n"}</New>
          {"    </>\n  );\n}"}
        </CodeBlock>
      </TextSection>

      <TextSection id="one-element" title="One element">
        <p className="text-body text-pretty">
          Name the sound on the element. It’s only an attribute, so it works in
          server components too.
        </p>
        <CodeBlock>
          {"<button "}
          <New>{`data-sound="delete"`}</New>
          {">Delete</button>\n<button "}
          <New>{`data-sound="none"`}</New>
          {">Quiet</button>"}
        </CodeBlock>
        <p className="text-body text-pretty">
          Here are{" "}
          <OutsideLink href={`${guides}/docs/sounds.md`}>
            all the names
          </OutsideLink>
          , and you can hear each sound on the{" "}
          <Link href="/" className={textLinkClass}>
            homepage
          </Link>
          .
        </p>
      </TextSection>

      <TextSection id="results" title="When something worked">
        <p className="text-body text-pretty">
          Only your code knows whether a server action worked. Play the result
          in the client component that calls it.
        </p>
        <CodeBlock>
          {`"use client";\n\n`}
          <New>{`import { play } from "${packageName}";\n`}</New>
          {`import { save } from "./actions"; // Gives true or false\n\nexport function SaveButton() {\n  return (\n    <button\n      onClick={async () => {\n`}
          <New>{`        play((await save()) ? "success" : "failure");\n`}</New>
          {"      }}\n    >\n      Save\n    </button>\n  );\n}"}
        </CodeBlock>
      </TextSection>

      <TextSection id="mute" title="Let people mute it">
        <p className="text-body text-pretty">
          Not everyone wants sounds. This remembers what they choose in their
          browser.
        </p>
        <CodeBlock>
          {`"use client";\n\nimport { useMuted } from "${packageName}";\n\nexport function MuteButton() {\n`}
          <New>{"  const [muted, setMuted] = useMuted();\n"}</New>
          {`  return (\n    <button onClick={() => setMuted(!muted)}>\n      {muted ? "Turn sounds on" : "Turn sounds off"}\n    </button>\n  );\n}`}
        </CodeBlock>
      </TextSection>

      <TextSection id="silent" title="If it’s silent">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="On load">
            Browsers keep a page silent until someone presses something.
          </Entry>
          <Entry label="A next/link">
            Links are silent unless you ask: <Code>{"<Sounds links />"}</Code>.
          </Entry>
          <Entry label="A div">
            One with only an <Code>onClick</Code> isn’t a control. Make it a{" "}
            <Code>button</Code>, or give it a <Code>data-sound</Code>.
          </Entry>
          <Entry label="Something else">
            <OutsideLink href={`${guides}/docs/troubleshooting.md`}>
              Troubleshooting
            </OutsideLink>{" "}
            goes by what you hear, or don’t.
          </Entry>
        </dl>
        <p className="text-body text-pretty">
          {site.name} is tested with Next.js 16 and React 19.3, on both routers.
          The{" "}
          <Link href="/docs" className={textLinkClass}>
            docs
          </Link>{" "}
          have a helper for your config that lets the panel install updates.
        </p>
      </TextSection>
    </GuidePage>
  );
}
