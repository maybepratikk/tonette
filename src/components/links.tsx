import Link from "next/link";
import { cn } from "@/lib/utils";

const linkClass =
  "flex h-6.5 items-center rounded-full text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground pointer-coarse:h-10";

/** A row or a column of links, to this site's pages or to somewhere else. */
export function Links({
  links,
  path,
  className,
}: {
  links: readonly { label: string; href: string; className?: string }[];
  /** The page it's on, which is lit. */
  path?: string;
  className?: string;
}) {
  return (
    <ul className={cn("flex", className)}>
      {links.map(({ label, href, className }) => {
        const here = href === path;
        const looks = cn(linkClass, here && "text-foreground");
        return (
          <li key={label} className={className}>
            {/* A file, like llms.txt, isn't a page to load ahead. */}
            {!href.startsWith("/") ? (
              <a href={href} target="_blank" rel="noreferrer" className={looks}>
                {label}
              </a>
            ) : href.includes(".") ? (
              <a href={href} className={looks}>
                {label}
              </a>
            ) : (
              <Link
                href={href}
                aria-current={here ? "page" : undefined}
                className={looks}
              >
                {label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
