import { versionOf } from "./find";

// Turns a place in the file the browser runs into the one that was written:
// src/components/tile.tsx:5. Only to help find it, so it may well not know.

interface SourceMap {
  sources: (string | null)[];
  sourceRoot?: string;
  mappings: string;
  sections?: { offset: { line: number; column: number }; map: SourceMap }[];
}

const DIGITS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The place a source map has for a line and column, both from 0. */
function lookUp(map: SourceMap, line: number, column: number): string | null {
  if (map.sections) {
    const section = map.sections.findLast(
      ({ offset }) =>
        offset.line < line || (offset.line === line && offset.column <= column),
    );
    if (!section) return null;
    const { offset, map: inner } = section;
    return lookUp(
      inner,
      line - offset.line,
      line === offset.line ? column - offset.column : column,
    );
  }
  let source = 0;
  let original = 0;
  let found: string | null = null;
  const lines = map.mappings.split(";");
  for (let at = 0; at <= line && at < lines.length; at++) {
    let start = 0;
    for (const segment of lines[at].split(",")) {
      const fields: number[] = [];
      let value = 0;
      let shift = 0;
      for (const char of segment) {
        const digit = DIGITS.indexOf(char);
        value += (digit & 31) << shift;
        shift += 5;
        if (digit & 32) continue;
        fields.push(value & 1 ? -(value >> 1) : value >> 1);
        value = shift = 0;
      }
      if (!fields.length) continue;
      start += fields[0];
      if (fields.length < 4) continue;
      source += fields[1];
      original += fields[2];
      if (at === line && start <= column && map.sources[source])
        found = `${map.sourceRoot ?? ""}${map.sources[source]}:${original + 1}`;
    }
  }
  return found;
}

/** As it is in the project, without where that is on this computer. */
function inProject(place: string) {
  const path = decodeURI(place)
    .replace(/^[\w-]+:\/\/(\/?\([^)]*\)|\[project\]|[^/]*)\/?/, "")
    .replace(/^(\.{0,2}\/)+/, "")
    .replace(/\?[^:]*(?=:\d+$)/, "");
  if (/node_modules/.test(path)) return undefined;
  const known =
    path.match(/(?:^|.*\/)(src\/.*)$/) ??
    path.match(/(?:^|\/)((?:app|pages|components|lib|packages)\/.*)$/);
  return known?.[1] ?? path.split("/").slice(-3).join("/");
}

// A file can change while the page runs the code it had before, and then a line
// in that is no line in what's there now. Vite gives the new code an address of
// its own, and Next.js says when a file last changed.
/** Several files that change together can each have the others made again. */
const SAME = 1000;
const newest = new Map<string, number>();
const loaded = new Map<string, number>();
const pathOf = (address: string) => address.replace(/(\?.*|:\d+:\d+)$/, "");
if (typeof PerformanceObserver !== "undefined")
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
      // Only what the page itself has loaded, and not what's asked for here.
      if (entry.initiatorType === "fetch") continue;
      const path = pathOf(entry.name);
      const version = versionOf(entry.name);
      if (version > (newest.get(path) ?? 0)) newest.set(path, version);
      if (!loaded.has(path))
        loaded.set(path, performance.timeOrigin + entry.responseEnd);
    }
  }).observe({ type: "resource", buffered: true });

/** When the page got the code that a place is in, if that can be told. */
export const madeAt = (site: string | undefined) =>
  !site || site.includes("?id=")
    ? undefined
    : versionOf(site) || loaded.get(pathOf(site));

interface Built {
  map: SourceMap | null;
  /** Whether the page runs older code than this is about. */
  isNewer: boolean;
}

const maps = new Map<string, Promise<Built>>();

async function mapOf(file: string): Promise<Built> {
  // Turbopack's name for code that changed while the page was open. The file
  // it's in still has all of the old code around it.
  const [path, changed] = file.split(/(?=\?id=)/);
  if (changed) {
    const response = await fetch(`${path}.map${changed}`);
    if (response.ok) return { map: await response.json(), isNewer: false };
  }
  const response = await fetch(file);
  const at = Date.parse(response.headers.get("last-modified") ?? "");
  const isNewer = at > (loaded.get(pathOf(file)) ?? Infinity);
  const code = await response.text();
  const link = [...code.matchAll(/\/\/[#@] sourceMappingURL=(\S+)/g)].at(-1);
  const map = link && (await fetch(new URL(link[1], file))).json();
  return { map: (await map) ?? null, isNewer };
}

/** The place in the project for one in a file that ran on the server. */
async function askNext(file: string, line: number, column: number) {
  const response = await fetch("/__nextjs_original-stack-frames", {
    method: "POST",
    body: JSON.stringify({
      frames: [
        {
          file,
          methodName: "",
          arguments: [],
          line1: line,
          column1: column,
          // The names it had before.
          lineNumber: line,
          column,
        },
      ],
      isServer: true,
      isEdgeServer: false,
      isAppDirectory: true,
    }),
  });
  const [answer] = await response.json();
  const frame = answer?.value?.originalStackFrame;
  const at = frame?.line1 ?? frame?.lineNumber;
  // What's built is no place to write in.
  return frame?.file && at && !/(^|\/)\.next\//.test(frame.file)
    ? inProject(`${frame.file}:${at}`)
    : undefined;
}

async function find(site: string): Promise<string | undefined> {
  const [, file, line, column] = site.match(/^(.*?):(\d+)(?::(\d+))?$/) ?? [];
  // Vue only says the file.
  if (!file) return /\.vue$/.test(site) ? inProject(site) : undefined;
  // What ran on the server is only known there.
  if (file.startsWith("about://React/")) {
    const place = [Number(line), Number(column)] as const;
    // Under the name it was started with, Next.js knows the code that's running.
    // Under any other it only knows the file as it was built last.
    const running = file.replace(/%(?=5B|5D|28|29|40)/gi, "%25");
    return (await askNext(running, ...place)) ?? askNext(file, ...place);
  }
  // Only what this app serves itself.
  if (!/^https?:/.test(file) || !column) return inProject(`${file}:${line}`);
  if (new URL(file).origin !== location.origin) return undefined;
  const path = pathOf(file);
  if (!maps.has(file)) {
    // Asking now would give the code that came after it.
    if ((newest.get(path) ?? 0) - versionOf(file) > SAME)
      return inProject(path);
    maps.set(file, mapOf(file));
  }
  const { map, isNewer } = await maps.get(file)!;
  const place = map && lookUp(map, Number(line) - 1, Number(column) - 1);
  // A map can name only the file, as it's beside the one it's for.
  const found =
    place &&
    inProject(
      /\/.*\//.test(place)
        ? place
        : // Or it would take the name for a scheme, as a line follows it.
          new URL(place.replace(/^(?!\.?\/)/, "./"), file).href,
    );
  return isNewer ? found?.replace(/:\d+$/, "") : (found ?? undefined);
}

/**
 * Leaves out what was looked up under an address that later code gets as well.
 * Anything else is about the code this page runs, also once the file is newer.
 */
export function lookAgain() {
  for (const file of maps.keys()) if (file.includes("?id=")) maps.delete(file);
}

/** The file a place in the code is in, with the line where that can be told. */
export async function sourceOf(site: string | undefined) {
  if (!site) return undefined;
  try {
    return await find(site);
  } catch {
    return undefined;
  }
}
