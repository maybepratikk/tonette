import type { MetadataRoute } from "next";
import { howTos } from "@/lib/how-to";
import { morePages, pages } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", ...[...pages, ...morePages].map(({ href }) => href)];
  return [
    ...paths.map((path) => ({ url: new URL(path, siteUrl).href })),
    // Only the guides say when they changed. A made-up date is worse than none.
    ...Object.values(howTos).map(({ path, updated }) => ({
      url: new URL(path, siteUrl).href,
      lastModified: updated,
    })),
  ];
}
