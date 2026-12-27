import { OutsideLink } from "@/components/page/outside-link";
import { Code } from "@/components/page/text";
import { TextPage } from "@/components/page/text-page";
import { releases } from "@/lib/site/changelog";
import { pageMetadata } from "@/lib/site/page-metadata";
import { packageName, site } from "@/lib/site/site";

export const metadata = pageMetadata({
  title: "Changelog",
  description: `What's new in each version of ${site.name}'s npm package.`,
  path: "/changelog",
});

const written = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** Text with `code`, **names** and [links](https://…) in it. */
function Words({ children }: { children: string }) {
  return children
    .split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/)
    .map((words, i) => {
      if (!(i % 2)) return words;
      const [, name, href] = words.match(/^\[(.+)\]\((.+)\)$/) ?? [];
      if (href)
        return (
          <OutsideLink key={i} href={href}>
            {name}
          </OutsideLink>
        );
      return words.startsWith("`") ? (
        <Code key={i}>{words.slice(1, -1)}</Code>
      ) : (
        <span key={i} className="text-foreground">
          {words.slice(2, -2)}
        </span>
      );
    });
}

export default function Changelog() {
  return (
    <TextPage
      path="/changelog"
      title="Changelog"
      about="What’s new in each version."
    >
      <div className="flex flex-col gap-14">
        {releases().map(({ version, date, lead, groups }) => (
          <article
            key={version}
            aria-labelledby={`v${version}`}
            className="flex flex-col gap-5"
          >
            <header>
              <h2 id={`v${version}`} className="text-title">
                <OutsideLink
                  href={`https://www.npmjs.com/package/${packageName}/v/${version}`}
                >
                  {version}
                </OutsideLink>
              </h2>
              <time dateTime={date} className="block text-body">
                {written.format(new Date(date))}
              </time>
            </header>
            {lead && (
              <p className="text-body text-pretty">
                <Words>{lead}</Words>
              </p>
            )}
            {groups.map(({ title, items }) => (
              <section key={title} className="flex flex-col gap-2">
                <h3 className="text-sm/[1.5]">{title}</h3>
                <ul className="flex flex-col gap-1.5 text-body">
                  {items.map((item) => (
                    <li
                      key={item}
                      className="relative pl-4 text-pretty before:absolute before:top-[10px] before:left-0.5 before:size-1 before:rounded-full before:bg-label"
                    >
                      <Words>{item}</Words>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </article>
        ))}
      </div>
    </TextPage>
  );
}
