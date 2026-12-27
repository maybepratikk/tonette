import Link from "next/link";
import { buttonClass } from "@/components/button";
import { IconCupHot } from "@/components/icons";
import { Links } from "@/components/page/links";
import { LinkPreviews } from "@/components/previews/link-previews";
import {
  author,
  links,
  morePages,
  pages,
  site,
  supportUrl,
} from "@/lib/site/site";
import { cn } from "@/lib/utils";

const groups = [
  { name: "Product", links: pages },
  {
    name: "Resources",
    links: [...morePages, { label: "llms.txt", href: "/llms.txt" }],
  },
  { name: "Connect", links },
];

/** The logo, as in the browser tab (`icon.svg`). */
function Logo() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="size-5">
      <path
        fillRule="evenodd"
        d="M2 1.5a1.5 1.5 0 0 1 3 0V2a2 2 0 0 0 4 0v-.5a1.5 1.5 0 0 1 3 0V2a2 2 0 0 0 2 2h.5a1.5 1.5 0 0 1 0 3H14a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h.5a1.5 1.5 0 0 1 0 3H7a5 5 0 0 1-5-5V7.5a.5.5 0 0 0-.5-.5 1.5 1.5 0 0 1 0-3 .5.5 0 0 0 .5-.5ZM5 9a2 2 0 0 1 4 0v2a2 2 0 0 1-4 0Z"
      />
    </svg>
  );
}

/**
 * The end of every page, the same on all of them: what this is, every page in
 * three groups, and who made it. It's one grid, so the button at the end starts
 * where the last group does. A wide page has what this is beside the groups.
 */
export function SiteFooter({ wide = false }: { wide?: boolean }) {
  return (
    <footer
      className={cn(
        "grid grid-cols-3 gap-x-4 gap-y-10 border-t pt-10 text-[13px]/[1.5] min-[22rem]:grid-cols-[1fr_1fr_auto]",
        wide && "md:grid-cols-[1fr_auto_auto_auto] md:gap-x-20 md:gap-y-16",
      )}
    >
      <div
        className={cn(
          "col-span-full flex flex-col items-start gap-3",
          wide && "md:col-span-1",
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-2 rounded-full text-sm/[1.5] font-[525]"
        >
          <Logo />
          {site.name}
        </Link>
        <p className="text-body text-balance">
          UI sound effects for websites and apps.
        </p>
      </div>
      <nav aria-label="All pages" className="contents">
        {groups.map(({ name, links }) => (
          <div key={name}>
            <p className="pb-1.5 font-[525]">{name}</p>
            <Links links={links} label={name} className="flex-col" />
          </div>
        ))}
      </nav>
      <div className="col-span-full grid grid-cols-subgrid items-center border-t pt-5">
        <LinkPreviews
          only={["pratik"]}
          className={cn(
            "text-muted-foreground min-[22rem]:col-span-2",
            wide && "md:col-span-3",
          )}
        >
          <p className="whitespace-nowrap">
            Made by{" "}
            <a
              href={author.href}
              target="_blank"
              rel="noreferrer"
              data-preview="pratik"
              className="py-2 text-foreground"
            >
              {author.name}
            </a>
          </p>
        </LinkPreviews>
        <a
          href={supportUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonClass(
            "quiet",
            cn(
              "col-span-2 justify-self-end pl-3 min-[22rem]:col-span-1",
              wide && "md:col-span-1",
            ),
          )}
        >
          <IconCupHot size={16} />
          Buy me a coffee
        </a>
      </div>
    </footer>
  );
}
