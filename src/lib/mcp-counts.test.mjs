import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
  entryPoints: ["src/lib/mcp-counts.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { appOf, countUse, isCheck } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);

const { fetch } = globalThis;
/** What Google gets, instead of Google. */
const listen = (answer = () => new Response(null, { status: 204 })) => {
  const sent = [];
  globalThis.fetch = async (to, options) => {
    sent.push({ to: new URL(to), ...JSON.parse(options.body) });
    return answer();
  };
  return sent;
};
const live = () => {
  process.env.VERCEL_ENV = "production";
  process.env.GOOGLE_ANALYTICS_SECRET = "not-a-real-one";
};
afterEach(() => {
  globalThis.fetch = fetch;
  delete process.env.VERCEL_ENV;
  delete process.env.GOOGLE_ANALYTICS_SECRET;
});

test("an app is only ever one of the names on the list", () => {
  for (const [name, app] of [
    ["claude-code", "Claude Code"],
    ["claude-ai", "Claude"],
    ["Anthropic/ClaudeAI", "Claude"],
    ["claude-ai (via mcp-remote 0.1.37)", "Claude"],
    ["cursor-vscode", "Cursor"],
    ["Visual Studio Code", "VS Code"],
    ["Visual Studio Code - Insiders", "VS Code"],
    ["codex-mcp-client", "Codex"],
    ["openai-mcp", "ChatGPT"],
    ["gemini-cli-mcp-client", "Gemini"],
    ["Zed", "Zed"],
    ["Ada Lovelace's laptop, ada@example.com", "other"],
    ["x".repeat(50_000), "other"],
    ["", "not said"],
    [undefined, "not said"],
    [{ name: "claude" }, "not said"],
  ])
    assert.equal(appOf({ name, version: "1" }), app, String(name).slice(0, 60));
  for (const client of [undefined, null, "claude-code", 7, []])
    assert.equal(appOf(client), "not said");
});

test("a use is counted with nothing about who it was", async () => {
  live();
  const sent = listen();
  await countUse("mcp_tool", { tool: "add_sounds", set: "upright" });
  await countUse("mcp_connect", { app: "Cursor" });
  assert.equal(sent[0].to.origin, "https://www.google-analytics.com");
  assert.deepEqual(
    sent.map(({ events }) => events),
    [
      [{ name: "mcp_tool", params: { tool: "add_sounds", set: "upright" } }],
      [{ name: "mcp_connect", params: { app: "Cursor" } }],
    ],
  );
  // The same for everyone, and nothing else beside it.
  assert.equal(sent[0].client_id, sent[1].client_id);
  assert.match(sent[0].client_id, /^\d+\.\d+$/, "or Google leaves it out");
  assert.deepEqual(Object.keys(sent[0]).sort(), [
    "client_id",
    "consent",
    "events",
    "to",
  ]);
});

test("nothing is counted off the live site or without the secret", async () => {
  const sent = listen();
  live();
  process.env.VERCEL_ENV = "preview";
  await countUse("mcp_tool", { tool: "list_presets" });
  delete process.env.VERCEL_ENV;
  await countUse("mcp_tool", { tool: "list_presets" });
  live();
  delete process.env.GOOGLE_ANALYTICS_SECRET;
  await countUse("mcp_tool", { tool: "list_presets" });
  assert.equal(sent.length, 0);
});

test("our own checks aren’t counted", () => {
  const from = (agent) =>
    new Request("https://example.com/mcp", {
      headers: agent ? { "User-Agent": agent } : {},
    });
  assert.equal(isCheck(from("tonette-check/1")), true);
  assert.equal(isCheck(from("claude-code/2.1")), false);
  assert.equal(isCheck(from()), false);
});

test("Google being away breaks nothing", async () => {
  live();
  listen(() => {
    throw new Error("away");
  });
  await countUse("mcp_connect", { app: "Claude" });
});
