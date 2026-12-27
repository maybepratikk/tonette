import { after } from "next/server";
import {
  callTool,
  instructions,
  NotThere,
  prompts,
  promptText,
  tools,
} from "@/lib/library-mcp";
import {
  VIEW_TYPE,
  VIEW_URI,
  viewAbout,
  viewHtml,
  viewMeta,
  VIEWS,
} from "@/lib/library-view";
import { appOf, countUse, isCheck, type Use } from "@/lib/mcp-counts";
import { originOf } from "@/lib/origin";
import { site } from "@/lib/site";

// The library for coding agents, over MCP. Every request stands alone, so it
// runs on any server and keeps nothing. The newest version of MCP has no
// handshake: each request says which version it speaks. Older agents still
// begin with `initialize`, and get the answers of their time. How often it's
// used is counted once an answer is on its way (`mcp-counts.ts`).

const NEWEST = "2026-07-28";
const OLDER = ["2025-11-25", "2025-06-18", "2025-03-26"];
const VERSIONS = [NEWEST, ...OLDER];

/** More than any request here needs, in characters. */
const LONGEST = 20_000;
/** How long an agent may keep the list of tools, in milliseconds. */
const KEEP = 3_600_000;

const about = (origin: string) => ({
  name: "tonette",
  title: site.name,
  version: "1.0.0",
  description: "Free UI sound effects for websites and apps",
  websiteUrl: `${origin}/library`,
  // On white: apps show it on their own background, light or dark. Claude
  // doesn't read these. It shows the icon of the whole domain, or the one that's
  // uploaded with a listing in its directory.
  icons: [
    {
      src: `${origin}/logo-on-white.png`,
      mimeType: "image/png",
      sizes: ["512x512"],
    },
    {
      src: `${origin}/logo-on-white.svg`,
      mimeType: "image/svg+xml",
      sizes: ["any"],
    },
  ],
});
const capabilities = {
  tools: {},
  prompts: {},
  resources: {},
  extensions: { [VIEWS]: {} },
};

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};

type Fields = Record<string, unknown>;
const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type Id = string | number | null;
const answer = (id: Id, result: Fields) =>
  Response.json({ jsonrpc: "2.0", id, result }, { headers });
