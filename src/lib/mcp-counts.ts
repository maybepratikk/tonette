// How often agents use `/mcp`, for the site's Google Analytics. It counts uses,
// not people: which app connected, which tool answered, and which preset it was
// asked to add. What someone wrote never comes here, nor who they are.

/** The site's property. Every visitor's browser gets this too. */
const PROPERTY = "G-S159292WX7";
/** Google wants a visitor, as two numbers. It's the same one for everybody. */
const EVERYONE = "1.1";
/** How long Google may take, in milliseconds. Nobody waits for it. */
const PATIENCE = 3000;

/** What an app calls itself is up to the app, so only these are ever passed on. */
const APPS: [has: RegExp, app: string][] = [
  [/claude[-_ ]?code/, "Claude Code"],
  [/claude/, "Claude"],
  [/cursor/, "Cursor"],
  [/visual studio code|vs ?code|copilot/, "VS Code"],
  [/codex/, "Codex"],
  [/openai|chatgpt/, "ChatGPT"],
  [/gemini|antigravity/, "Gemini"],
  [/windsurf|codeium/, "Windsurf"],
  [/^zed\b/, "Zed"],
];

/** The app that sent a request, from its `clientInfo`. */
export function appOf(client: unknown) {
  const name =
    typeof client === "object" && client !== null && "name" in client
      ? client.name
      : undefined;
  if (typeof name !== "string" || !name.trim()) return "not said";
  const said = name.slice(0, 100).toLowerCase();
  return APPS.find(([has]) => has.test(said))?.[1] ?? "other";
}

export type Use = "mcp_connect" | "mcp_tool";

/** Our own checks of the live site say so, and aren't counted. */
export const isCheck = (request: Request) =>
  request.headers.get("user-agent")?.startsWith("tonette-check") ?? false;

/**
 * Counts one use. It never throws, and does nothing on a preview, on someone's
 * computer, or without the secret, which is only in the host's settings.
 */
export async function countUse(name: Use, params: Record<string, string>) {
  const secret = process.env.GOOGLE_ANALYTICS_SECRET;
  if (!secret || process.env.VERCEL_ENV !== "production") return;
  const to = new URL("https://www.google-analytics.com/mp/collect");
  to.searchParams.set("measurement_id", PROPERTY);
  to.searchParams.set("api_secret", secret);
  try {
    await fetch(to, {
      method: "POST",
      body: JSON.stringify({
        client_id: EVERYONE,
        consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
        events: [{ name, params }],
      }),
      signal: AbortSignal.timeout(PATIENCE),
    });
  } catch {
    // One use less in the numbers.
  }
}
