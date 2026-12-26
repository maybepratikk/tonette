import type { IncomingMessage, ServerResponse } from "node:http";
import { resolve } from "node:path";
import { keyFor } from "./key";
import { answering } from "./lazy";
import { addLines, type Config } from "./lines";

const PATH = "/__tonette";

interface Server {
  config: { root: string };
  middlewares: {
    use: (
      path: string,
      handle: (request: IncomingMessage, response: ServerResponse) => void,
    ) => void;
  };
  restart: (force?: boolean) => Promise<void>;
}

/** For `plugins` in the Vite config. It isn't in builds. */
export function tonette() {
  let key: string;
  return {
    name: "tonette",
    apply: "serve" as const,
    // Where the panel finds it (toolbar/helper.ts).
    config: ({ root = "." }: { root?: string }) => {
      key = keyFor(resolve(root));
      const address = `${PATH}?key=${key}`;
      return { define: { __TONETTE_HELPER__: JSON.stringify(address) } };
    },
    // So that Save knows which element of a Vue template it is.
    configResolved: (config: Config & { root: string }) =>
      addLines(config, config.root),
    configureServer(server: Server) {
      // With what was prepared from the old version made again.
      const answer = answering(
        server.config.root,
        key,
        () => void server.restart(true),
      );
      server.middlewares.use(PATH, (request, response) => {
        // Browsers say when a page is another app's. Here the panel never is.
        const from = request.headers["sec-fetch-site"];
        if (from === "same-site" || from === "cross-site")
          response.writeHead(403).end();
        else void answer(request, response);
      });
    },
  };
}
