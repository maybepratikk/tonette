// What people see and hear in the chat, in the apps that can show it (MCP
// Apps): the presets that were suggested, to play and to pick from. It's one
// page without anything from outside but the sounds, and it talks to the app
// around it with messages. In a terminal there's /library/hear instead.

export const VIEW_URI = "ui://tonette/hear";
export const VIEW_TYPE = "text/html;profile=mcp-app";
/** The extension of MCP that all of this is. */
export const VIEWS = "io.modelcontextprotocol/ui";

export const viewAbout = {
  uri: VIEW_URI,
  name: "hear",
  title: "Hear the presets",
  description: "Plays the presets that were suggested, to pick one.",
  mimeType: VIEW_TYPE,
};

/** What it may reach: the sounds, and nothing else. */
export const viewMeta = (origin: string) => ({
  ui: {
    prefersBorder: false,
    csp: { connectDomains: [origin], resourceDomains: [] },
  },
});

const css = `
:root {
  color-scheme: light dark;
  --text: light-dark(#171717, #fafafa);
  --quiet: light-dark(#737373, #a3a3a3);
  --card: light-dark(#f5f5f5, #1f1f1f);
  --control: light-dark(rgb(0 0 0 / 0.05), rgb(255 255 255 / 0.06));
  --hover: light-dark(rgb(0 0 0 / 0.08), rgb(255 255 255 / 0.1));
  --main: light-dark(#171717, #fafafa);
  --on-main: light-dark(#fafafa, #171717);
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
* { box-sizing: border-box; margin: 0; }
body {
  font: 14px/1.5 var(--font-sans, ui-sans-serif, system-ui, sans-serif);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
}
main { display: grid; gap: 8px; }
article { display: grid; gap: 12px; padding: 16px; border-radius: 20px; background: var(--card); }
h2 { font-size: 14px; font-weight: 525; }
p { color: var(--quiet); text-wrap: pretty; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.row .use { margin-left: auto; }
button {
  height: 32px; padding: 0 12px; border: 0; border-radius: 99px;
  font: inherit; font-size: 13px; color: inherit; background: var(--control);
  cursor: pointer;
  transition: background-color 150ms ease-out, scale 150ms ease-out;
}
@media (pointer: coarse) { button { height: 40px; padding: 0 14px; } }
button:active { scale: 0.97; }
button:focus-visible { outline: 3px solid var(--hover); outline-offset: 1px; }
button.on { background: var(--hover); }
button.use { background: var(--main); color: var(--on-main); }
button.link { background: none; color: var(--quiet); }
@media (hover: hover) {
  button:hover { background: var(--hover); }
  button.use:hover { background: var(--main); }
  button.link:hover { background: none; color: var(--text); }
}
footer { display: flex; flex-wrap: wrap; justify-content: space-between; padding: 0 4px; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

// Written for the browser as it is: no build step touches it.
const js = `
const waiting = new Map();
let last = 0;
const post = (message) => parent.postMessage({ jsonrpc: "2.0", ...message }, "*");
const call = (method, params) =>
  new Promise((done, fail) => {
    waiting.set(++last, { done, fail });
    post({ id: last, method, params });
  });

const themed = (context) => {
  if (!context) return;
  if (context.theme) document.documentElement.dataset.theme = context.theme;
  for (const [name, value] of Object.entries(context.styles?.variables ?? {}))
    if (name.startsWith("--font") && value)
      document.documentElement.style.setProperty(name, value);
};

addEventListener("message", ({ source, data }) => {
  if (source !== parent || data?.jsonrpc !== "2.0") return;
  const { id, method, params, result, error } = data;
  if (!method) {
    const one = waiting.get(id);
    waiting.delete(id);
    if (error) one?.fail(error);
    else one?.done(result);
  } else if (method === "ui/notifications/tool-result") show(params);
  else if (method === "ui/notifications/host-context-changed") themed(params);
  else if (method === "ui/resource-teardown") post({ id, result: {} });
  else if (id !== undefined) post({ id, result: {} });
});

let context;
const files = new Map();
const load = (url) => {
  if (!files.has(url)) {
    const file = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(response.status);
        return response.arrayBuffer();
      })
      .then((bytes) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(bytes));
    file.catch(() => files.delete(url));
    files.set(url, file);
  }
  return files.get(url);
};
const audio = () => {
  // So that a phone on silent still plays what someone presses to hear.
  try { navigator.audioSession.type = "playback"; } catch {}
  context ??= new AudioContext({ latencyHint: "interactive" });
  if (context.state !== "running") context.resume();
  return context;
};
let playing;
const play = async (url) => {
  const ctx = audio();
  const mine = (playing = {});
  const buffer = await load(url).catch(() => {});
  if (!buffer || playing !== mine) return 0;
  const source = new AudioBufferSourceNode(ctx, { buffer });
  source.connect(ctx.destination);
  source.start();
  return buffer.duration;
};

const make = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
};
const button = (text, className, press) => {
  const element = make("button", text, className);
  element.type = "button";
  element.addEventListener("click", () => press(element));
  return element;
};
const say = (text) =>
  call("ui/message", { role: "user", content: [{ type: "text", text }] });

function show({ _meta }) {
  const view = _meta?.["tonette/view"];
  const main = document.querySelector("main");
  if (!view) return main.replaceChildren();
  const { origin, hear, sounds, options } = view;
  const times = {};
  const cards = options.map(({ id, name, about, suits, takes }) => {
    const card = make("article");
    const text = make("div");
    text.append(make("h2", name), make("p", about + " For " + suits + "."));
    const row = make("div", "", "row");
    sounds.forEach((sound, i) => {
      const fileOf = (take) =>
        origin + "/library/" + id + "/" + sound.id + (take ? "-" + (take + 1) : "") + ".mp3";
      load(fileOf(0)).catch(() => {});
      const one = button(sound.name, "", () => {
        const time = (times[id + sound.id] = (times[id + sound.id] ?? 0) + 1);
        for (const other of document.querySelectorAll(".on")) other.classList.remove("on");
        one.classList.add("on");
        play(fileOf((time - 1) % takes[i]));
      });
      one.setAttribute("aria-label", "Play " + name + ": " + sound.name);
      row.append(one);
    });
    row.append(
      button("Use " + name, "use", () =>
        say("Use the " + name + " preset from Tonette (" + id + ")."),
      ),
    );
    card.append(text, row);
    return card;
  });
  const end = make("footer");
  end.append(
    button("Show me others", "link", () =>
      say("Show me other presets than " + options.map(({ name }) => name).join(", ") + "."),
    ),
    button("Hear every sound", "link", () => call("ui/open-link", { url: hear })),
  );
  main.replaceChildren(...cards, end);
}

new ResizeObserver(() => {
  const { width, height } = document.querySelector("main").getBoundingClientRect();
  if (height) post({
    method: "ui/notifications/size-changed",
    params: { width: Math.ceil(width), height: Math.ceil(height) },
  });
}).observe(document.querySelector("main"));

call("ui/initialize", {
  protocolVersion: "2026-01-26",
  appInfo: { name: "tonette", version: "1.0.0" },
  appCapabilities: { availableDisplayModes: ["inline"] },
}).then((host) => {
  themed(host?.hostContext);
  post({ method: "ui/notifications/initialized", params: {} });
}, () => {});
`;

export const viewHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Hear the presets</title>
<style>${css}</style>
</head>
<body>
<main></main>
<script type="module">${js}</script>
</body>
</html>
`;
