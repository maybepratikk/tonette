import { packageName, repo } from "@/lib/site";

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

/**
 * How often the package was downloaded from npm in all, as in 1,204. npm adds
 * a day's downloads once that day is over, and counts 18 months at most in one
 * answer, so this asks for every year.
 */
export async function downloads() {
  const years = new Date().getUTCFullYear() - FIRST + 1;
  const counts = await Promise.all(
    Array.from({ length: years }, (_, i) =>
      ask<{ downloads: number }>(
        `https://api.npmjs.org/downloads/point/${FIRST + i}-01-01:${FIRST + i}-12-31/${packageName}`,
      ),
    ),
  );
  let total = 0;
  for (const count of counts) {
    // Part of it would be a wrong number.
    if (typeof count?.downloads !== "number") return;
    total += count.downloads;
  }
  return total ? total.toLocaleString("en") : undefined;
}
