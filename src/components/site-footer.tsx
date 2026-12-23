import Link from "next/link";
import { linkClass, Links } from "@/components/links";
import { author, supportUrl } from "@/lib/site";

/** The end of every page: who made this, and the pages about it. */
export function SiteFooter({
  linksAbove = false,
}: {
  /** The links are under the contents already, where those have the room. */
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
        <Links className={linksAbove ? "gap-x-5 tall:hidden" : "gap-x-5"} />
        <ul className="flex gap-x-5">
          <li>
            <Link href="/playground" className={linkClass}>
              Playground
            </Link>
          </li>
          <li>
            <Link href="/changelog" className={linkClass}>
              Changelog
            </Link>
          </li>
          <li>
            <Link href="/colophon" className={linkClass}>
              Colophon
            </Link>
          </li>
          {supportUrl && (
            <li>
              <a
                href={supportUrl}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                Support
              </a>
            </li>
          )}
        </ul>
      </div>
    </footer>
  );
}
