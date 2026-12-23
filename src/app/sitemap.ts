import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/playground", "/changelog", "/colophon"].map((path) => ({
    url: new URL(path, siteUrl).href,
  }));
}
