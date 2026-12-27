import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { packageName } from "@/lib/site/site";
import { after, isVersion } from "@/lib/version";
import type { Aliases } from "./find";
import type * as Save from "./bring";
import { commandFor, install, installed } from "./install";
import { HOME } from "./library";

const isLocal = (address: string | undefined) => {
  try {
    const { hostname } = new URL(address!);
    return /^(localhost|.+\.localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
  } catch {
    return false;
  }
};

/** The key it was asked with. An address can be nonsense. */
const keyIn = (address = "") =>
  new URLSearchParams(address.split("?")[1]).get("key");

const say = (text: string) => console.log(` ${packageName}: ${text}`);

/** Only for who saves, as it has to be able to read code. */
const saver = (): Promise<typeof Save> =>
  import(
    new URL(`./save.js${new URL(import.meta.url).search}`, import.meta.url).href
  );

async function body(request: IncomingMessage) {
  let text = "";
  for await (const part of request) {
    text += part;
    if (text.length > 200_000) throw new Error("Too long");
  }
  return JSON.parse(text);
}

/**
 * Answers the panel, on this computer only. A page anywhere else can't ask for
 * anything, and one without the key only which version this is. Only this app's
 * page is given the key. All it can ask for is a newer version of this package,
 * and to have the sounds in the app's code changed, with a preset of the library
 * if one was picked.
 */
export function answering(
  root: string,
  key: string,
  restart: () => void,
  aliases?: Aliases,
) {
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
    // Without the key, as the page that's just been updated has an old address.
    if (method === "GET")
      return reply(200, {
        id,
        version: installed(root),
        saves: true,
        library: HOME,
      });
    // A form on a page can send text, but not this.
    if (
      method !== "POST" ||
      !headers.origin ||
      keyIn(request.url) !== key ||
      headers["content-type"] !== "application/json"
    )
      return reply(403);

    let version: unknown;
    let saving: unknown;
    try {
      ({ version, save: saving } = await body(request));
    } catch {}
    if (saving) {
      try {
        const { asked, save } = await saver();
        const wanted = asked(saving);
        if (!wanted) return reply(400);
        const { files, ...answer } = await save(root, wanted, aliases);
        if (files.length) say(`saved in ${files.join(", ")}`);
        return reply(200, answer);
      } catch (error) {
        say(`it couldn't save.\n${error}`);
        return reply(500);
      }
    }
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
