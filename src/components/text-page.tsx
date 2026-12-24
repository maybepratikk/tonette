import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronLeftMedium } from "@/components/icons";
import { SectionNav, type Section } from "@/components/section-nav";
import { SiteFooter } from "@/components/site-footer";
import { latest } from "@/lib/changelog";
import { stars } from "@/lib/counts";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * A page that's only read, in the same column as the home page, with the same
 * menu beside it.
 */
export async function TextPage({
  path,
  title,
  about,
  sections = [],
  className,
  children,
}: {
  path: string;
  title: string;
  about: ReactNode;
  /** What the menu lists above the other pages. */
  sections?: Section[];
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <SectionNav
        sections={sections}
        menu="roomy"
        path={path}
        version={latest()}
        stars={await stars()}
      />
      <main className="px-4 pt-[max(100px,calc(env(safe-area-inset-top)+2rem))] pb-20 max-panel:pt-[max(56px,calc(env(safe-area-inset-top)+2rem))]">
        <div
          className={cn(
            "mx-auto flex w-full max-w-[480px] flex-col gap-14",
            className,
          )}
        >
          <header className="flex flex-col gap-1">
            <Link
              href="/"
              className="mb-8 -ml-1 flex h-6.5 w-fit items-center gap-1.5 rounded-full pr-2 pl-1 text-[13px]/[1.5] text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground pointer-coarse:h-10"
            >
              <IconChevronLeftMedium size={18} />
              {site.name}
            </Link>
            <h1 className="text-title">{title}</h1>
            <p className="text-body text-balance">{about}</p>
          </header>
          {children}
          <SiteFooter menu="roomy" />
        </div>
      </main>
    </>
  );
}
