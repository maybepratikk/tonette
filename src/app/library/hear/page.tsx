import type { Metadata } from "next";
import Link from "next/link";
import { Hear } from "@/components/library/hear";
import { MuteButton } from "@/components/page/mute-button";
import { textLinkClass } from "@/components/page/outside-link";
import { WidePage } from "@/components/page/wide-page";
import { moments, sets } from "@/lib/library/library";

// Where an agent in a terminal sends someone to listen to what it suggests, as
// in /library/hear?presets=upright,paper&sounds=click,success. It has nothing
// that the library doesn't, so search engines needn't have it.

export const metadata: Metadata = {
  title: "Hear the presets",
  robots: { index: false },
};

/** More than fits side by side isn't a choice any more. */
const MOST = 6;
const USUAL = ["click", "toggle-on", "success", "error"];

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function HearPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const asked = await searchParams;
  const some = (name: string, all: { id: string }[], most: number) => {
    const ids = String(asked[name] ?? "").split(",");
    return [...new Set(ids)]
      .filter((id) => all.some((one) => one.id === id))
      .slice(0, most);
  };
  const presets = some("presets", sets, MOST);
  const sounds = some("sounds", moments, 5);
  return (
    <WidePage
      title={presets.length ? "Pick the one you like" : "Nothing to hear here"}
      about={
        presets.length ? (
          <>
            Press each to listen. Copy your pick and paste it to your agent, or
            look through{" "}
            <Link href="/library" className={textLinkClass}>
              all {sets.length} presets
            </Link>
            .
          </>
        ) : (
          <>
            The link has none of the presets in it.{" "}
            <Link href="/library" className={textLinkClass}>
              See all {sets.length} of them
            </Link>
            .
          </>
        )
      }
      action={<MuteButton className="size-9 pointer-coarse:size-11" />}
    >
      <Hear presets={presets} sounds={sounds.length ? sounds : USUAL} />
    </WidePage>
  );
}
