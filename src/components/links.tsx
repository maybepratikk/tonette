import Link from "next/link";
import { IconStar } from "@/components/icons";
import { links, pages } from "@/lib/site";
import { cn } from "@/lib/utils";

export const linkClass =
  "flex h-6.5 items-center rounded-full text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground pointer-coarse:h-10";

/** The other pages of this site, and the version that's out by the changelog. */
export function Pages({
  version,
  path,
  className,
}: {
  version: string;
  /** The page it's on, which is lit. */
  path?: string;
  className?: string;
}) {
  return (
    <ul className={cn("flex", className)}>
      {pages.map(({ label, href }) => (
        <li key={label}>
          <Link
            href={href}
            aria-current={href === path ? "page" : undefined}
            className={cn(
              linkClass,
              "gap-1.5",
              href === path && "text-foreground",
            )}
          >
            {label}
            {href === "/changelog" && (
              <span className="rounded-full bg-card px-1.5 text-[11px]/[1.6] tabular-nums">
                {version}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Where else to find this, and who made it. GitHub has its stars beside it. */
export function Links({
  stars,
  className,
}: {
  stars?: string;
  className?: string;
}) {
  return (
    <ul className={cn("flex", className)}>
      {links.map(({ label, href }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={cn(linkClass, "gap-1")}
          >
            {label}
            {label === "GitHub" && stars && (
              <span className="flex items-center tabular-nums">
                (
                <IconStar
                  mode="raw"
                  size={13}
                  className="mr-0.5 fill-current"
                />
                {stars}
                <span className="sr-only"> stars</span>)
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
