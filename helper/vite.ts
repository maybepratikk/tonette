import type { IncomingMessage, ServerResponse } from "node:http";
import { resolve } from "node:path";
import { keyFor } from "./key";
import { answering } from "./lazy";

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
    configureServer(server: Server) {
      server.middlewares.use(
        PATH,
        // With what was prepared from the old version made again.
        answering(server.config.root, key, () => void server.restart(true)),
      );
    },
  };
}
