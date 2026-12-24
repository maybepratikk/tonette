import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Written out one by one, so that the build ships these and nothing else. */
const files = {
  sounds: () => readFileSync(join(process.cwd(), "docs/sounds.md"), "utf8"),
  readme: () => readFileSync(join(process.cwd(), "README.md"), "utf8"),
};

/** Straight quotes in the guides are curly on the site. */
const curly = (text: string) => text.replaceAll("'", "’");

/**
 * The rows of the tables in one of the repository's Markdown files, a cell
 * each, so that the site says the same as the guide. With `under`, only the
 * tables between that heading and the next one of its kind.
 */
export function tableRows(
  file: keyof typeof files,
  under?: string,
): string[][] {
  let text = files[file]();
  if (under) {
    const [, after] = text.split(`\n${under}\n`);
    if (after === undefined) throw new Error(`No "${under}" in ${file}`);
    const [level] = under.split(" ");
    [text] = after.split(`\n${level} `);
  }
  const lines = text.split("\n");
  return lines
    .filter(
      (line, i) =>
        line.startsWith("|") &&
        !line.startsWith("| -") &&
        // The names of the columns.
        !lines[i + 1]?.startsWith("| -"),
    )
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => curly(cell.trim())),
    );
}
