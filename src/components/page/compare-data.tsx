import { packages, sites, type Compared } from "@/lib/site/compare";
import { siteUrl } from "@/lib/site/site-url";

const at = (path: string) => new URL(path, siteUrl).href;

/** Tells search and answer engines what's compared, and where each one is. */
export function CompareData() {
  const list = (name: string, type: string, rows: Compared[]) => ({
    "@type": "ItemList",
    name,
    numberOfItems: rows.length,
    itemListElement: rows.map(({ name, href, what }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": type, name, description: what, url: at(href) },
    })),
  });
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      list(
        "UI sound libraries for React and the web",
        "SoftwareSourceCode",
        packages.rows,
      ),
      list("Sites to download free UI sounds from", "WebSite", sites.rows),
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
