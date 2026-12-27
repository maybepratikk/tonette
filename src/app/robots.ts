import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    // /design fetches other sites, which is only for people using the page.
    rules: { userAgent: "*", allow: "/", disallow: "/design" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
