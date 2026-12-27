import { notFound } from "next/navigation";
import { sets, THINGS, thingSounds } from "@/lib/library/library";
import { codeOf } from "@/lib/library/library-code";
import { originOf } from "@/lib/site/origin";
import { when } from "../../../../../library/when.mjs";

// What goes with a preset's sounds, which are files in public/library and come
// before this. `tonette add` asks for preset.json, with how many takes there
// are of each, and what each is for. Whoever fetches the files alone gets their player: tonette.js,
// and tonette.d.ts for its types. `?only=click,success` has it know just those,
// and `?things=light-on` some real things as well.

const CACHE = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
};

const uses: Record<string, string> = when;

/** Which sounds a preset has, how many takes of each, and when it plays. */
function presetFor(id: string) {
  const set =
    id === THINGS
      ? { id, name: "Real things", sounds: thingSounds }
      : sets.find((set) => set.id === id);
  return (
    set && {
      id: set.id,
      name: set.name,
      takes: Object.fromEntries(
        Object.entries(set.sounds).map(([name, { takes = 1 }]) => [
          name,
          takes,
        ]),
      ),
      uses: Object.fromEntries(
        Object.keys(set.sounds).map((name) => [name, uses[name]]),
      ),
    }
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ set: string; file: string }> },
) {
  const { set, file } = await params;
  if (file === "preset.json") {
    const preset = presetFor(set);
    if (!preset) notFound();
    return Response.json(preset, { headers: CACHE });
  }
  if (file !== "tonette.js" && file !== "tonette.d.ts") notFound();
  const { searchParams: asked } = new URL(request.url);
  const list = (name: string) => asked.get(name)?.split(",").filter(Boolean);
  const code = codeOf(originOf(request), set, list("only"), list("things"));
  if (!code) notFound();
  return new Response(file === "tonette.js" ? code.js : code.types, {
    headers: {
      "Content-Type":
        file === "tonette.js"
          ? "text/javascript; charset=utf-8"
          : "text/plain; charset=utf-8",
      ...CACHE,
    },
  });
}
