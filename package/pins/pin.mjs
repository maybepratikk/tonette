// `node package/pins/pin.mjs`: pins what's new since the last release, so it can't
// change from then on. It only adds to `pinned-since.jsonl`, and adds nothing
// while something that's pinned already isn't as it was.
import { appendFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { check, linesOf, saying, since } from "./pinned.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const { differences, additions, added } = await check(root);
if (differences.length) throw new Error(saying(differences));
if (added.length) appendFileSync(since(root), linesOf(additions));
console.log(
  added.length
    ? `Pinned ${added.join(", ")}.`
    : "Nothing is new, so there's nothing to pin.",
);
