import type { MetadataRoute } from "next";
import { morePages, pages } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...[...pages, ...morePages].map(({ href }) => href)].map(
    (path) => ({
      url: new URL(path, siteUrl).href,
    }),
  );
}
