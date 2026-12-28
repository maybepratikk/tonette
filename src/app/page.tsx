import Link from "next/link";
import { Christmas } from "@/components/christmas/christmas";
import { Examples } from "@/components/examples";
import { Checker } from "@/components/checker";
import { Downloads } from "@/components/downloads";
import { HowItWorks } from "@/components/how-it-works";
import { Install } from "@/components/install";
import { MatchSite } from "@/components/match-site";
import { MeltedName } from "@/components/melted-name";
import { PageSounds } from "@/components/page-sounds";
import { textLinkClass } from "@/components/outside-link";
import { Panel } from "@/components/panel";
import { QuickInstall } from "@/components/quick-install";
import { SectionNav, type Section } from "@/components/section-nav";
import { SiteFooter } from "@/components/site-footer";
import { SoundMotion } from "@/components/sound-motion";
import { Star } from "@/components/star";
import { TrackSounds } from "@/components/track-sounds";
import { StructuredData } from "@/components/structured-data";
import { Entry } from "@/components/text";
import { groups } from "@/lib/controls";
import { downloads, stars } from "@/lib/counts";
import { exampleGroups } from "@/lib/examples";
import { sets } from "@/lib/library";
import { mixControls } from "@/lib/set";
import { soundKinds } from "@/lib/sound-kinds";

/** A few kinds of sound people look for by name, linked from the introduction. */
const homeKinds = (
  [
    ["click-sounds", "click sounds"],
    ["notification-sounds", "notification sounds"],
    ["success-sounds", "success sounds"],
    ["error-sounds", "error sounds"],
  ] as const
).map(([slug, text]) => ({
  text,
  href: `/library/${soundKinds.find((kind) => kind.slug === slug)!.slug}`,
}));

/** What the contents menu lists. */
const sections: Section[] = [
  { id: "introduction", title: "Introduction" },
  ...exampleGroups.map(({ id, title, examples }) => ({
    id,
    title,
    items: examples.map(({ id, title }) => ({ id, title })),
  })),
  { id: "motion", title: "Sound and motion" },
  { id: "check", title: "Sound checker" },
  { id: "match", title: "Match a site" },
  { id: "how", title: "How it works" },
  { id: "install", title: "Install", lit: true },
  { id: "reference", title: "Reference" },
];

// One 480px column, set like a page of documentation, with the panel floating
// on its right. From the nav breakpoint the column sits in the middle of the
// screen, clear of both the contents and the panel; narrower, it's centred in
// the space the panel leaves. On phones the panel is a sheet at the bottom.
export default async function Home() {
  const downloaded = await downloads();
  return (
    <>
      <Christmas />
      <SectionNav sections={sections} menu="crowded" />
      <main className="pt-[max(100px,calc(env(safe-area-inset-top)+2rem))] pr-[max(1rem,env(safe-area-inset-right))] pb-40 pl-[max(1rem,env(safe-area-inset-left))] max-panel:pt-[max(56px,calc(env(safe-area-inset-top)+2rem))] max-nav:panel:pr-[calc(368px+max(1rem,env(safe-area-inset-right)))]">
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-20">
          <header id="introduction" className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <div className="flex h-6.5 items-baseline justify-between gap-4">
                <MeltedName />
                <div className="flex items-center gap-3.5">
                  {downloaded && <Downloads {...downloaded} />}
                  <Star stars={await stars()} />
                </div>
              </div>
              <p className="text-body text-pretty">
                An open source UI sound library for React, with UI sound effects
                for web apps. Design them for your website or app: press
                anything below to hear it and change it, and the others move
                with it, so they stay one set. Then install it, and tune the
                sounds in your own app, on localhost. The ones it comes with
                need no audio files: they’re made by code as they play. Or hear
                them on CDs, bricks and marbles in the{" "}
                <Link href="/playground" className={textLinkClass}>
                  playground
                </Link>
                . For MP3s, the{" "}
                <Link href="/library" className={textLinkClass}>
                  library
                </Link>{" "}
                has{" "}
                <Link href={homeKinds[0].href} className={textLinkClass}>
                  {homeKinds[0].text}
                </Link>
                ,{" "}
                <Link href={homeKinds[1].href} className={textLinkClass}>
                  {homeKinds[1].text}
                </Link>
                ,{" "}
                <Link href={homeKinds[2].href} className={textLinkClass}>
                  {homeKinds[2].text}
                </Link>{" "}
                and{" "}
                <Link href={homeKinds[3].href} className={textLinkClass}>
                  {homeKinds[3].text}
                </Link>{" "}
                from every preset.
              </p>
            </div>
            <QuickInstall />
          </header>

          <Examples />

          <SoundMotion />

          <Checker />

          <MatchSite />

          <HowItWorks />

          <Install />

          <section
            id="reference"
            aria-labelledby="reference-title"
            className="flex flex-col gap-10"
          >
            <div className="flex flex-col gap-1">
              <h2 id="reference-title" className="text-title">
                Reference
              </h2>
              <p className="text-body text-pretty">
                What each control in the panel does. Double-click a slider to
                put it back, or click its value to type one. Some appear only
                once another is turned up.
              </p>
            </div>
            <div className="flex flex-col gap-4">
              <h3 className="border-b pb-3 text-sm/[1.5]">
                All sounds
                <span className="ml-2 text-muted-foreground">
                  First in the panel’s list.
                </span>
              </h3>
              <p className="text-body text-pretty">
                A preset gives all of them its character, and the sliders move
                each from where it is, so they change together and still differ.
                They stay within what’s comfortable to hear. The list has all{" "}
                {sets.length} presets of the{" "}
                <Link href="/library" className={textLinkClass}>
                  library
                </Link>
                , such as a piano and a typewriter. Point at one to hear it.
              </p>
              <dl className="flex flex-col gap-2 text-body">
                {mixControls.map(({ key, label, about }) => (
                  <Entry key={key} label={label}>
                    {about}
                  </Entry>
                ))}
              </dl>
            </div>
            <div className="flex flex-col gap-4">
              <h3 className="border-b pb-3 text-sm/[1.5]">
                One sound
                <span className="ml-2 text-muted-foreground">
                  The rest of the set moves with it.
                </span>
              </h3>
              <p className="text-body text-pretty">
                Every setting is linked. Raise the pitch of Tap and all of them
                rise by as much, still on one scale and one beat. A choice, like
                the wave, changes on the sounds that came with the same one. To
                change one sound alone, press the link beside a setting: that
                setting is then detached, and nothing else moves it. Press it
                again to link it, and it keeps its difference. Sounds with
                something detached have a dot in the list. Reset puts one back
                in line, and Clear edits all of them.
              </p>
            </div>
            {groups.map(({ id, name, about, controls }) => (
              <div key={id} className="flex flex-col gap-4">
                <h3 className="border-b pb-3 text-sm/[1.5]">
                  {name}
                  <span className="ml-2 text-muted-foreground">{about}</span>
                </h3>
                <dl className="flex flex-col gap-2 text-body">
                  {controls.map(({ key, label, about }) => (
                    <Entry key={key} label={label}>
                      {about}
                    </Entry>
                  ))}
                </dl>
              </div>
            ))}
          </section>

          <SiteFooter />
        </div>
      </main>
      <Panel />
      <PageSounds />
      <TrackSounds />
      <StructuredData />
    </>
  );
}
