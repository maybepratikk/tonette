import { packageName, repo } from "@/lib/site/site";

/**
 * How old a count can get, in seconds. The page is made again with new ones
 * when someone visits after that.
 */
const AGE = 5 * 60;

/** What an address answers, or undefined if it doesn't. */
async function ask<Answer>(url: string) {
  try {
    const response = await fetch(url, {
      next: { revalidate: AGE },
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) return (await response.json()) as Answer;
  } catch {
    // Then the page goes without this count.
  }
}

const short = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** The repository's stars on GitHub, as in 128 or 1.2k. */
export async function stars() {
  const github = await ask<{ stargazers_count: number }>(
    `https://api.github.com/repos/${repo}`,
  );
  if (typeof github?.stargazers_count === "number")
    return short.format(github.stargazers_count).toLowerCase();
  // GitHub allows an address 60 questions an hour, and the server's is shared
  // with other sites, so it can say no.
  const shields = await ask<{ value: string }>(
    `https://img.shields.io/github/stars/${repo}.json`,
  );
  if (/^\d[\d.]*[km]?$/.test(shields?.value ?? "")) return shields!.value;
}

/** The year the package came out. */
const FIRST = 2026;

export interface Downloaded {
  /** Where the number on the page starts counting up from. */
  from: number;
  total: number;
}

/** How much of the total is left to count up at most: 3%. */
const LEFT = 0.03;

/**
 * How often the package was downloaded from npm in all, and before the last
 * day it has counted. npm adds a day's downloads once that day is over, and
 * counts 18 months at most in one answer, so this asks for every year.
 */
export async function downloads(): Promise<Downloaded | undefined> {
  const years = new Date().getUTCFullYear() - FIRST + 1;
  const counts = await Promise.all(
    Array.from({ length: years }, (_, i) =>
      ask<{ downloads: { downloads: number }[] }>(
        `https://api.npmjs.org/downloads/range/${FIRST + i}-01-01:${FIRST + i}-12-31/${packageName}`,
      ),
    ),
  );
  let total = 0;
  let newest = 0;
  for (const count of counts) {
    // Part of it would be a wrong number.
    if (!Array.isArray(count?.downloads)) return;
    for (const { downloads } of count.downloads) {
      total += downloads;
      if (downloads) newest = downloads;
    }
  }
  if (!total) return;
  // After a very busy day, starting before it would be far too low.
  return {
    from: total - Math.min(newest, Math.floor(total * LEFT)),
    total,
  };
}
