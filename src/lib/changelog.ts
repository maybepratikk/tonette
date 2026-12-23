import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Release {
  version: string;
  /** As in 2026-12-31. */
  date: string;
  /** What to know about it before the lists, if anything. */
  lead: string;
  groups: { title: string; items: string[] }[];
}

/**
 * Every version that's out, newest first, from CHANGELOG.md, which GitHub and
 * npm show too. Its own comment says how it's written.
 */
export function releases(): Release[] {
  const text = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");
  return text
    .split(/^## /m)
    .slice(1)
    .flatMap((part) => {
      const [heading, ...lines] = part.trim().split("\n");
      const [, version, date] =
        heading.match(/^(\S+) - (\d{4}-\d\d-\d\d)$/) ?? [];
      if (!date) return [];
      const [lead, ...groups] = lines.join("\n").split(/^### /m);
      return {
        version,
        date,
        lead: lead.trim(),
        groups: groups.map((group) => {
          const [title, ...items] = group.trim().split(/\n+- |\n+/);
          return { title, items };
        }),
      };
    });
}

/** The version that's out. */
export const latest = () => releases()[0].version;
