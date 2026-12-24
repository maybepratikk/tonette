import Link from "next/link";
import { MuteButton } from "@/components/mute-button";
import { OutsideLink, textLinkClass } from "@/components/outside-link";
import { PageData } from "@/components/page-data";
import { PageSounds } from "@/components/page-sounds";
import { SoundList } from "@/components/sound-list";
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
      about={`${count} interface sounds to play and save as WAV files, free for any project. Or install them in your app with one line, with no files at all.`}
      sections={[
        ...groups.map(({ id, title }) => ({ id, title })),
        { id: "picking", title: "Picking one" },
        { id: "using", title: "Using them" },
      ]}
    >
      <PageData trail={[{ title: "Free UI sound effects", path }]} />
      <PageSounds />
      <div className="-mb-6 flex items-center justify-between gap-4">
        <p className="text-body text-pretty">
          These are the sounds as they come. On the{" "}
          <Link href="/" className={textLinkClass}>
            homepage
          </Link>{" "}
          you can change them first.
        </p>
        <MuteButton className="size-8 shrink-0 pointer-coarse:size-10" />
      </div>
      {groups.map(({ id, title, sounds }) => (
        <TextSection key={id} id={id} title={title}>
          <SoundList sounds={sounds} />
        </TextSection>
      ))}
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
            Install the package, and buttons, switches and menus play these by
            themselves. The{" "}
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
            Play a WAV file or the sound’s name, such as{" "}
            <Code>{`play("success")`}</Code>.{" "}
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
