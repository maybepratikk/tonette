import {
  fileOf,
  moments,
  packOf,
  pageOf,
  sets,
  type LibrarySet,
} from "@/lib/library/library";
import { siteUrl } from "@/lib/site/site-url";

const at = (path: string) => new URL(path, siteUrl).href;
const LICENCE = "https://opensource.org/licenses/MIT";

/** Tells search and answer engines what's in the library, and where it is. */
export function LibraryData({
  name,
  description,
}: {
  name: string;
  description: string;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${at("/library")}#library`,
    name,
    description,
    url: at("/library"),
    isPartOf: { "@id": `${at("/")}#website` },
    isAccessibleForFree: true,
    license: LICENCE,
    inLanguage: "en",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: sets.length,
      itemListElement: sets.map((set, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "CreativeWork",
          name: `${set.name} UI sounds`,
          url: at(pageOf(set.id)),
          description: `${set.about} ${moments.length} sounds, for ${set.suits}.`,
          encoding: {
            "@type": "MediaObject",
            contentUrl: at(packOf(set.id)),
            encodingFormat: "application/zip",
          },
        },
      })),
    },
  };
  return <Data data={data} />;
}

/** Tells them about the sounds of one page, each of them a file. */
export function SoundsData({
  path,
  name,
  sounds,
}: {
  path: string;
  name: string;
  sounds: { set: LibrarySet; id: string; name: string }[];
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    url: at(path),
    isPartOf: { "@id": `${at("/library")}#library` },
    isAccessibleForFree: true,
    inLanguage: "en",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: sounds.length,
      itemListElement: sounds.map(({ set, id, name }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "AudioObject",
          name: `${name}, ${set.name}`,
          contentUrl: at(fileOf(set.id, id)),
          encodingFormat: "audio/mpeg",
          duration: `PT${set.sounds[id].ms / 1000}S`,
          license: LICENCE,
        },
      })),
    },
  };
  return <Data data={data} />;
}

const Data = ({ data }: { data: object }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{
      __html: JSON.stringify(data).replace(/</g, "\\u003c"),
    }}
  />
);
