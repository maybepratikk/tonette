import Link from "next/link";
import { IconChevronLeftMedium } from "@/components/icons";
import { Playground } from "@/components/playground/playground";
import { Quiet } from "@/components/quiet";
import { SiteFooter } from "@/components/site-footer";
import { pageMetadata } from "@/lib/page-metadata";
import { site } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Playground",
  description:
    "CDs, bricks, marbles and more, each with its own sound effects. Play with them, then change how they sound.",
  path: "/playground",
  ownPicture: true,
});

// The column is in the middle of the page, and only moves over where the panel
// would cover it.
export default function PlaygroundPage() {
  return (
    <main className="pt-[max(100px,calc(env(safe-area-inset-top)+2rem))] pr-4 pb-20 pl-[max(1rem,env(safe-area-inset-left))] max-panel:pt-[max(56px,calc(env(safe-area-inset-top)+2rem))] max-panel:pb-[60dvh]">
      <div className="mx-auto flex max-w-[640px] flex-col gap-20 panel:mr-[max(calc(50%-320px),calc(368px+max(1rem,env(safe-area-inset-right))))]">
        <header className="flex flex-col gap-1">
          <Link
            href="/"
            className="mb-8 -ml-1 flex h-6.5 w-fit items-center gap-1.5 rounded-full pr-2 pl-1 text-[13px]/[1.5] text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground pointer-coarse:h-10"
          >
            <IconChevronLeftMedium size={18} />
            {site.name}
          </Link>
          <h1 className="text-title">Playground</h1>
          <p className="max-w-[480px] text-body text-pretty">
            Things to play with. The package makes every sound as you touch
            them, and the panel changes how they sound.
            <Quiet />
          </p>
        </header>
        <Playground />
        <SiteFooter />
      </div>
    </main>
  );
}
