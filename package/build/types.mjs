import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { format } from "prettier";
import ts from "typescript";

// The package's .d.ts files, from the ones in `package/types/`.

const FOLDER = "package/types";

/** Stops if what `package/types/` says isn't what the code does (`check.ts` there). */
export async function checkTypes(root) {
  const tsc = join(root, "node_modules/typescript/bin/tsc");
  await promisify(execFile)(process.execPath, [tsc, "-p", FOLDER], {
    cwd: root,
  }).catch(({ stdout, stderr }) => {
    throw new Error(`The package's types are wrong:\n${stdout}${stderr}`);
  });
}

/** From its comment to its end. */
const textOf = (node) =>
  node.getSourceFile().text.slice(node.getStart(undefined, true), node.end);
const parse = (text) =>
  ts.createSourceFile("types.ts", text, ts.ScriptTarget.Latest, true);

/**
 * Each file's name and text. src/ isn't in the package, so what a file imports
 * from there is written out in its place. `ids` are the names of the sounds,
 * which src/ only has as the keys of something.
 */
export async function typesFrom(root, ids) {
  const read = (file) => readFileSync(join(root, file), "utf8");

  /** What a file in src/ says of a name. Of a function, only how to call it. */
  const said = (file, name) => {
    if (name === "SoundId")
      return `export type SoundId = ${ids.map((id) => `"${id}"`).join(" | ")};`;
    const find = (text) =>
      parse(text).statements.find((statement) => statement.name?.text === name);
    const found = find(read(file));
    if (!found) throw new Error(`${file} has no ${name} for the types.`);
    if (!ts.isFunctionDeclaration(found)) return textOf(found);
    const { outputText, diagnostics } = ts.transpileDeclaration(read(file), {
      reportDiagnostics: true,
    });
    if (diagnostics.length)
      throw new Error(
        `${file}: ${ts.flattenDiagnosticMessageText(diagnostics[0].messageText, "\n")}`,
      );
    return textOf(find(outputText));
  };

  const written = (file) => {
    const source = parse(read(`${FOLDER}/${file}`));
    const { statements } = source;
    // `export type { … }`: which of those it imports are for people, too.
    const lists = statements.filter(
      (it) => ts.isExportDeclaration(it) && !it.moduleSpecifier,
    );
    const listed = lists.flatMap(({ exportClause }) =>
      exportClause.elements.map(({ name }) => name.text),
    );
    let text = "";
    let end = 0;
    for (const it of statements) {
      text += source.text.slice(end, it.getStart());
      end = it.end;
      const [, path] = it.moduleSpecifier?.text.match(/^@\/(.*)/) ?? [];
      if (path) {
        const { elements } = it.exportClause ?? it.importClause.namedBindings;
        const parts = elements.map(({ propertyName, name: { text: name } }) => {
          const own = propertyName?.text ?? name;
          const all = said(`src/${path}.ts`, own).replace(
            new RegExp(`\\b${own}\\b`),
            name,
          );
          return ts.isExportDeclaration(it) || listed.includes(name)
            ? all
            : all.replace("export ", "");
        });
        text += `${parts.join("\n\n")}\n`;
      } else if (!lists.includes(it)) text += it.getText();
    }
    // What's only for us.
    return (text + source.text.slice(end)).replace(/^\/\/.*\n/gm, "");
  };

  return Promise.all(
    readdirSync(join(root, FOLDER))
      .filter((file) => file.endsWith(".ts") && file !== "check.ts")
      .map(async (file) => [
        file.replace(/ts$/, "d.ts"),
        await format(
          // The same type goes by another name in src/.
          written(file).replaceAll("SoundId", "SoundName"),
          { parser: "typescript" },
        ),
      ]),
  );
}

/** Stops if the finished ones need something that isn't there. */
export function checkMade(out, types) {
  // They aren't written yet, so this has them as they'll be.
  const made = new Map([
    [join(out, "package.json"), '{ "type": "module" }'],
    ...types.map(([name, text]) => [join(out, name), text]),
  ]);
  const options = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile } = host;
  const isOurs = (file) => dirname(file) === out;
  host.fileExists = (file) =>
    isOurs(file) ? made.has(file) : fileExists(file);
  host.readFile = (file) => (isOurs(file) ? made.get(file) : readFile(file));
  host.directoryExists = undefined;

  const files = types.map(([name]) => join(out, name));
  const program = ts.createProgram(files, options, host);
  const wrong = files.flatMap((file) => {
    const source = program.getSourceFile(file);
    return [
      ...program.getSyntacticDiagnostics(source),
      ...program.getSemanticDiagnostics(source),
    ];
  });
  if (wrong.length) throw new Error(ts.formatDiagnostics(wrong, host));
}
