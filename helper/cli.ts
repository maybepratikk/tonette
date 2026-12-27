#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { packageName, packageVersion, site } from "@/lib/site/site";
import { add, type Done } from "./add";
import { libraryUrl, listed, Stop } from "./library";

// What people and their agents type. It never asks anything, so that it's the
// same for both, and it says each thing that it did.

const isPlain = !process.stdout.isTTY || !!process.env.NO_COLOR;
const style = (code: number) => (text: string) =>
  isPlain ? text : `\x1b[${code}m${text}\x1b[0m`;
const bold = style(1);
const quiet = style(2);

const say = (...lines: string[]) => console.log(lines.join("\n"));
const command = `npx ${packageName}@latest`;

const HELP = `${bold(`${site.name} ${packageVersion}`)}

  ${command} add <preset>   puts a preset's sounds in your app, and turns them on
  ${command} list           all the presets

With add:
  --only click,success       only these of its sounds, beside any you have
  --things drawer-open       sounds of real things as well

Hear them on ${libraryUrl}`;

async function list() {
  const all = await listed();
  for (const kind of new Set(all.map(({ kind }) => kind))) {
    say("", bold(kind));
    for (const { id, about, ...it } of all)
      if (it.kind === kind) say(`  ${id.padEnd(14)} ${quiet(about)}`);
  }
  say("", `Hear them on ${libraryUrl}`, `Then: ${command} add <preset>`);
}

const indented = (lines: string[]) =>
  lines.map((line) => (line ? `    ${line}` : line));

function report(done: Done) {
  const { preset, folder, made, wrote, left, before, dropped } = done;
  const { isOn } = done;
  say(
    "",
    bold(`${preset.name} is in your app.`),
    "",
    ...(done.installed ? [`  ${done.installed} is installed`] : []),
    `  ${Object.keys(preset.takes).length} sounds are in ${folder}`,
    ...made.map((file) => `  ${file} is new`),
    ...wrote.map((file) => `  ${file} has changed`),
  );
  for (const { what, lines } of left) say("", what, "", ...indented(lines));
  if (dropped)
    say(
      "",
      `Your saved changes had all sounds be ${dropped}, which goes before a preset, so that's taken out. The rest of them stay.`,
    );
  if (before)
    say(
      "",
      `The files it had before, at ${before}, are still there. You can delete them.`,
    );
  if (done.restart)
    say(
      "",
      "If your dev server is running, start it again. It only looks for a public folder then, and this app had none.",
    );
  say(
    "",
    `${isOn ? "Start your app and press something. Buttons" : "Then buttons"}, switches, tabs, menus and dialogs sound by themselves, and on localhost there's a panel at the bottom right to change any of it.`,
    "",
    "What only your code knows, it plays, and an element can have a sound of its own:",
    "",
    ...indented([
      `import { play } from "${done.from}";`,
      "",
      `play("${named(preset, "paid success")}");`,
      `<button data-sound="${named(preset, "like delete next add")}">`,
    ]),
    "",
    `Their names, and what each is for, are in ${[...made, ...wrote].find((file) => /sound-preset/.test(file)) ?? "the preset's file"}.`,
    "",
    /(vanilla|plain)$/.test(done.from)
      ? `People need a way to turn sounds off: soundSettings(element) from "${done.from}" puts a switch and a volume slider in there.`
      : `People need a way to turn sounds off: <SoundSettings /> from "${done.from}" is a switch and a volume slider for your settings.`,
  );
}

/** The first of these that it has, or whatever is first in there. */
const named = ({ takes }: Done["preset"], names: string) =>
  names.split(" ").find((name) => Object.hasOwn(takes, name)) ??
  Object.keys(takes)[0];

/** Names, with a comma or a space between them. */
const names = (given: string[] = []) =>
  given.flatMap((each) => each.split(/[\s,]+/)).filter(Boolean);

async function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      only: { type: "string", multiple: true },
      things: { type: "string", multiple: true },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  const [what, preset, ...more] = positionals;
  if (values.version) return say(packageVersion);
  if (!what || values.help || what === "help") return say(HELP);
  if (what === "list" || (what === "add" && !preset)) return list();
  if (what !== "add") throw new Stop(`There's no ${what} here.\n\n${HELP}`);
  if (more.length)
    throw new Stop(
      `An app has one preset, so choose one of ${[preset, ...more].join(", ")}.`,
    );
  report(
    await add(
      process.cwd(),
      { preset, only: names(values.only), things: names(values.things) },
      (doing) => say(quiet(doing)),
    ),
  );
}

/** Node.js only goes through a proxy when it's told to as it starts. */
function throughProxy() {
  const { env } = process;
  const has = ["HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy"].some(
    (name) => env[name],
  );
  if (!has || env.NODE_USE_ENV_PROXY) return false;
  const { status } = spawnSync(
    process.execPath,
    [...process.execArgv, ...process.argv.slice(1)],
    { env: { ...env, NODE_USE_ENV_PROXY: "1" }, stdio: "inherit" },
  );
  process.exitCode = status ?? 1;
  return true;
}

if (!throughProxy())
  run().catch((error) => {
    // Something about how it was typed, in Node.js's own words.
    const isTyped = String(error?.code).startsWith("ERR_PARSE_ARGS");
    if (error instanceof Stop || isTyped) console.error(error.message);
    else console.error(error);
    process.exitCode = 1;
  });
