import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { packageName } from "@/lib/site";
import { after, isVersion } from "@/lib/version";
import { commandFor, install, installed } from "./install";

const isLocal = (address: string | undefined) => {
  try {
    const { hostname } = new URL(address!);
    return /^(localhost|.+\.localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
  } catch {
    return false;
  }
};

const say = (text: string) => console.log(` ${packageName}: ${text}`);

async function body(request: IncomingMessage) {
  let text = "";
  for await (const part of request) {
    text += part;
    if (text.length > 200) throw new Error("Too long");
  }
  return JSON.parse(text);
}

/**
 * Answers the panel, on this computer only. A page anywhere else can't ask for
 * anything, and all there is to ask for is a newer version of this package.
 */
export function answering(root: string, restart: () => void) {
  // Another one says that the server has started again.
  const id = randomUUID();
  let busy: Promise<string | undefined> | undefined;

  return async (request: IncomingMessage, response: ServerResponse) => {
    const { headers, method } = request;
    const reply = (status: number, content?: object) => {
      response.writeHead(status, {
        "cache-control": "no-store",
        "content-type": "application/json",
        ...(isLocal(headers.origin) && {
          "access-control-allow-origin": headers.origin,
          "access-control-allow-headers": "content-type",
          vary: "origin",
        }),
      });
      response.end(content && JSON.stringify(content));
    };
    // The name it was asked by as well, or any name could be made to lead here.
    if (
      !isLocal(`http://${headers.host}`) ||
      (headers.origin !== undefined && !isLocal(headers.origin))
    )
      return reply(403);
    if (method === "OPTIONS") return reply(204);
    if (method === "GET") return reply(200, { id, version: installed(root) });
    // A form on a page can send text, but not this.
    if (
      method !== "POST" ||
      !headers.origin ||
      headers["content-type"] !== "application/json"
    )
      return reply(403);

    let version: unknown;
    try {
      ({ version } = await body(request));
    } catch {}
    const now = installed(root);
    if (!isVersion(version) || !now) return reply(400);
    if (after(version, now)) {
      if (!busy) {
        say(`${commandFor(root, version).join(" ")}`);
        busy = install(root, version).finally(() => (busy = undefined));
      }
      const wrong = await busy;
      if (wrong) {
        say(`it couldn't be installed.\n${wrong}`);
        return reply(200, { done: false });
      }
      say(`${version} is in. Starting the server again.`);
    }
    response.once("finish", () => setTimeout(restart, 100));
    reply(200, { done: true, id });
  };
}
