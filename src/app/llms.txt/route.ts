import { latest } from "@/lib/site/changelog";
import {
  checked,
  type Comparison,
  packages,
  sites,
  versus,
} from "@/lib/site/compare";
import { soundGroups } from "@/lib/sound/about";
import { soundTotal } from "@/lib/site/facts";
import { howTos } from "@/lib/site/how-to";
import {
  byKind,
  moments,
  sets,
  soundCount,
  things,
  THINGS,
} from "@/lib/library/library";
import { links, morePages, packageName, pages, site } from "@/lib/site/site";
import { siteUrl } from "@/lib/site/site-url";
import { soundKinds } from "@/lib/library/sound-kinds";

export const dynamic = "force-static";

const page = (path: string) => new URL(path, siteUrl).href;
const npm = `https://www.npmjs.com/package/${packageName}`;

/** A comparison as a table in Markdown. */
const table = ({ kind, columns, rows }: Comparison) =>
  [
    [kind, ...columns],
    [kind, ...columns].map(() => "---"),
    ...rows.map(({ name, values }) => [
      name,
      ...values.map((value) =>
        typeof value === "string" ? value : value ? "Yes" : "No",
      ),
    ]),
  ]
    .map((cells) => `| ${cells.join(" | ")} |`)
    .join("\n");

// What each page is for. One that's new in site.ts or how-to.ts needs its line
// here, or this doesn't compile.
type Path = (typeof pages | typeof morePages)[number]["href"];
const pageAbout: Record<Path, string> = {
  "/docs":
    "how to install it, what plays by itself, and how to play, change and mute the sounds from code",
  "/library":
    "free UI sound effects to hear in real controls, and to add with one command or an agent, or download as MP3",
  "/playground":
    "CDs, bricks, a safe and more, each with sounds of its own to change",
  "/compare": `${site.name} beside ${packages.rows.length - 1} other packages and ${sites.rows.length - 1} sites with UI sounds, how it differs from each, and what it can't do`,
  "/faq":
    "short answers on price, size, frameworks, silence, muting and privacy",
  "/guides":
    "how to do one thing with sound in a web app, with or without a library",
  "/changelog": "what's new in each version of the package",
  "/colophon": "who made it, and the research behind the sounds",
};
const guideAbout: Record<keyof typeof howTos, [label: string, about: string]> =
  {
    click: [
      "Click sounds on React buttons",
      "with an audio file, with Web Audio, or with a library",
    ],
    next: [
      "UI sounds in Next.js",
      "where they go in the App Router and the Pages Router",
    ],
    vs: [
      "Tonette vs use-sound and Howler.js",
      "when to use recordings, and when to use sounds made in the browser",
    ],
  };

const line = (label: string, path: string, about: string) =>
  `- [${label}](${page(path)}): ${about}`;
const pageLine = ({ label, href }: { label: string; href: Path }) =>
  line(label, href, pageAbout[href]);
const guideLines = Object.entries(guideAbout).map(([id, [label, about]]) =>
  line(label, howTos[id as keyof typeof howTos].path, about),
);
/** What an agent can leave out when it has little room. */
const isOptional = ({ href }: { href: Path }) => href === "/colophon";
const allPages = [...pages, ...morePages];
const pageLines = allPages
  .filter((one) => !isOptional(one))
  .flatMap((one) =>
    one.href === "/guides" ? [pageLine(one), ...guideLines] : pageLine(one),
  );

