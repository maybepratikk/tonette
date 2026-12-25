import { latest } from "@/lib/changelog";
import { links, packageName, site } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-static";

const page = (path: string) => new URL(path, siteUrl).href;
const npm = `https://www.npmjs.com/package/${packageName}`;

// What this is, for a language model that has only this to go by. See
// llmstxt.org for the shape. It says what the published package does, so
// nothing from a version that isn't out yet.
const text = `# ${site.name}

> ${site.name} gives a website or app its interface sounds. It's an npm package with 44 UI sound effects for React, Vue, Svelte and plain pages, and a site to hear and design them. Every sound is made by code as it plays, with the Web Audio API, so there are no audio files.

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

The package's guide says which of the 44 sounds goes with which moment, under "Where each sound goes": copied, saved, failed, deleted and the rest. Give each its own, and leave ordinary buttons as they are.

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

## The 44 sounds

- Pressing: tap, toggle, select, tick, step, like, rate, delete, shutter
- Writing: type, check, digit, unlock, copy, undo
- Moving: lift, drop, swipe, add
- Opening: open, expand, dialog
- Outcomes: success, failure, warning, info, accept, error, achievement
- Waiting: progress, complete, count, alarm, refresh, record, stop
- People: notify, send, receive, ring, answer, hangup, connect, disconnect

## Documentation

- [The package's guide](https://unpkg.com/${packageName}/README.md): everything the package does, in Markdown
- [${packageName} on npm](${npm}): the same guide, with the versions

## Pages

- [${site.name}](${page("/")}): hear every sound, change it, match the set to a website from its link, and check it for sounds that are too loud, too long or too alike
- [Docs](${page("/docs")}): how to install it, what plays by itself, and how to play, change and mute the sounds from code
- [Playground](${page("/playground")}): CDs, bricks, a safe and more, each with sounds of its own to change
- [Compare](${page("/compare")}): ${site.name} beside use-sound, Howler.js, react-sounds, soundcn and Cuelume, when to pick one of those, and what ${site.name} can't do
- [FAQ](${page("/faq")}): short answers on price, size, frameworks, silence, muting and privacy
- [Click sounds on React buttons](${page("/guides/react-button-click-sound")}): with an audio file, with Web Audio, or with a library
- [UI sounds in Next.js](${page("/guides/nextjs-ui-sounds")}): where they go in the App Router and the Pages Router
- [Tonette vs use-sound and Howler.js](${page("/guides/tonette-vs-use-sound-howler")}): when to use recordings, and when to use sounds made in the browser
- [Changelog](${page("/changelog")}): what's new in each version of the package

## Optional

- [Colophon](${page("/colophon")}): who made it, and the research behind the sounds
${links.map(({ label, href, about }) => `- [${label}](${href}): ${about}`).join("\n")}
`;

export function GET() {
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
