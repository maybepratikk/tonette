import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { Aliases } from "./find";
import { keyFor } from "./key";
import { answering } from "./lazy";

/** Below what systems hand out by themselves, and the same for a project each
 * time, as Next.js and Vite start over with their cache when a value changes. */
const portFor = (root: string) =>
  21000 + (createHash("sha256").update(root).digest().readUInt32BE() % 9000);

/** How often it looks whether the one before it has gone, in ms. */
const AGAIN = 500;

interface Options {
  /** Where `~/…` and the like lead, for who doesn't say so in a tsconfig. */
  aliases?: Aliases;
  /** Whether it waits for the port, where one can start before another ends. */
  waits?: boolean;
}

/**
 * Answers the panel at an address of its own, for a dev server that has no room
 * for it. Gives that address, and a function that stops it.
 */
export function serve(
  root: string,
  restart: () => void,
  { aliases, waits }: Options = {},
) {
  const port = portFor(root);
  const key = keyFor(root);
  const answer = answering(root, key, restart, aliases);
  let again: ReturnType<typeof setTimeout> | undefined;
  let isOver = false;
  const server = createServer(
    (request, response) => void answer(request, response),
  );
  const listen = () => server.listen(port, "127.0.0.1");
  // Another of its processes has it already.
  server.on("error", () => {
    if (waits && !isOver) again = setTimeout(listen, AGAIN).unref();
  });
  listen();
  // It never keeps one of them going.
  server.unref();
  return {
    address: `http://127.0.0.1:${port}/?key=${key}`,
    close: () =>
      new Promise<void>((done) => {
        isOver = true;
        clearTimeout(again);
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}