// What this is, for a language model that has only this to go by. See
// llmstxt.org for the shape. It says what the published package does, so
// nothing from a version that isn't out yet.
const text = `# ${site.name}

> ${site.name} gives a website or app its interface sounds. It's an npm package with ${soundTotal} UI sound effects for React, Vue, Svelte and plain pages, and a site to hear and design them. Every sound is made by code as it plays, with the Web Audio API, so there are no audio files.

- Install it with \`npm install ${packageName}\`. It needs React 18 or later. \`${packageName}/vanilla\` works without React, in Vue, Svelte and anything else that Vite builds: call its \`start()\` once, in the file that starts the app.
- The newest version is ${latest()}.
- It's free, under the MIT licence. There are no accounts, and an app that uses it needs nothing from this site.
- Buttons, switches, checkboxes, tabs, menus, dialogs, accordions and sliders play by themselves, going by their roles and states.
- In development it brings a panel that changes the sounds while you listen. Production builds leave the panel out.
- Browsers block audio until someone presses something on the page. Until then, nothing plays.

## Set it up

Add this once, to the file that wraps every page (app/layout.tsx in Next.js, src/App.tsx with Vite):

\`\`\`tsx
import { Sounds } from "${packageName}";

<Sounds />;
\`\`\`

For what can't be seen from outside, such as whether a save worked, play a sound by its name:

\`\`\`tsx
import { play } from "${packageName}";

play("success");
\`\`\`

The package's guide says which of the ${soundTotal} sounds goes with which moment, under "Where each sound goes": copied, saved, failed, deleted and the rest. Give each its own, and leave ordinary buttons as they are.

An element can have another sound, or none:

\`\`\`tsx
<button data-sound="delete">Delete</button>
<button data-sound="none">Quiet</button>
\`\`\`

To change the whole set or one sound, say what's different. The panel's Save button writes this in the app's code, if the helper from \`${packageName}/next\` or \`${packageName}/vite\` is in its config. Copy prompt gives a list of it for a coding agent:

\`\`\`tsx
<Sounds changes={{ all: { preset: "Glass", pitch: 2 }, tap: { decay: 90 } }} />
\`\`\`

Not everyone wants sounds. \`<SoundSettings />\` gives a React app a switch and a volume slider for its settings page, and \`soundSettings(element)\` from \`${packageName}/vanilla\` does the same without React. \`useMuted\` and \`setMuted(true)\` are for a control of your own. The browser remembers what people choose.

Nothing plays on hover. \`<Sounds hover />\` turns on one very quiet sound for it, only for an app whose owner asks for it. \`data-hover-sound="off"\` leaves one element out.

## The ${soundTotal} sounds

${soundGroups.map(({ title, sounds }) => `- ${title}: ${sounds.join(", ")}`).join("\n")}

## The sound library

[The library](${page("/library")}) has ${soundCount.toLocaleString("en")} free UI sound effects as MP3 files, for any website, app, game or video. There are ${sets.length} presets, each with the same ${moments.length} sounds in one style and under the same names, so a whole app matches and another preset changes its style. ${things.length} more are of real things, such as drawers and light switches, and go with any preset.

- Agents: the MCP server at ${page("/mcp")} suggests presets from a description of an app, with a link to hear them, and gives everything to add the one that's picked. It uses HTTP and needs no key or account, and has no limits. In Claude Code: \`claude mcp add --transport http --scope user tonette ${page("/mcp")}\`
- One command puts a preset in a web app with a package.json, and turns the sounds on: npx tonette@latest add {preset}. For Next.js, React, Vue and anything else that Vite builds. The side panel comes along on localhost.
- Downloads, with the MP3 files, the code that plays them and a guide for agents, SKILL.md: ${page("/library/tonette-")}{preset}.zip, or tonette-all.zip for every preset. One sound is at ${page("/library/")}{preset}/{sound}.mp3
${byKind.map(({ name, sets }) => `- ${name}: ${sets.map(({ id, suits }) => `${id} (for ${suits})`).join("; ")}`).join("\n")}
- Each preset has a page, at ${page("/library/")}{preset}, with what you hear in it and all of its sounds
- One kind of sound from every preset, with answers about when to use it: ${soundKinds.map(({ slug, label }) => `[${label}](${page(`/library/${slug}`)})`).join(", ")}
- Sounds in every preset: ${moments.map(({ id }) => id).join(", ")}
- Real things, under the preset name \`${THINGS}\`: ${things.map(({ id }) => id).join(", ")}

## How it compares

Checked on ${checked.text}, in each one's own code and pages. "Plays from" is what makes a sound play: one line for the whole app, attributes on elements, a hook, or a call in your code. Sounds are counted in one preset. Sizes are zipped, without React or audio files.

${table(packages)}

Sites to download UI sounds from:

${table(sites)}

When to pick another one:

${versus.map(({ name, pick }) => `- ${name}: ${pick}`).join("\n")}

## Documentation

- [The package's guide](https://unpkg.com/${packageName}/README.md): everything the package does, in Markdown
- [${packageName} on npm](${npm}): the same guide, with the versions

## Pages

- [${site.name}](${page("/")}): hear every sound, change it, match the set to a website from its link, and check it for sounds that are too loud, too long or too alike
${pageLines.join("\n")}

## Optional

${allPages.filter(isOptional).map(pageLine).join("\n")}
${links.map(({ label, href, about }) => `- [${label}](${href}): ${about}`).join("\n")}
`;

export function GET() {
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