const refuse = (
  id: Id,
  status: number,
  code: number,
  message: string,
  data?: Fields,
) =>
  Response.json(
    { jsonrpc: "2.0", id, error: { code, message, data } },
    { status, headers },
  );

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > LONGEST)
    return refuse(null, 413, -32600, "The request is too long");
  let message: unknown;
  try {
    message = JSON.parse(text);
  } catch {
    return refuse(null, 400, -32700, "That isn't JSON");
  }
  if (!isObject(message) || typeof message.method !== "string")
    return refuse(null, 400, -32600, "Send one JSON-RPC request");
  const { method, params = {} } = message;
  // Something it only wants known, like that it's ready.
  if (message.id === undefined)
    return new Response(null, { status: 202, headers });
  if (typeof message.id !== "string" && typeof message.id !== "number")
    return refuse(null, 400, -32600, "`id` is a string or a number");
  const { id } = message;
  if (!isObject(params))
    return refuse(id, 400, -32602, "`params` is an object");

  const meta = isObject(params._meta) ? params._meta : {};
  const said = meta["io.modelcontextprotocol/protocolVersion"];
  const header = request.headers.get("mcp-protocol-version");
  const isNew =
    said !== undefined || header === NEWEST || method === "server/discover";
  if (isNew) {
    if (said !== undefined && said !== NEWEST)
      return refuse(id, 400, -32022, "Unsupported protocol version", {
        supported: VERSIONS,
        requested: said,
      });
    if (
      said === undefined ||
      !isObject(meta["io.modelcontextprotocol/clientCapabilities"])
    )
      return refuse(
        id,
        400,
        -32602,
        "`_meta` needs the protocol version and the client's capabilities",
      );
    const named = request.headers.get("mcp-name");
    const isNamed = /^(tools\/call|prompts\/get|resources\/read)$/.test(method);
    if (
      header !== said ||
      request.headers.get("mcp-method") !== method ||
      (isNamed && named !== (params.uri ?? params.name))
    )
      return refuse(id, 400, -32020, "The headers don't match the request");
  } else if (header && !VERSIONS.includes(header))
    return refuse(id, 400, -32022, "Unsupported protocol version", {
      supported: VERSIONS,
      requested: header,
    });

  /** The newest version also wants to know that this is all of it. */
  const whole = (result: Fields) =>
    answer(id, isNew ? { resultType: "complete", ...result } : result);
  const keep = isNew ? { ttlMs: KEEP, cacheScope: "public" } : {};
  const origin = originOf(request);
  const isOurs = isCheck(request);
  const count = (use: Use, params: Record<string, string>) => {
    if (!isOurs) after(() => countUse(use, params));
  };

  switch (method) {
    case "server/discover":
      return whole({
        supportedVersions: VERSIONS,
        capabilities,
        instructions,
        _meta: { "io.modelcontextprotocol/serverInfo": about(origin) },
        ...keep,
      });
    case "initialize": {
      count("mcp_connect", { app: appOf(params.clientInfo) });
      const asked = params.protocolVersion;
      return answer(id, {
        protocolVersion:
          typeof asked === "string" && OLDER.includes(asked) ? asked : OLDER[0],
        capabilities,
        serverInfo: about(origin),
        instructions,
      });
    }
    case "ping":
      return whole({});
    case "tools/list":
      // There's no handshake to count, but every agent needs these first, and
      // keeps them for a while.
      if (isNew)
        count("mcp_connect", {
          app: appOf(meta["io.modelcontextprotocol/clientInfo"]),
        });
      return whole({ tools, ...keep });
    case "tools/call": {
      const { name, arguments: args = {} } = params;
      if (!isObject(args))
        return refuse(id, 400, -32602, "`arguments` is an object");
      const say = (text: string, more: Fields = {}) =>
        whole({ content: [{ type: "text", text }], isError: false, ...more });
      try {
        const found = callTool(origin, name, args);
        if (!found)
          return refuse(
            id,
            200,
            -32602,
            `Unknown tool: ${String(name).slice(0, 60)}`,
          );
        // It answered, so these are names from the lists, not someone's words.
        count("mcp_tool", {
          tool: String(name),
          ...(name === "add_sounds" && { set: String(args.preset) }),
        });
        return say(
          found.text,
          found.view && { _meta: { "tonette/view": found.view } },
        );
      } catch (error) {
        // The agent reads what was wrong, and asks again.
        if (error instanceof NotThere)
          return say(error.message, { isError: true });
        throw error;
      }
    }
    case "prompts/list":
      return whole({ prompts, ...keep });
    case "prompts/get": {
      const { name, arguments: args } = params;
      if (!prompts.some((prompt) => prompt.name === name))
        return refuse(id, 200, -32602, "There's no such prompt");
      const feel = isObject(args) ? args.feel : undefined;
      const text = promptText(
        typeof feel === "string" ? feel.slice(0, 300) : undefined,
      );
      return whole({
        messages: [{ role: "user", content: { type: "text", text } }],
      });
    }
    case "resources/list":
      return whole({ resources: [viewAbout], ...keep });
    case "resources/templates/list":
      return whole({ resourceTemplates: [], ...keep });
    case "resources/read":
      if (params.uri !== VIEW_URI)
        return refuse(id, 200, -32602, "There's no such resource");
      return whole({
        contents: [
          {
            uri: VIEW_URI,
            mimeType: VIEW_TYPE,
            text: viewHtml,
            _meta: viewMeta(origin),
          },
        ],
        ...keep,
      });
    default:
      return refuse(id, isNew ? 404 : 200, -32601, "Method not found");
  }
}

/** People who open the address see what it's for. */
export function GET(request: Request) {
  if (request.headers.get("accept")?.includes("text/html"))
    return Response.redirect(`${originOf(request)}/library#connect`, 307);
  return new Response(null, {
    status: 405,
    headers: { ...headers, Allow: "POST" },
  });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...headers,
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers":
        "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id",
      "Access-Control-Max-Age": "86400",
    },
  });
}
