import { readSite } from "@/lib/read-site";

/** The design of a public page: /design?url=example.com */
export async function GET(request: Request) {
  const address = new URL(request.url).searchParams.get("url")?.trim();
  if (!address || address.length > 2000)
    return Response.json({ error: "No address" }, { status: 400 });
  try {
    return Response.json(await readSite(address));
  } catch {
    // Why stays here: it could describe the network this server is on.
    return Response.json({ error: "Couldn’t read it" }, { status: 422 });
  }
}
