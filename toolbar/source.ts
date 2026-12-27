import { idOf, type Tag } from "@/lib/studio/saving";
import { lineIn, type Call } from "./call";
import type { Spot } from "./origin";

// Turns a place in the file the browser runs into the one that was written:
// src/components/tile.tsx:5. Only to help find it, so it may well not know.

interface SourceMap {
  sources: (string | null)[];
  sourcesContent?: (string | null)[];
  sourceRoot?: string;
  mappings: string;
  sections?: { offset: { line: number; column: number }; map: SourceMap }[];
}

const DIGITS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

interface Found {
  place: string;
  /** All of the file it's in, as it was for this map. */
  text?: string | null;
}

/** The place a source map has for a line and column, both from 0. */
function lookUp(map: SourceMap, line: number, column: number): Found | null {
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
  let found: Found | null = null;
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
        found = {
          place: `${map.sourceRoot ?? ""}${map.sources[source]}:${original + 1}`,
          text: map.sourcesContent?.[source],
        };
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
/** When the file was made, in the way Vite puts that in its address. */
const versionOf = (address: string) =>
  Number(address.match(/[?&]t=(\d+)/)?.[1] ?? 0);
/** Several files that change together can each have the others made again. */
const SAME = 1000;
const newest = new Map<string, number>();
const loaded = new Map<string, number>();
/** The newest of each that didn't have an error in it. */
const working = new Map<string, number>();
const pathOf = (address: string) => address.replace(/(\?.*|:\d+:\d+)$/, "");

// What Next.js made on the server comes with the page, and again whenever the
// code changes. When that has an error the page stays as it was, and it doesn't
// ask for anything. Going to another page only gets what isn't there yet.
let served = 0;
let showing: string | undefined;
function noteServer(entry: PerformanceResourceTiming) {
  if (typeof location === "undefined" || !/[?&]_rsc=/.test(entry.name)) return;
  const bare = (address: string) => {
    const url = new URL(address);
    url.searchParams.delete("_rsc");
    url.hash = "";
    return url.href;
  };
  const from = bare(entry.name);
  if (entry.responseStatus !== 200 || from !== bare(location.href)) return;
  showing ??= bare(performance.getEntriesByType("navigation")[0]?.name ?? from);
  if (from === showing) served = performance.timeOrigin + entry.requestStart;
  showing = from;
}
/** When the page last got everything that's from the server. */
function servedAt() {
  const [first] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return served || (first && performance.timeOrigin + first.requestStart);
}

if (typeof PerformanceObserver !== "undefined")
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
      noteServer(entry);
      // Only what the page itself has loaded, and not what's asked for here.
      if (entry.initiatorType === "fetch") continue;
      const path = pathOf(entry.name);
      const version = versionOf(entry.name);
      if (version > (newest.get(path) ?? 0)) newest.set(path, version);
      if (version > (working.get(path) ?? 0) && entry.responseStatus === 200)
        working.set(path, version);
      if (!loaded.has(path))
        loaded.set(path, performance.timeOrigin + entry.responseEnd);
    }
  }).observe({ type: "resource", buffered: true });

/** When the page got the code that a place is in, if that can be told. */
function madeAt(site: string) {
  if (/^https?:/.test(site))
    return site.includes("?id=")
      ? undefined
      : versionOf(site) || loaded.get(pathOf(site));
  if (site.startsWith("about://React/Server/")) return servedAt();
  // React 18 gives the file itself, for the code that ran last.
  const [path] = [...loaded.keys()]
    .filter((address) => {
      const { pathname } = new URL(address);
      const file = decodeURI(pathname).replace(/^\/@fs/, "");
      return file.length > 1 && pathOf(`${site}:1`).endsWith(file);
    })
    .sort((a, b) => b.length - a.length);
  return path ? working.get(path) || loaded.get(path) : undefined;
}

interface Built {
  map: SourceMap | null;
  /** Whether the page runs older code than this is about. */
  isNewer: boolean;
}

const maps = new Map<string, Promise<Built>>();

