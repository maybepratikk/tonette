import { buttonClass } from "@/components/button";
import { IconCupHot } from "@/components/icons";
import { Links } from "@/components/links";
import { author, links, morePages, pages, supportUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The end of a page: the other pages, where else to find this, who made it and
 * how to thank them. On a phone the links are three columns, a kind each, and
 * the last one starts where the button under it does.
 */
export function SiteFooter({
  menu,
}: {
  /**
   * The page's contents menu, if it has one. The footer then leaves out the
   * pages that menu has. A crowded one, the home page's, has them only in a
   * high enough window.
   */
  menu?: "roomy" | "crowded";
}) {
  const crowded = menu === "crowded";
  return (
    <footer
      className={cn(
        "grid grid-cols-3 items-center gap-y-6 border-t pt-4 text-[13px]/[1.5] min-[22rem]:grid-cols-[1fr_1fr_auto] sm:flex sm:justify-between sm:gap-x-8 sm:gap-y-3",
        !crowded && "sm:flex-wrap",
      )}
    >
      <div
        className={cn(
          "contents sm:flex sm:flex-wrap sm:gap-x-5",
          !crowded && "sm:order-last sm:w-full",
        )}
      >
        <Links
          links={pages}
          className={cn(
            // A row of their own on a wider screen.
            "flex-col self-start sm:w-full sm:flex-row sm:gap-x-5",
            menu === "roomy" && "nav:hidden",
            crowded && "tall:hidden",
          )}
        />
        <Links
          links={[...morePages, { label: "llms.txt", href: "/llms.txt" }]}
          className="flex-col self-start sm:flex-row sm:gap-x-5"
        />
        <Links
          links={links.map((link) => ({
            ...link,
            // The home page has it at the top.
            className:
              crowded && link.label === "GitHub" ? "sm:hidden" : undefined,
          }))}
          className="flex-col self-start sm:flex-row sm:gap-x-5"
        />
      </div>
      <p
        className={cn(
          "text-muted-foreground min-[22rem]:col-span-2",
          crowded && "sm:hidden",
        )}
      >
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
      <a
        href={supportUrl}
        target="_blank"
        rel="noreferrer"
        className={buttonClass(
          "quiet",
          "col-span-2 justify-self-end pl-3 min-[22rem]:col-span-1",
        )}
      >
        <IconCupHot size={16} />
        Buy me a coffee
      </a>
    </footer>
  );
}
