import { decode } from "@/lib/link";
import { tarball } from "@/lib/package";

/**
 * An npm package made to order: /p/<edits>.tgz, where the edits are written
 * out in the address itself (src/lib/link.ts).
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/p/[file]">,
) {
  const file = decodeURIComponent((await params).file);
  const sounds = file.endsWith(".tgz") ? decode(file.slice(0, -4)) : null;
  if (!sounds) return new Response("No such package.\n", { status: 404 });
  return new Response(new Uint8Array(tarball(sounds)), {
    headers: {
      "Content-Type": "application/gzip",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
