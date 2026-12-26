import type { IncomingMessage, ServerResponse } from "node:http";
import { installed } from "./install";
import type { answering as Answering } from "./answer";
import type { Aliases } from "./find";

/**
 * Answers the panel once it asks for something, so a dev server starts as fast
 * as without it. A server that starts again in the same process would keep the
 * old code, as Node.js only reads a file once: another version is another
 * address.
 */
export function answering(
  root: string,
  key: string,
  restart: () => void,
  aliases?: Aliases,
) {
  const file = new URL(`./helper.js?${installed(root)}`, import.meta.url).href;
  let made: Promise<ReturnType<typeof Answering>> | undefined;
  return async (request: IncomingMessage, response: ServerResponse) => {
    // Nothing that goes wrong here may stop someone's dev server.
    try {
      made ??= import(file).then(({ answering }) =>
        answering(root, key, restart, aliases),
      );
      await (
        await made
      )(request, response);
    } catch (error) {
      console.error(error);
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }
  };
}
