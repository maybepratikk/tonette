import { mayRead } from "@/lib/matching/rate-limit";
import { readSite } from "@/lib/matching/read-site";

/** The design of a public page: /design?url=example.com */
export async function GET(request: Request) {
  // Browsers say when another site asks. This is only for our own page.
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin")
    return Response.json({ error: "Only for this site" }, { status: 403 });
  const address = new URL(request.url).searchParams.get("url")?.trim();
  if (!address || address.length > 2000)
    return Response.json({ error: "No address" }, { status: 400 });
  // Vercel sets this one itself, so nobody can make theirs up.
  if (!mayRead(request.headers.get("x-real-ip") ?? "someone"))
    return Response.json(
      { error: "Too many at once" },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  try {
    return Response.json(await readSite(address));
  } catch {
    // Why stays here: it could describe the network this server is on.
    return Response.json({ error: "Couldn’t read it" }, { status: 422 });
  }
}
