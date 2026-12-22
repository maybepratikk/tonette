import ts from "typescript";

// TypeScript drops blank lines as it strips the types, so they sit out the
// trip as comments.
const BLANK = "//@blank";

const tidy = (code) =>
  code
    .replace(new RegExp(`^[ \\t]*${BLANK}$`, "gm"), "")
    .replace(/\n{3,}/g, "\n\n")
    // Its indents are four spaces; the source's are two.
    .replace(/^(?: {4})+/gm, (indent) => " ".repeat(indent.length / 2))
    .trim() + "\n";

/**
 * Turns `import engine from "./engine.ts?source"` into that file's source: as
 * written, as plain JavaScript, and as type declarations. It runs at build
 * time, so what people install is what this site plays.
 */
export default function engineSource(source) {
  const compilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  };
  const js = ts.transpileModule(source.replace(/^$/gm, BLANK), {
    compilerOptions,
  }).outputText;
  const types = ts.transpileDeclaration(source, {
    compilerOptions,
    reportDiagnostics: true,
  });
  const [problem] = types.diagnostics ?? [];
  if (problem)
    throw new Error(ts.flattenDiagnosticMessageText(problem.messageText, "\n"));
  return `export default ${JSON.stringify({
    ts: source,
    js: tidy(js),
    dts: tidy(types.outputText),
  })}`;
}
