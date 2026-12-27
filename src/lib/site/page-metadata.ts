import type { Metadata } from "next";
import { site } from "@/lib/site/site";

// The home page's, src/app/opengraph-image.png, for every page.
const picture = {
  url: "/opengraph-image.png",
  width: 2400,
  height: 1260,
  alt: "Tonette in big white melted letters, with bright stickers of things you press around it: a switch, a like button, a tick box, a play button, a cursor, a Pitch slider and a badge.",
};

/**
 * What search results and shared links say about a page other than the home
 * page. A page's `openGraph` replaces all of the layout's, so it's all here.
 */
export function pageMetadata({
  title,
  description,
  path,
  tab,
}: {
  title: string;
  description: string;
  path: string;
  /** The browser tab, when it isn't "title: Tonette". */
  tab?: string;
}): Metadata {
  const named = tab ?? `${title}: ${site.name}`;
  return {
    title: tab ? { absolute: tab } : named,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: site.name,
      title: named,
      description,
      locale: "en_US",
      images: picture,
    },
  };
}
