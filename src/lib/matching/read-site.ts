import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";
import { readDesign } from "./read-design";

// Fetches a public page and its stylesheets. The address comes from a
// visitor, so it must not reach anything only this server can: every address
// a name resolves to is checked as the connection is made, redirects included.

// All that's read for one page, counted once it's unpacked.
const LIMIT = 8_000_000;
// Large sites split their CSS into dozens of files.
const SHEETS = 48;
const TIMEOUT = 8000;

const closed = new BlockList();
for (const [address, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const)
  closed.addSubnet(address, bits);

/** IPv6 is only let through in the range used for public addresses. */
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
for (const [address, bits] of [
  ["2001::", 23],
  ["2002::", 16],
  ["2001:db8::", 32],
  ["3fff::", 20],
] as const)
  closed.addSubnet(address, bits, "ipv6");

const isPublic = (address: string) =>
  isIP(address) === 4
    ? !closed.check(address)
    : publicV6.check(address, "ipv6") && !closed.check(address, "ipv6");

const publicLookup: LookupFunction = (host, options, done) =>
  lookup(host, { ...options, all: true }, (error, addresses) => {
    if (error) return done(error, "", 0);
    const open = addresses.filter(({ address }) => isPublic(address));
    if (!open.length || open.length < addresses.length)
      return done(new Error("Not a public address"), "", 0);
    if (options.all) return done(null, open);
    done(null, open[0].address, open[0].family);
  });

/** What's left of the limit, shared by everything one page needs. */
interface Budget {
  left: number;
}

function get(url: URL, signal: AbortSignal, budget: Budget, redirects = 4) {
  return new Promise<{ url: URL; text: string }>((resolve, reject) => {
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (!/^https?:$/.test(url.protocol) || url.username || url.password)
      return reject(new Error("Not a web address"));
    if (url.port && !["80", "443"].includes(url.port))
      return reject(new Error("Not a public address"));
    // A bare address skips the lookup, so it's checked here.
    if (isIP(host) && !isPublic(host))
      return reject(new Error("Not a public address"));

    const { get: request } = url.protocol === "https:" ? https : http;
    request(
      url,
      {
        lookup: publicLookup,
        signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; tonette)",
          Accept: "text/html,text/css,*/*;q=0.1",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      (response) => {
        const { statusCode = 0, headers } = response;
        if (statusCode >= 300 && statusCode < 400 && headers.location) {
          response.destroy();
          if (!redirects) return reject(new Error("Too many redirects"));
          let next: URL;
          try {
            next = new URL(headers.location, url);
          } catch {
            return reject(new Error("Not a web address"));
          }
          return resolve(get(next, signal, budget, redirects - 1));
        }
        if (statusCode !== 200) {
          response.destroy();
          return reject(new Error(`Answered ${statusCode}`));
        }
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => {
          budget.left -= chunk.length;
          if (budget.left < 0) response.destroy(new Error("Too large"));
          else chunks.push(chunk);
        });
        response.on("error", reject);
        response.on("end", () => {
          try {
            const body = Buffer.concat(chunks);
            const options = { maxOutputLength: Math.max(budget.left, 1) };
            const encoding = headers["content-encoding"];
            const plain =
              encoding === "gzip"
                ? gunzipSync(body, options)
                : encoding === "br"
                  ? brotliDecompressSync(body, options)
                  : encoding === "deflate"
                    ? inflateSync(body, options)
                    : body;
            if (plain !== body) budget.left -= plain.length;
            resolve({ url, text: plain.toString("utf8") });
          } catch (error) {
            reject(error);
          }
        });
      },
    ).on("error", reject);
  });
}

/** Each piece of text from one mark to the next other one. */
function between(text: string, open: string, close: string) {
  // İ is longer in lower case, which would move everything after it.
  const lower = text.replaceAll("İ", "I").toLowerCase();
  const found: string[] = [];
  let from = 0;
  for (;;) {
    const start = lower.indexOf(open, from);
    const end = start < 0 ? -1 : lower.indexOf(close, start);
    if (end < 0) return found;
    found.push(text.slice(start, end));
    from = end + close.length;
  }
}

/** The design of the page at this address. */
export async function readSite(address: string) {
  const signal = AbortSignal.timeout(TIMEOUT);
  const typed = /^[a-z][a-z\d+.-]*:\/\//i.test(address)
    ? address
    : `https://${address}`;
  const budget = { left: LIMIT };
  const { url, text: html } = await get(new URL(typed), signal, budget);

  const inline = between(html, "<style", "</style>").map((element) =>
    element.slice(element.indexOf(">") + 1),
  );
  const links = between(html, "<link", ">")
    .filter((tag) => tag.length < 2000)
    .filter((tag) => /rel=["']?[^"'>]{0,60}stylesheet/i.test(tag))
    .flatMap((tag) => {
      const href = tag.match(/href=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
      const path = href?.[1] ?? href?.[2] ?? href?.[3];
      if (!path || !URL.canParse(path.replace(/&amp;/g, "&"), url)) return [];
      return new URL(path.replace(/&amp;/g, "&"), url);
    })
    .slice(0, SHEETS);
  const sheets = await Promise.allSettled(
    links.map((link) => get(link, signal, budget).then(({ text }) => text)),
  );
  const css = [
    ...sheets.flatMap((sheet) =>
      sheet.status === "fulfilled" ? sheet.value : [],
    ),
    ...inline,
  ]
    .join("\n")
    .slice(0, LIMIT);
  return readDesign(css, html);
}
