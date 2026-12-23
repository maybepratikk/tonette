import { linkClass, Links, Pages } from "@/components/links";
import { author, supportUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/** The end of every page: who made this, and the pages about it. */
export function SiteFooter({
  linksAbove = false,
}: {
  /** They're under the contents already, where there's room for them. */
  linksAbove?: boolean;
}) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t pt-4 text-[13px]/[1.5]">
      <p className="text-muted-foreground">
        Made by{" "}
        <a
          href={author.href}
          target="_blank"
          rel="noreferrer"
          className="py-2 text-foreground"
        >
          {author.name}
        </a>
      </p>
      <div className="flex flex-wrap gap-x-5">
        <Pages className={cn("gap-x-5", linksAbove && "tall:hidden")} />
        <Links className={cn("gap-x-5", linksAbove && "taller:hidden")} />
        {supportUrl && (
          <a
            href={supportUrl}
            target="_blank"
            rel="noreferrer"
            className={linkClass}
          >
            Support
          </a>
        )}
      </div>
    </footer>
  );
}