async function mapOf(file: string): Promise<Built> {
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

/** The code of what ran on the server, as it was when that place was right. */
async function textFrom(file: string, place: string) {
  const query = new URLSearchParams({ filename: file });
  const response = await fetch(`/__nextjs_source-map?${query}`);
  if (response.status !== 200) return undefined;
  const map = (await response.json()) as SourceMap;
  const path = place.replace(/:\d+$/, "");
  const all = (map.sections?.map(({ map }) => map) ?? [map]).flatMap(
    ({ sources, sourcesContent }) =>
      sources.flatMap((source, i) =>
        source && inProject(`${source}:1`) === `${path}:1`
          ? [sourcesContent?.[i]]
          : [],
      ),
  );
  return all.length === 1 ? all[0] : undefined;
}

/** Where Turbopack puts code that changed while the page was open. */
const MODULE = /^([^?]+)\?id=(.+)$/;
/**
 * That address is the same for each version, and its lines are of one that can
 * be gone. So it goes by the code of the component that's running, which has to
 * be in what there is now, and once only.
 */
async function inModule({ site, tag, code }: Spot): Promise<Found | null> {
  const [, chunk, id] = pathWith(site!).match(MODULE)!;
  const name = decodeURIComponent(decodeURIComponent(id));
  const path = name.match(/^\[project\]\/(.+?)[ +]\[/)?.[1];
  if (!path) return null;
  const all = { place: `/${path}` };
  const running = code?.();
  if (!running) return all;
  const { text, made } = running;
  const others = made
    .filter((one) => pathWith(one.site) === pathWith(site!))
    .map((one) => callAt(one.site, one.tag));
  const call = callAt(site!, tag);
  const line = lineIn(text, call, others);
  if (line === undefined) return all;

  const get = async () => (await fetch(chunk)).text();
  const now = await get();
  const map = (await (await fetch(`${chunk}.map`)).json()) as SourceMap;
  const [before, ...after] = now.split(text);
  if (after.length !== 1 || now !== (await get())) return all;
  const first = before.split("\n").length - 1;
  return lookUp(map, first + line, call.column - 1) ?? all;
}
const pathWith = (site: string) => site.replace(/:\d+:\d+$/, "");
function callAt(site: string, tag?: string): Call {
  const [line, column] = site.split(":").slice(-2).map(Number);
  return { line, column, tag };
}

async function find(spot: Spot): Promise<Found | undefined> {
  const { site, version } = spot;
  // It already is what was written, in the project.
  if (version) return { place: site!.replace(/:\d+$/, "") };
  const [, file, line, column] = site!.match(/^(.*?):(\d+)(?::(\d+))?$/) ?? [];
  const only = (place: string | undefined) => place && { place };
  // Vue only says the file.
  if (!file)
    return /\.vue$/.test(site!)
      ? only(inProject(site!)) || undefined
      : undefined;
  // What ran on the server is only known there.
  if (file.startsWith("about://React/")) {
    const at = [Number(line), Number(column)] as const;
    // Under the name it was started with, Next.js knows the code that's running.
    // Under any other it only knows the file as it was built last.
    const running = file.replace(/%(?=5B|5D|28|29|40)/gi, "%25");
    const place =
      (await askNext(running, ...at)) ?? (await askNext(file, ...at));
    return only(place) || undefined;
  }
  // Only what this app serves itself.
  if (!/^https?:/.test(file) || !column)
    return only(inProject(`${file}:${line}`)) || undefined;
  if (new URL(file).origin !== location.origin) return undefined;
  const path = pathOf(file);
  let isNewer = false;
  let found: Found | null;
  if (MODULE.test(file)) found = await inModule(spot);
  else {
    if (!maps.has(file)) {
      // Asking now would give the code that came after it.
      if ((newest.get(path) ?? 0) - versionOf(file) > SAME)
        return only(inProject(path)) || undefined;
      maps.set(file, mapOf(file));
    }
    const built = await maps.get(file)!;
    isNewer = built.isNewer;
    found =
      built.map && lookUp(built.map, Number(line) - 1, Number(column) - 1);
  }
  if (!found) return undefined;
  // A map can name only the file, as it's beside the one it's for.
  const place = inProject(
    /\/.*\//.test(found.place)
      ? found.place
      : // Or it would take the name for a scheme, as a line follows it.
        new URL(found.place.replace(/^(?!\.?\/)/, "./"), file).href,
  );
  if (!place) return undefined;
  return isNewer
    ? { place: place.replace(/:\d+$/, "") }
    : { place, text: found.text };
}

/** The file a place in the code is in, with the line where that can be told. */
export async function sourceOf(from: Spot | string | undefined) {
  const spot = typeof from === "string" ? { site: from } : from;
  if (!spot?.site) return undefined;
  try {
    return (await find({ isLatest: false, ...spot }))?.place;
  } catch {
    return undefined;
  }
}

/**
 * The same for writing there: the line, and which code that's a line of. The
 * helper can tell from that whether it still is. Nothing if it isn't certain.
 */
export async function provenAt(
  spot: Spot,
): Promise<Omit<Tag, "tag"> | undefined> {
  const { site, isLatest, version } = spot;
  if (!site) return undefined;
  if (version) {
    const [, place, column] = site.match(/^(.+:\d+):(\d+)$/)!;
    return { place, column: Number(column), code: version };
  }
  const isServer = site.startsWith("about://React/Server/");
  const isModule = site.includes("?id=") && !isServer;
  // These don't say which version they're from.
  if ((isServer || isModule) && !isLatest) return undefined;
  const made = madeAt(site);
  if (!isModule && !made) return undefined;
  try {
    const found = await find(spot);
    if (!found || !/:\d+$/.test(found.place)) return undefined;
    const file = site
      .replace(/^about:\/\/React\/Server\//, "")
      .replace(/:\d+:\d+$/, "");
    const text = isServer ? await textFrom(file, found.place) : found.text;
    if (isModule && !text) return undefined;
    return {
      place: found.place,
      ...(!isModule && { made }),
      ...(text && { code: idOf(text) }),
    };
  } catch {
    return undefined;
  }
}
