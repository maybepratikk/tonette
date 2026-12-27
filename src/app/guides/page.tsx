import Link from "next/link";
import { textLinkClass } from "@/components/page/outside-link";
import { PageData } from "@/components/page/page-data";
import { TextPage } from "@/components/page/text-page";
import { howTos } from "@/lib/site/how-to";
import { pageMetadata } from "@/lib/site/page-metadata";
import { site } from "@/lib/site/site";

export const metadata = pageMetadata({
  title: "Guides to UI sounds",
  description:
    "Short guides to sound in web apps, with code to copy: click sounds on React buttons, interface sounds in Next.js, and Tonette beside use-sound and Howler.js.",
  path: "/guides",
});

export default function Guides() {
  return (
    <TextPage
      path="/guides"
      title="Guides"
      about={
        <>
          How to do one thing with sound in a web app, with or without{" "}
          {site.name}. To set up {site.name} itself, see the{" "}
          <Link href="/docs" className={textLinkClass}>
            docs
          </Link>
          .
        </>
      }
    >
      <PageData trail={[{ title: "Guides", path: "/guides" }]} />
      <ul className="flex flex-col gap-6">
        {Object.values(howTos).map(({ path, title, description }) => (
          <li key={path} className="flex flex-col gap-1">
            <h2 className="text-sm/[1.5]">
              <Link href={path} className={textLinkClass}>
                {title}
              </Link>
            </h2>
            <p className="text-body text-pretty">{description}</p>
          </li>
        ))}
      </ul>
    </TextPage>
  );
}
