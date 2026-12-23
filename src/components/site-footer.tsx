import { linkClass, Links, Pages } from "@/components/links";
import { author, supportUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/** The site for language models, src/app/llms.txt. */
function ForModels({ className }: { className?: string }) {
  return (
    <a href="/llms.txt" className={cn(linkClass, className)}>
      llms.txt
    </a>
  );
}

/** The end of a page: who made this, and the pages about it. */
export function SiteFooter({
  underContents = false,
}: {
  /**
   * For the home page: only what the contents menu had no room for, and
   * nothing at all where it has room for everything.
   */
  underContents?: boolean;
}) {
  return (
    <footer
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t pt-4 text-[13px]/[1.5]",
        underContents && !supportUrl && "taller:hidden",
      )}
    >
      {!underContents && (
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
      )}
      {/* On a phone the other links fill their row. */}
      {!underContents && <ForModels className="sm:hidden" />}
      <div className="flex flex-wrap gap-x-5">
        <Pages className={cn("gap-x-5", underContents && "tall:hidden")} />
        <Links className={cn("gap-x-5", underContents && "taller:hidden")} />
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
        <ForModels className={underContents ? undefined : "max-sm:hidden"} />
      </div>
    </footer>
  );
}
