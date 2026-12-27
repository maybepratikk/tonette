// Makes the downloads: `node library/pack.mjs`. There's one for every preset,
// one for the real things and one with all of it. Each has the MP3s and the
// code that plays them, so that nobody has to choose. They're made before every
// build and aren't in the repository, as they only hold what is already there.
import {
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { feels } from "./characters.mjs";
import {
  automatic,
  codeFor,
  commandFor,
  frameworks,
  licence as free,
  onlyFiles,
  rules,
} from "./guide.mjs";
import { when } from "./when.mjs";
import { zip } from "./zip.mjs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const { apps, groups, moments, sets } = read("src/lib/library/library.json");
const things = read("src/lib/library/things.json").sounds;
const code = read("src/lib/library/library-code.json");
const licence = readFileSync("LICENSE", "utf8");

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site =
  process.env.SITE_URL ??
  (host ? `https://${host}` : "https://tonette.maybepratik.com");
const from = `${site}/library`;
const root = "public/library";

const line = ({ id }) => `- \`${id}\`: ${when[id]}`;
const fenced = (text, as) => `\`\`\`${as}\n${text}\n\`\`\``;
const languages = { next: "tsx", react: "tsx", vue: "ts" };
const starts = (some) =>
  some
    .map((id) => {
      const { name, start } = frameworks[id];
      return `**In ${name}:**\n\n${fenced(start, languages[id] ?? "html")}`;
    })
    .join("\n\n");
const listed = (some) =>
  groups
    .map(({ id, name }) => ({
      name,
      own: some.filter(({ group }) => group === id),
    }))
    .filter(({ own }) => own.length)
    .map(({ name, own }) => `**${name}**\n\n${own.map(line).join("\n")}`)
    .join("\n\n");
const thingsNote =
  "They go with any preset. To have some next to a preset, copy their files to the same folder, their lines in `takes` in `tonette.js`, and their names in `tonette.d.ts`, to those of the preset. One player is enough.";

/** For people. It begins with the shortest way, which is to have it done. */
const readme = ({
  folder,
  id,
  name,
  about,
  sounds,
  isAll,
  isReal,
}) => `# ${name}

${about}

The MP3s are in ${isAll ? "each preset's `sounds`" : "`sounds`"}. If they're all you need, take them and leave the rest.

## Have your agent add it

Put this folder in your project, or give it to Claude, and say:

> Add the sounds in the ${folder} folder to my app. SKILL.md in it says how.

## Add it yourself

1. Copy ${isAll ? "`sounds` from the preset you like, in `presets`," : "`sounds`"} to where your app keeps its static files, such as \`public/sounds\`.
2. Copy \`tonette.js\` and \`tonette.d.ts\`${isAll ? " from the same preset" : ""} to your code, such as \`src/lib\`.
3. Start them, once.

${starts(["next", "react", "other"])}

${isReal ? "They play where you say so:" : "Buttons, switches, checkboxes, tabs, menus, accordions, dialogs and sliders now sound by themselves. The rest plays where you say so:"} \`data-sound="${isReal ? "light-on" : "copy"}"\` on a button gives it that sound, and \`playSound("${isReal ? "desk-bell" : "success"}")\` is for what only your code knows. \`setMuted(true)\` turns all of it off, for a switch in your settings.

## In a web app

${onlyFiles(id)}

## The sounds

They're as loud as they should be next to each other. A name with -2 or -3 is another take of the same sound, to play in turn.

${sounds}

More at ${from}. ${free} It's in LICENSE.
`;

/** For agents. Claude also takes the folder as a skill, by what's on top. */
const skill = ({
  folder,
  id,
  name,
  what,
  choose,
  names,
  sounds,
  isReal,
}) => `---
name: ${folder}
description: ${what}
---

# ${name}

${choose ?? "`sounds/` has the files, and `tonette.js` with `tonette.d.ts` plays them. No package is needed."}

${
  isReal
    ? ""
    : `## In a web app with a package.json

Run \`${commandFor(id)}\` in its folder. It fetches the same sounds, installs what plays them, starts them, and has a panel on localhost to change them with. \`--only click,success\` takes only some. It says what's left to do, and where the names go is in \`node_modules/tonette/README.md\`. Then this folder can go. The rest here is for an app without a package.json, or when the command can't reach the internet.

`
}## Add the files to an app

1. Look at what the app is made with, where it keeps static files, and which moments it has: saves, errors, copies, messages, payments.
2. Copy the sounds for those from \`sounds/\` to the static files, so that the browser finds them at \`/sounds\`. If it's another address, change \`folder\` at the top of \`tonette.js\`. All of them is fine too, as they're loaded when they're needed.
3. Copy \`tonette.js\` to the app's own code, such as \`src/lib\`, and \`tonette.d.ts\` next to it for TypeScript. Take out the names of the sounds you left out, from \`takes\` in the one and \`SoundName\` in the other. A control whose sound isn't there plays the nearest one that is, or nothing. In a page without a build step, put \`tonette.js\` in with the sounds.
4. Call \`startSounds()\` once, in the browser, as below.
5. Give buttons that do something of their own a \`data-sound\`, and call \`playSound\` where the app knows how something went.
6. Add a way to turn them off.
7. Open \`/sounds/${names.find((id) => id === "click") ?? names[0]}.mp3\` in the running app: it should play. If a sound can't be found, the console says so.
8. The folder that was downloaded can go from the project now.

${starts(Object.keys(frameworks))}

## How to use them

${rules(names)
  .map((rule) => `- ${rule}`)
  .join("\n")}
${names.includes(automatic[0]) ? `- These play by themselves: ${automatic.join(", ")}.\n` : ""}

## The sounds

${sounds}
`;

