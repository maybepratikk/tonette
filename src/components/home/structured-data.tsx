import { description, soundTotal } from "@/lib/site/facts";
import { sets } from "@/lib/library/library";
import { site } from "@/lib/site/site";
import { siteUrl } from "@/lib/site/site-url";

const url = new URL("/", siteUrl).href;

// Only what the page itself says too. Search engines distrust anything else.
const data = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${url}#website`,
      name: site.name,
      url,
      description,
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${url}#app`,
      name: site.name,
      url,
      description,
      image: new URL("/opengraph-image.png", siteUrl).href,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      browserRequirements: "Requires JavaScript and Web Audio",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      license: "https://opensource.org/licenses/MIT",
      codeRepository: "https://github.com/maybepratikk/tonette",
      featureList: [
        `${soundTotal} UI sound effects for buttons, switches, typing, menus, alerts and more`,
        `${sets.length} presets, and sliders for pitch, length, loudness, brightness and room`,
        "Sounds matched to a website from its link",
        "A checker for sounds that are too loud, too long or too alike",
        "An npm package for React apps, with a toolbar on localhost to tune the sounds there",
      ],
    },
  ],
};

/** Tells search and answer engines what this is, in schema.org's words. */
export function StructuredData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
