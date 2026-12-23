import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { IconChevronLeftMedium } from "@/components/icons";
import { site } from "@/lib/site";

/** A page that's only read, in the same column as the home page. */
export function TextPage({
  title,
  about,
  children,
}: {
  title: string;
  about: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="px-4 pt-[max(100px,calc(env(safe-area-inset-top)+2rem))] pb-20 max-panel:pt-[max(56px,calc(env(safe-area-inset-top)+2rem))]">
      <div className="mx-auto flex w-full max-w-[480px] flex-col gap-14">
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
        <SiteFooter />
      </div>
    </main>
  );
}
