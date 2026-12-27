import { author, site } from "@/lib/site/site";
import { siteUrl } from "@/lib/site/site-url";

const at = (path: string) => new URL(path, siteUrl).href;

/**
 * Tells search and answer engines where a page is on the site, and who wrote
 * it and when if it's an article. Only what the page itself says too.
 */
export function PageData({
  trail,
  article,
}: {
  /** From the page under the home page down to this one. */
  trail: { title: string; path: string }[];
  article?: {
    /** If it isn't what the trail calls the page. */
    title?: string;
    description: string;
    updated: string;
  };
}) {
  const { title, path } = trail.at(-1)!;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [{ title: site.name, path: "/" }, ...trail].map(
          ({ title, path }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: title,
            item: at(path),
          }),
        ),
      },
      ...(article
        ? [
            {
              "@type": "TechArticle",
              headline: article.title ?? title,
              description: article.description,
              url: at(path),
              image: at("/opengraph-image.png"),
              dateModified: article.updated,
              author: {
                "@type": "Person",
                name: author.name,
                url: author.href,
              },
              isPartOf: { "@id": `${at("/")}#website` },
              inLanguage: "en",
            },
          ]
        : []),
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
