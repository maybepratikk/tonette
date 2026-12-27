import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronLeftMedium } from "@/components/icons";
import { SiteFooter } from "@/components/page/site-footer";
import { site } from "@/lib/site/site";
import { cn } from "@/lib/utils";

const bigClass = "font-[525] tracking-[-0.03em] text-balance";
export const h1Class = `text-[clamp(42px,6.4vw,72px)]/[0.92] ${bigClass}`;
export const h2Class = `text-[clamp(30px,4.5vw,42px)]/[1.1] ${bigClass}`;
/** Over one of a few things side by side, in line with what's in its card. */
export const h3Class = "px-4 text-title";

/**
 * What stays at the top of a wide page. On small screens it's as wide as the
 * screen, or Safari on iPhone shows the page above it, behind the clock. In an
 * app's own browser the clock can be over the page itself.
 */
export const topBarClass =
  "sticky top-0 z-20 grid items-center gap-x-6 bg-background pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 max-lg:-mr-[max(1rem,env(safe-area-inset-right))] max-lg:-ml-[max(1rem,env(safe-area-inset-left))] max-lg:pr-[max(1rem,env(safe-area-inset-right))] max-lg:pl-[max(1rem,env(safe-area-inset-left))] lg:grid-cols-[1fr_auto_1fr]";

/**
 * A page to look through, not one to read: 1120px wide, with a big centred
 * title, and a head of its own where the others have a contents menu.
 */
export function WidePage({
  title,
  about,
  back = { title: site.name, path: "/" },
  action,
  start,
  children,
}: {
  title: string;
  about: ReactNode;
  /** The page this one is under. */
  back?: { title: string; path: string };
  /** At the end of the head. */
  action?: ReactNode;
  /** Under the text, for what the page is there for. */
  start?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="pt-[max(24px,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-16 pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="mx-auto max-w-[1120px]">
        <nav
          aria-label="Page"
          className="flex h-10 items-center justify-between"
        >
          <Link
            href={back.path}
            className="-ml-[9.5px] flex h-8 items-center gap-1.5 rounded-full pr-2 pl-1 text-[13px]/[1.5] text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground pointer-coarse:h-10"
          >
            <IconChevronLeftMedium size={18} />
            {back.title}
          </Link>
          {action}
        </nav>
        <header className="mx-auto flex flex-col items-center gap-5 pt-[clamp(48px,9vw,104px)] text-center">
          <h1 className={h1Class}>{title}</h1>
          <p className="max-w-lg text-base/[1.5] text-balance text-muted-foreground">
            {about}
          </p>
          {start}
        </header>
        {children}
        <SiteFooter wide />
      </div>
    </main>
  );
}

/** A part of a wide page, with its title and a line under it in the middle. */
export function WideSection({
  id,
  title,
  about,
  narrow = false,
  className,
  children,
}: {
  id: string;
  title: string;
  about?: ReactNode;
  /** As wide as text to read, for what isn't a table or a grid. */
  narrow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("pt-28", narrow && "mx-auto max-w-[720px]", className)}
    >
      <div className="flex flex-col items-center gap-4 pb-10 text-center">
        <h2 id={`${id}-title`} className={h2Class}>
          {title}
        </h2>
        {about && (
          <p className="max-w-md text-base/[1.5] text-balance text-muted-foreground">
            {about}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
