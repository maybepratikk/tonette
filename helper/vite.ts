import type { IncomingMessage, ServerResponse } from "node:http";
import { answering } from "./answer";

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
  return {
    name: "tonette",
    apply: "serve" as const,
    // Where the panel finds it (toolbar/helper.ts).
    config: () => ({
      define: { __TONETTE_HELPER__: JSON.stringify(PATH) },
    }),
    configureServer(server: Server) {
      server.middlewares.use(
        PATH,
        // With what was prepared from the old version made again.
        answering(server.config.root, () => void server.restart(true)),
      );
    },
  };
}
