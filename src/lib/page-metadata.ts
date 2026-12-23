import type { Metadata } from "next";
import { site } from "@/lib/site";

// The home page's, src/app/opengraph-image.png.
const picture = {
  url: "/opengraph-image.png",
  width: 2400,
  height: 1260,
  alt: "Tonette. UI sound effects for websites and apps. A row of ten sounds drawn as bars.",
};

/**
 * What search results and shared links say about a page other than the home
 * page. A page's `openGraph` replaces all of the layout's, so it's all here.
 */
export function pageMetadata({
  title,
  description,
  path,
  ownPicture = false,
}: {
  title: string;
  description: string;
  path: string;
  /** Whether there's an opengraph-image.png beside it. */
  ownPicture?: boolean;
}): Metadata {
  return {
    title: `${title}: ${site.name}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: site.name,
      title: `${title}: ${site.name}`,
      description,
      locale: "en_US",
      ...(!ownPicture && { images: picture }),
    },
  };
}
