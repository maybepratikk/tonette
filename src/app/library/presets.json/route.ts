import { byKind } from "@/lib/library/library";

// Every preset in a few words, for `tonette list`.

export const dynamic = "force-static";

export const GET = () =>
  Response.json(
    byKind.flatMap(({ name: kind, sets }) =>
      sets.map(({ id, name, about }) => ({ id, name, about, kind })),
    ),
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
