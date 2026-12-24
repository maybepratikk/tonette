import type { MetadataRoute } from "next";
import { pages } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...pages.map(({ href }) => href)].map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
