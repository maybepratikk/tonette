import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

// Which call in a component's code made something, going by lines of a file
// that can have changed around it.

const { outputFiles } = await build({
  entryPoints: ["toolbar/call.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { lineIn } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);

const tag = (name) => `        (0, react["jsxDEV"])("${name}", {}),`;
const code = `function Page() {
    return (0, react["jsxDEV"])("main", { children: [
${[tag("p"), tag("button"), tag("button"), tag("button")].join("\n")}
        (0, react["jsxDEV"])(Tile, {}),
    ] });
}`;
const inner = tag("p").indexOf('("') + 1;
const outer = code.split("\n")[1].indexOf('("') + 1;
/** As it would be with the component this far down in its file. */
const at = (line, tag, column = inner) => ({ line, column, tag });
const all = (from) => [
  at(from + 1, "main", outer),
  at(from + 2, "p"),
  at(from + 3, "button"),
  at(from + 4, "button"),
  at(from + 5, "button"),
  at(from + 6),
];

test("finds the call wherever the component was in its file", () => {
  for (const from of [1, 40, 9000])
    all(from).forEach((call, i) =>
      assert.equal(lineIn(code, call, all(from)), i + 1),
    );
});

test("says nothing if it can be more than one of them", () => {
  assert.equal(lineIn(code, at(12, "button"), []), undefined);
  // Without the first and the last one on the page, these two fit twice.
  const two = [at(12, "button"), at(13, "button")];
  assert.equal(lineIn(code, two[0], two), undefined);
  assert.equal(lineIn(code, two[0], [...two, at(11, "p")]), 3);
});

test("says nothing if it wasn't made in there", () => {
  assert.equal(lineIn(code, at(12, "a"), []), undefined);
  assert.equal(lineIn(code, at(12, "p", inner + 1), []), undefined);
  assert.equal(
    lineIn(code, at(43, "button"), [...all(40), at(60, "p")]),
    undefined,
  );
});
