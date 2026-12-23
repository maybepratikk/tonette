import { buttonClass } from "@/components/button";
import { IconCupHot } from "@/components/icons";
import { linkClass, Links, Pages } from "@/components/links";
import { latest } from "@/lib/changelog";
import { stars } from "@/lib/counts";
import { author, supportUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/** The end of a page: who made this, how to thank them, and the other pages. */
export async function SiteFooter({
  underContents = false,
}: {
  /** For the home page: only the links the contents menu had no room for. */
  underContents?: boolean;
}) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t pt-4 text-[13px]/[1.5]">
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
      <div
        className={cn(
          "flex flex-wrap gap-x-5",
          !underContents && "order-last w-full",
        )}
      >
        {/* On a phone they're two even rows. */}
        <Pages
          version={latest()}
          className={cn(
            "gap-x-5 max-sm:w-full",
            underContents && "tall:hidden",
          )}
        />
        <Links
          stars={await stars()}
          className={cn("gap-x-5", underContents && "taller:hidden")}
        />
        <a href="/llms.txt" className={linkClass}>
          llms.txt
        </a>
      </div>
      <a
        href={supportUrl}
        target="_blank"
        rel="noreferrer"
        className={buttonClass("quiet", "pl-3")}
      >
        <IconCupHot size={16} />
        Buy me a coffee
      </a>
    </footer>
  );
}
