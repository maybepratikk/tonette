import { buttonClass } from "@/components/button";
import { IconCupHot } from "@/components/icons";
import { linkClass, Links, Pages } from "@/components/links";
import { latest } from "@/lib/changelog";
import { stars } from "@/lib/counts";
import { author, supportUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/** The end of a page: who made this, how to thank them, and the other pages. */
export async function SiteFooter({
  menu,
}: {
  /**
   * The page's contents menu, if it has one. The footer then has only the
   * links that menu had no room for: on a crowded one, the home page's, that
   * goes by the window's height too.
   */
  menu?: "roomy" | "crowded";
}) {
  const crowded = menu === "crowded";
  const roomy = menu === "roomy";
  return (
    <footer
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t pt-4 text-[13px]/[1.5]",
        roomy && "nav:gap-x-5",
      )}
    >
      {!crowded && (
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
          !crowded && "order-last w-full",
          // Only llms.txt is left, so it goes beside who made this.
          roomy && "nav:order-none nav:mr-auto nav:w-auto",
        )}
      >
        {/* On a phone they're even rows, a kind each. */}
        <Pages
          version={latest()}
          className={cn(
            "flex-wrap gap-x-5 max-sm:w-full",
            crowded && "tall:hidden",
            roomy && "nav:hidden",
          )}
        />
        <Links
          stars={await stars()}
          className={cn(
            "gap-x-5",
            crowded && "taller:hidden",
            roomy && "nav:hidden",
          )}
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
