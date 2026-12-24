import type { MetadataRoute } from "next";
import { releases } from "@/lib/changelog";
import { howTos, soundsPage } from "@/lib/how-to";
import { morePages, pages } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only for pages that say when they changed. A made-up date is worse than
  // none: search engines stop believing all of them.
  const updated = new Map<string, string>([
    ["/changelog", releases()[0].date],
    ...[soundsPage, ...Object.values(howTos)].map(
      ({ path, updated }) => [path, updated] as const,
    ),
  ]);
  return [
    "/",
    ...[...pages, ...morePages].map(({ href }) => href),
    ...Object.values(howTos).map(({ path }) => path),
  ].map((path) => ({
    url: new URL(path, siteUrl).href,
    lastModified: updated.get(path),
  }));
}
