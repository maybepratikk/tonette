import type { MetadataRoute } from "next";
import { checked } from "@/lib/site/compare";
import { howTos } from "@/lib/site/how-to";
import { pageOf, sets } from "@/lib/library/library";
import { morePages, pages } from "@/lib/site/site";
import { siteUrl } from "@/lib/site/site-url";
import { soundKinds } from "@/lib/library/sound-kinds";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    ...[...pages, ...morePages].map(({ href }) => href),
    ...soundKinds.map(({ slug }) => `/library/${slug}`),
    ...sets.map(({ id }) => pageOf(id)),
  ];
  return [
    // Only these say when they changed. A made-up date is worse than none.
    ...paths.map((path) => ({
      url: new URL(path, siteUrl).href,
      ...(path === "/compare" && { lastModified: checked.date }),
    })),
    ...Object.values(howTos).map(({ path, updated }) => ({
      url: new URL(path, siteUrl).href,
      lastModified: updated,
    })),
  ];
}