const takesOf = (sounds) =>
  Object.fromEntries(
    Object.entries(sounds).map(([id, { takes = 1 }]) => [id, takes]),
  );
const nameOf = (id, i) => `${id}${i ? `-${i + 1}` : ""}.mp3`;
const filesOf = (set, sounds) =>
  Object.entries(takesOf(sounds)).flatMap(([id, takes]) =>
    Array.from({ length: takes }, (_, i) => [
      nameOf(id, i),
      readFileSync(`${root}/${set}/${nameOf(id, i)}`),
    ]),
  );
const inside = (folder, files) =>
  files.map(([name, content]) => [`${folder}/${name}`, content]);

const real = {
  id: "things",
  name: "Real things",
  about: "Drawers, switches, paper and keys, made from recordings of them.",
  sounds: Object.fromEntries(things.map((thing) => [thing.id, thing])),
};
const momentsText = listed(moments);
const thingsText = `${things.map(line).join("\n")}\n\n${thingsNote}`;

for (const file of readdirSync(root))
  if (file.endsWith(".zip")) rmSync(`${root}/${file}`);
const save = (name, files) => writeFileSync(`${root}/${name}.zip`, zip(files));

const every = [];
for (const set of [...sets, real]) {
  const isReal = set === real;
  const folder = `tonette-${set.id}`;
  const files = filesOf(set.id, set.sounds);
  const text = {
    folder,
    // Real things go beside a preset, and any of them will do to say so.
    id: isReal ? "upright --things light-on" : set.id,
    name: isReal
      ? `${things.length} UI sounds of real things, from Tonette`
      : `${set.name}: ${moments.length} UI sounds from Tonette`,
    about: isReal
      ? `${set.about} ${thingsNote}`
      : `${set.about} For ${set.suits}.`,
    what: isReal
      ? `Adds UI sounds of real things from Tonette to a web app, such as drawers, light switches, paper and keys. Use it when someone wants sounds, sound effects or audio feedback for a control that has a counterpart in the real world.`
      : `Adds Tonette's ${set.name} UI sounds to a web app. ${set.about} Use it when someone wants sounds, sound effects or audio feedback in an interface.`,
    isReal,
    names: Object.keys(set.sounds),
    sounds: isReal ? thingsText : momentsText,
  };
  const { js, types } = codeFor(code, {
    name: set.name,
    takes: takesOf(set.sounds),
    from,
  });
  const plays = [
    ...inside("sounds", files),
    ["tonette.js", js],
    ["tonette.d.ts", types],
  ];
  save(
    folder,
    inside(folder, [
      ["README.md", readme(text)],
      ["SKILL.md", skill(text)],
      ["LICENSE", licence],
      ...plays,
    ]),
  );
  every.push(...inside(`presets/${set.id}`, plays));
}

const chosen = sets
  .map(
    ({ id, name, about, suits, feels, fits, kind }) =>
      `- \`${id}\` (${name}): ${about}${kind === "recorded" ? " Made from recordings." : ""} ${feels.join(", ")}. For ${suits}. Kinds of app: ${fits.map((app) => apps[app]).join("; ")}.`,
  )
  .join("\n");
const all = {
  folder: "tonette-all",
  id: "<preset>",
  name: `All of Tonette's UI sounds`,
  about: `${sets.length} presets with the same ${moments.length} sounds in each, and ${things.length} sounds of real things. A preset is one style, so take one for your whole app.`,
  isAll: true,
  names: moments.map(({ id }) => id),
  what: `Suggests and adds UI sounds to a web app, from ${sets.length} matching presets. Use it when someone wants sounds, sound effects or audio feedback in an interface, or wants to change how their app sounds.`,
  choose: `\`presets/\` has a folder for each preset, with its \`sounds/\` and its own \`tonette.js\` and \`tonette.d.ts\`. No package is needed. \`presets/things\` has the real things, which go with any of them.

## Choose a preset

Go by the app and by how the person says it should sound. Suggest three or four with a reason for each, one of them unlike the rest, and have them listen before anything is added, as it takes ears to choose. This page plays them side by side, with the ids of the presets and of up to five sounds that the app has: ${from}/hear?presets=bronze,pebble,upright&sounds=click,check,success

Real things are for a control that works like the thing, or for someone who asks for them. The words mean:

${Object.entries(feels)
  .map(([word, means]) => `- ${word}: ${means}`)
  .join("\n")}

${chosen}

Everything below is about the folder of the one that's chosen.`,
  sounds: `In every preset:\n\n${momentsText}\n\nReal things:\n\n${thingsText}`,
};
save(
  "tonette-all",
  inside("tonette-all", [
    ["README.md", readme(all)],
    ["SKILL.md", skill(all)],
    ["LICENSE", licence],
    ...every,
  ]),
);

const zips = readdirSync(root).filter((file) => file.endsWith(".zip"));
const size = (file) => statSync(`${root}/${file}`).size;
/** What each weighs, as the page says it before anyone downloads one. */
writeFileSync(
  "src/lib/library/library-packs.json",
  `${JSON.stringify(Object.fromEntries(zips.map((file) => [file.slice(8, -4), Math.round(size(file) / 1e5) / 10])))}\n`,
);
console.log(
  `${zips.length} downloads, ${Math.round(zips.reduce((sum, file) => sum + size(file), 0) / 1e6)} MB`,
);
