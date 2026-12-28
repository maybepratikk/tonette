import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { Faq } from "@/components/faq";
import { IconArrowInbox } from "@/components/icons";
import { Across } from "@/components/library/across";
import { CommandButton } from "@/components/library/command";
import { DownloadLink } from "@/components/library/get";
import { KindLinks } from "@/components/library/kind-links";
import { PresetCard } from "@/components/library/preset-card";
import { SoundsData } from "@/components/library/library-data";
import { WholePreset } from "@/components/library/whole-preset";
import { MuteButton } from "@/components/mute-button";
import { OutsideLink, textLinkClass } from "@/components/outside-link";
import { PageData } from "@/components/page-data";
import { WidePage, WideSection } from "@/components/wide-page";
import {
  moments,
  packSize,
  pageOf,
  sets,
  type LibrarySet,
} from "@/lib/library";
import { near } from "@/lib/library-suggest";
import { pageMetadata } from "@/lib/page-metadata";
import { stories } from "@/lib/preset-stories";
import { guides, site } from "@/lib/site";
import { soundKinds, type SoundKind } from "@/lib/sound-kinds";

// A page for each preset, and one for each kind of sound that people search
// for. Everything on them is in the library too: these are the way in for
// someone who's after a piano, or a notification.

type Params = { params: Promise<{ set: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => [
  ...sets.map(({ id }) => ({ set: id })),
  ...soundKinds.map(({ slug }) => ({ set: slug })),
];

const presetTitle = ({ id, name }: LibrarySet) => {
  const { like } = stories[id];
  return like === name.toLowerCase()
    ? `${name} UI sounds`
    : `${name}: ${like} UI sounds`;
};

/** What each page is called, and what search results say about it. */
function words(slug: string) {
  const set = sets.find(({ id }) => id === slug);
  if (set)
    return {
      set,
      title: presetTitle(set),
      tab: `Free ${stories[slug].like} UI sounds, ${moments.length} that match: ${site.name}`,
      description: `${set.about} ${moments.length} free UI sounds, for ${set.suits}.`,
    };
  const kind = soundKinds.find((kind) => kind.slug === slug);
  if (!kind) return;
  return {
    kind,
    title: `${kind.title} sounds`,
    tab: `${kind.title} sound effects, free in ${sets.length} styles: ${site.name}`,
    description: `${kind.about} Free MP3s.`,
  };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { set } = await params;
  const page = words(set);
  if (!page) return {};
  const { title, tab, description } = page;
  return pageMetadata({ title, tab, description, path: `/library/${set}` });
}

const library = { title: "Library", path: "/library" };
const madeBy: Record<string, ReactNode> = {
  recorded: (
    <>
      It’s made from{" "}
      <OutsideLink href={`${guides}/docs/recordings.md`}>
        recordings
      </OutsideLink>{" "}
      of the real instruments and objects, all in the public domain.
    </>
  ),
  panel: `It’s also built into ${site.name}, so an app can have it without any files, by choosing it in the side panel.`,
};
const byCode = (
  <>
    Code makes all of it, without a recording, from{" "}
    <OutsideLink href={`${guides}/docs/library-sounds.md`}>
      what’s known about how such things sound
    </OutsideLink>
    .
  </>
);

function PresetPage({ set, title }: { set: LibrarySet; title: string }) {
  return (
    <WidePage
      title={title}
      about={`${set.about} For ${set.suits}.`}
      back={library}
      action={<MuteButton className="-mr-2" />}
      start={
        <div className="flex flex-wrap justify-center gap-2 pt-3">
          <CommandButton
            of={set.id}
            className="h-10 pr-4.5 pl-3.5 text-sm pointer-coarse:h-11"
          />
          <DownloadLink
            of={set.id}
            className={buttonClass(
              "quiet",
              "h-10 pr-4.5 pl-3.5 text-sm pointer-coarse:h-11",
            )}
          >
            <IconArrowInbox size={18} />
            Download, {packSize(set.id)}
          </DownloadLink>
        </div>
      }
    >
      <PageData trail={[library, { title: set.name, path: pageOf(set.id) }]} />
      <SoundsData
        path={pageOf(set.id)}
        name={title}
        sounds={moments.map(({ id, name }) => ({ set, id, name }))}
      />
      <WholePreset id={set.id} />
      <WideSection id="story" title="What you hear" narrow>
        <p className="mx-auto max-w-[600px] text-body text-balance">
          {stories[set.id].text} {madeBy[set.kind] ?? byCode}
        </p>
      </WideSection>
      <WideSection
        id="near"
        title="Close to it"
        about={
          <>
            Or{" "}
            <Link href="/library#describe" className={textLinkClass}>
              describe your app
            </Link>{" "}
            and hear four that fit.
          </>
        }
      >
        <div className="grid gap-3 lg:grid-cols-3">
          {near(set.id, 3).map((set) => (
            <PresetCard key={set.id} set={set} />
          ))}
        </div>
      </WideSection>
      <WideSection
        id="kinds"
        title="One sound, in every style"
        about={`${set.name} has a click, a notification and the rest. Hear each one beside the other presets.`}
        className="pb-28"
      >
        <KindLinks />
      </WideSection>
    </WidePage>
  );
}

function KindPage({ kind, title }: { kind: SoundKind; title: string }) {
  const [first] = kind.sounds;
  const { name } = moments.find(({ id }) => id === first)!;
  return (
    <WidePage
      title={title}
      about={kind.about}
      back={library}
      action={<MuteButton className="-mr-2" />}
    >
      <PageData trail={[library, { title, path: `/library/${kind.slug}` }]} />
      <SoundsData
        path={`/library/${kind.slug}`}
        name={title}
        sounds={sets.map((set) => ({ set, id: first, name }))}
      />
      <Across key={kind.slug} sounds={kind.sounds} real={kind.things} />
      <WideSection id="questions" title="Good to know" narrow>
        <Faq questions={kind.questions} />
      </WideSection>
      <WideSection
        id="kinds"
        title="More kinds of sound"
        about={
          <>
            Each preset in{" "}
            <Link href="/library" className={textLinkClass}>
              the library
            </Link>{" "}
            has all of them, in one style. Open one to hear the rest of its
            sounds.
          </>
        }
        className="pb-28"
      >
        <KindLinks but={kind.slug} />
      </WideSection>
    </WidePage>
  );
}

export default async function SetPage({ params }: Params) {
  const page = words((await params).set);
  if (!page) notFound();
  const { set, kind, title } = page;
  if (set) return <PresetPage set={set} title={title} />;
  return <KindPage kind={kind} title={title} />;
}
