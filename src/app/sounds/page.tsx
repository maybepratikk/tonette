import Link from "next/link";
import { MuteButton } from "@/components/mute-button";
import { OutsideLink, textLinkClass } from "@/components/outside-link";
import { PageData } from "@/components/page-data";
import { SoundCards } from "@/components/sound-cards";
import { Code, Entry, TextSection } from "@/components/text";
import { TextPage } from "@/components/text-page";
import { howTos, soundsPage } from "@/lib/how-to";
import { library } from "@/lib/library";
import { pageMetadata } from "@/lib/page-metadata";
import { guides } from "@/lib/site";
import { soundIds } from "@/lib/sounds";

const { path } = soundsPage;
const count = soundIds.length;

export const metadata = pageMetadata({
  title: "Free UI sound effects",
  description: `${count} free UI sound effects to play and download as WAV files: clicks, toggles, success, error, notifications and more. For any project, paid ones too.`,
  path,
});

export default function SoundsPage() {
  const groups = library();
  return (
    <TextPage
      path={path}
      title="Free UI sound effects"
      about={`${count} interface sounds that belong together. Choose how hard they hit, press one to hear it, and save it as a WAV file.`}
      sections={[
        ...groups.map(({ id, title }) => ({ id, title })),
        { id: "picking", title: "Picking one" },
        { id: "using", title: "Using them" },
      ]}
    >
      <PageData trail={[{ title: "Free UI sound effects", path }]} />
      <SoundCards groups={groups} />
      <MuteButton className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] size-10" />
      <TextSection id="picking" title="Picking one">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="Presses">
            One short note. Pressing Save is a Tap, and whether it worked is a
            Success or a Failure.
          </Entry>
          <Entry label="Good news">Rising notes, like Success.</Entry>
          <Entry label="Bad news">Falling notes, like Failure.</Entry>
          <Entry label="Heard often">
            The more often it plays, the shorter and quieter it should be.
          </Entry>
        </dl>
      </TextSection>
      <TextSection id="using" title="Using them">
        <dl className="flex flex-col gap-3.5 text-body">
          <Entry label="In a web app">
            Install the package, and buttons, switches and menus play by
            themselves. Pick Soft or Wood in its panel to get Soft or Hard from
            this page. The{" "}
            <Link href="/docs" className={textLinkClass}>
              docs
            </Link>{" "}
            say how, and there’s a guide for{" "}
            <Link href={howTos.next.path} className={textLinkClass}>
              Next.js
            </Link>
            .
          </Entry>
          <Entry label="On one button">
            Play a WAV file, or a sound by{" "}
            <OutsideLink href={`${guides}/docs/sounds.md`}>
              its name
            </OutsideLink>
            , such as <Code>{`play("success")`}</Code>.{" "}
            <Link href={howTos.click.path} className={textLinkClass}>
              Three ways in React
            </Link>
          </Entry>
          <Entry label="Elsewhere">
            The WAV files work in a video, a prototype or a native app.
          </Entry>
          <Entry label="Licence">
            <OutsideLink href={`${guides}/LICENSE`}>MIT</OutsideLink>, so
            they’re free in work you’re paid for too.
          </Entry>
        </dl>
      </TextSection>
    </TextPage>
  );
}
