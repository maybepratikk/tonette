import type { ReactNode } from "react";
import { PageData } from "@/components/page/page-data";
import type { Section } from "@/components/page/section-nav";
import { TextPage } from "@/components/page/text-page";
import type { HowTo } from "@/lib/site/how-to";

const written = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** One of the site's guides: the answer first, then how. */
export function GuidePage({
  guide,
  about,
  sections,
  children,
}: {
  guide: HowTo;
  about: ReactNode;
  sections: Section[];
  children: ReactNode;
}) {
  const { path, title, description, updated } = guide;
  return (
    <TextPage path={path} title={title} about={about} sections={sections}>
      <PageData
        trail={[
          { title: "Guides", path: "/guides" },
          { title, path },
        ]}
        article={{ description, updated }}
      />
      {children}
      <p className="text-body">
        Updated{" "}
        <time dateTime={updated}>{written.format(new Date(updated))}</time>
      </p>
    </TextPage>
  );
}
