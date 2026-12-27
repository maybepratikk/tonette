import {
  automatic,
  frameworks,
  licence,
  onlyFiles,
  packageRules,
  rules,
} from "../../../library/guide.mjs";
import { when } from "../../../library/when.mjs";
import { addCommand } from "./add-command";
import {
  byKind,
  feels,
  apps,
  fileOf,
  groups,
  moments,
  packOf,
  sets,
  soundCount,
  things,
  THINGS,
  thingSounds,
  type LibrarySet,
  type Named,
} from "./library";
import { suggestFor, understand } from "./library-search";
import { VIEW_URI } from "./library-view";
import { appIds, feelIds, ideas, type Wish } from "./library-suggest";

// What an agent can ask the library, at /mcp. It only reads, the same for
// everyone, so it needs no account, remembers nothing and has no limits. How it
// goes is: options, someone listens and picks one, and one call has everything
// to put it in their project.

/** Someone's agent asked for something that isn't there. It can try again. */
export class NotThere extends Error {}

export interface Answer {
  /** For the agent. */
  text: string;
  /** For the view in the chat, where there is one. The agent doesn't see it. */
  view?: Record<string, unknown>;
}

const setIds = sets.map(({ id }) => id);
const momentIds = moments.map(({ id }) => id);
const thingIds = things.map(({ id }) => id);
const frameworkIds = Object.keys(frameworks);
type Framework = keyof typeof frameworks;

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const count = soundCount.toLocaleString("en");

// The first 500 characters have to say it all, as some apps cut the rest.
export const instructions = `UI sound effects for websites and apps: ${count} free sounds for clicks, switches, toasts, alerts, payments, chat, AI and more, with no key and no limits. For anyone who wants sound, sound effects or audio feedback in an interface.

1. suggest_presets, with the app and how it should sound: it answers with a few presets that fit, a page to hear them side by side, and ideas for what to give a sound.
2. The person listens and picks one.
3. add_sounds, with that preset and the moments their app has: it answers with one command that puts them in the app, and how to use them there.

A preset is one style with the same ${moments.length} sounds in it, so a whole app takes one preset. There are ${sets.length}. Real things, such as a drawer or a light switch, go with any of them. find_sounds looks for one sound by what happens. In a web app, a panel comes along on localhost, where the person can change any of them by ear, and save that in the code.`;

const someOf = (ids: string[], description: string) => ({
  type: "array",
  items: { type: "string", enum: ids },
  uniqueItems: true,
  description,
});
const meant = (words: Record<string, string>) =>
  Object.entries(words)
    .map(([word, what]) => `${word} (${what})`)
    .join(", ");

export const tools = [
  {
    name: "suggest_presets",
    title: "Suggest presets",
    description:
      "Presets of UI sounds that suit an app, from a description in anyone's words: what each is like and why it fits, a link to hear them side by side, the sounds this kind of app has a use for, and ideas. The place to start when someone wants sounds in their app or website.",
    inputSchema: {
      type: "object",
      properties: {
        app: {
          type: "string",
          minLength: 2,
          maxLength: 1000,
          description:
            "What the app is and how it should sound, as the person said it.",
        },
        feels: someOf(
          feelIds,
          `How it should sound, the most important first: ${meant(feels)}.`,
        ),
        avoid: someOf(feelIds, "How it shouldn't sound."),
        kind: {
          type: "string",
          enum: appIds,
          description: `The kind of app: ${meant(apps)}.`,
        },
        not: someOf(setIds, "Presets they've turned down, to get others."),
      },
      required: ["app"],
      additionalProperties: false,
    },
    annotations: readOnly,
    _meta: { ui: { resourceUri: VIEW_URI }, "ui/resourceUri": VIEW_URI },
  },
  {
    name: "add_sounds",
    title: "Add sounds",
    description:
      "Everything to put a preset in a project: one command that installs what plays it, saves the sounds and starts them, and what to do for the sounds only the code knows about. For a page or an app without npm, the files and how to play them.",
    inputSchema: {
      type: "object",
      properties: {
        preset: { type: "string", enum: setIds },
        moments: someOf(
          momentIds,
          "The moments the app has, such as click, toggle-on and success. Leave it out for all of them: they're small, and only load when they're played.",
        ),
        things: someOf(
          thingIds,
          "Sounds of real things to have as well, such as drawer-open or light-on.",
        ),
        framework: {
          type: "string",
          enum: frameworkIds,
          description:
            "What the app is made with. Use other for a page or an app without a package.json, to get only the files.",
        },
      },
      required: ["preset"],
      additionalProperties: false,
    },
    annotations: readOnly,
  },
  {
    name: "find_sounds",
    title: "Find sounds",
    description:
      "Finds sounds by what happens in the interface, such as “save worked”, “add to cart” or “drawer slides open”. It gives their names, for add_sounds, and their addresses.",
    inputSchema: {
      type: "object",
      properties: {
        words: {
          type: "string",
          minLength: 1,
          maxLength: 200,
          description: "What happens, in a few words.",
        },
        preset: {
          type: "string",
          enum: setIds,
          description: "The preset the app uses, for the addresses.",
        },
      },
      required: ["words"],
      additionalProperties: false,
    },
    annotations: readOnly,
  },
  {
    name: "list_presets",
    title: "List the presets",
    description: `All ${sets.length} presets with what each is like and suits, the ${moments.length} moments that each has a sound for, and the ${things.length} real things.`,
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: readOnly,
  },
];

export const prompts = [
  {
    name: "add-sounds",
    title: "Add sounds to my app",
    description: "Finds sounds that suit your app, and puts them in.",
    arguments: [
      {
        name: "feel",
        description: "How it should sound, such as calm, or like a typewriter",
        required: false,
      },
    ],
  },
];

export const promptText = (feel?: string) =>
  `Add UI sounds to this app with Tonette.${feel ? ` It should sound like this: ${feel}.` : ""} First look at what the app is and which moments it has: buttons, switches, dialogs, saves, errors and so on. Then suggest a few presets that suit it, with the link to hear them, and let me pick one before you add it.`;

const plain: Record<string, string> = when;
const line = ({ id }: Named) => `- ${id}: ${plain[id]}`;
const named = ({ id, name }: LibrarySet) =>
  name.toLowerCase() === id ? name : `${name} (${id})`;
const and = (words: string[]) =>
  words.length > 1
    ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`
    : words.join("");

/** What every preset is judged by, before what this app has of its own. */
const HEARD = ["click", "success", "error"];
/** As many as fit side by side on a phone. */
const MOST = 5;

function suggestPresets(origin: string, wish: Wish): Answer {
  const { options, wanted, avoid, kind } = suggestFor(wish);
  const { moments: uses, things: real, ideas: more } = ideas(kind);
  const heard = [
    ...HEARD,
    ...uses.filter((id) => !HEARD.includes(id) && !automatic.includes(id)),
    "notify",
  ].slice(0, MOST);
  const hear = `${origin}/library/hear?presets=${options.map(({ set }) => set.id).join(",")}&sounds=${heard.join(",")}`;
  const why = ({ has, fits, isOther, set }: (typeof options)[number]) => {
    const reasons = [
      has.length && `${and(has)}, as asked`,
      fits.length > 0 &&
        `made with ${fits.map((one) => apps[one]).join(", and ")} in mind`,
    ].filter(Boolean);
    return `${isOther ? "Something else, to compare with" : "Fits"}: ${reasons.join("; ") || and(set.feels.slice(0, 3))}.`;
  };
  const text = [
    `Presets for “${wish.app.trim()}”${wanted.length || avoid.length ? `, taken as ${[and(wanted), avoid.length && `not ${and(avoid)}`].filter(Boolean).join(", ")}` : ""}:`,
    options
      .map((option, i) => {
        const { set } = option;
        return `${i + 1}. **${named(set)}**. ${set.about} For ${set.suits}. ${why(option)}`;
      })
      .join("\n"),
    `Hear them side by side: ${hear}\nIt takes ears to choose, so this is for the person to open and pick from. If they'd rather you did, take the first, which has the most of what they said. For other options, ask again with these in \`not\`.`,
    `## What this app could give a sound\n${[
      `Such an app often has these moments. Take the ones it really has: ${uses.join(", ")}.`,
      real.length &&
        `Real things that suit it: ${real.map((id) => `${id} (${plain[id]})`).join("; ")}. They play by name like the others, in place of one of them.`,
      ...more,
    ]
      .filter(Boolean)
      .map((one) => `- ${one}`)
      .join("\n")}`,
    "Once one is chosen, add_sounds has everything to put it in the project.",
  ].join("\n\n");
  return {
    text,
    view: {
      origin,
      hear,
      sounds: heard.map((id) => ({
        id,
        name: moments.find((moment) => moment.id === id)!.name,
      })),
      options: options.map((option) => ({
        id: option.set.id,
        name: option.set.name,
        about: option.set.about,
        suits: option.set.suits,
        takes: heard.map((id) => option.set.sounds[id].takes ?? 1),
      })),
    },
  };
}

function listPresets() {
  return [
    ...byKind.map(
      ({ name, sets }) =>
        `## ${name}\n${sets
          .map(
            (set) =>
              `- ${named(set)}: ${set.about} ${set.feels.join(", ")}. For ${set.suits}.`,
          )
          .join("\n")}`,
    ),
    `Every preset has these ${moments.length} sounds:`,
    ...groups.map(
      ({ id, name }) =>
        `## ${name}\n${moments
          .filter(({ group }) => group === id)
          .map(line)
          .join("\n")}`,
    ),
    `## Real things, which go with any preset\n${things.map(line).join("\n")}`,
  ].join("\n\n");
}

function findSounds(origin: string, words: string, only?: string) {
  const best = <T extends Named>(some: T[], many: number) =>
    understand(words)
      .sounds.flatMap(({ id }) => some.find((sound) => sound.id === id) ?? [])
      .slice(0, many);
  // A real thing by that name doesn't keep back what every app has for it.
  const found = best(moments, 5);
  const real = best(things, 4);
  if (!found.length && !real.length)
    return `Nothing matches “${words}”. These are all of them:\n\n${[...moments, ...things].map(line).join("\n")}`;
  return [
    found.length &&
      `In every preset${only ? "" : ", with a preset's name in place of {preset}"}:\n${found
        .map(
          (sound) =>
            `${line(sound)}. ${origin}${fileOf(only ?? "{preset}", sound.id)}`,
        )
        .join("\n")}`,
    real.length &&
      `Real things, which go with any preset:\n${real
        .map((sound) => `${line(sound)}. ${origin}${fileOf(THINGS, sound.id)}`)
        .join("\n")}`,
    "add_sounds puts them in the project, by these names.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Every file of some sounds, as curl takes a list. */
const filesOf = (names: string[], takes: (name: string) => number) => {
  const all = names.flatMap((name) =>
    Array.from({ length: takes(name) }, (_, i) =>
      i ? `${name}-${i + 1}` : name,
    ),
  );
  return `{${all.join(",")}}`;
};

/** What sounds by itself, and what each of the others is for. */
const namesFor = (names: string[], real: string[], how: string) => {
  const byItself = names.filter((id) => automatic.includes(id));
  const byCode = [
    ...moments.filter(
      ({ id }) => names.includes(id) && !automatic.includes(id),
    ),
    ...things.filter(({ id }) => real.includes(id)),
  ];
  return [
    byItself.length && `These play by themselves: ${byItself.join(", ")}.`,
    byCode.length &&
      `These play where you say so, with \`data-sound\` on what's pressed or \`${how}\` in the code:\n${byCode.map(line).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
};
const listOf = (rules: unknown[]) =>
  rules.map((rule) => `- ${rule}`).join("\n");

/** Where the command stops, as it hasn't been tried there. */
const BY_HAND = ["svelte"];

/** For an app with npm: the package plays them, and its panel comes along. */
function addPreset(
  origin: string,
  set: LibrarySet,
  names: string[],
  real: string[],
  framework: Framework | undefined,
) {
  const command = [
    addCommand(set.id),
    names.length < momentIds.length && `--only ${names.join(",")}`,
    real.length && `--things ${real.join(",")}`,
  ]
    .filter(Boolean)
    .join(" ");
  const react = framework !== "vue" && framework !== "svelte";
  return `# ${set.name}
${set.about}

## 1. Put it in the app
Run this in the app's folder, the one with its package.json:

\`\`\`sh
${command}
\`\`\`

It installs the \`tonette\` package, saves the sounds where the app keeps static files, starts them once for the whole app, and says which files it changed.${framework && BY_HAND.includes(framework) ? " In SvelteKit it leaves the last lines to you, and says what they are." : " Where it can't be sure, it leaves that file alone and says which lines to add."} Run it again with other sounds after \`--only\` to have those as well, or with another preset's name to have that in place of this one.

If it can't run or can't reach the internet, ask for this again with \`framework\` as \`other\`, for the files alone.

## 2. Give the rest a sound
${listOf(packageRules([...names, ...real], { react }))}

${namesFor(names, real, "play")}

## 3. Say what they can do now
Tell the person that on localhost there's a button at the bottom right of their app. It opens a panel to change how any of it sounds, and to save that in their code${react ? "" : ", or for a single element, to copy it as a prompt"}. It isn't in the app they publish. Hear every preset: ${origin}/library

${licence}`;
}

/** For everything else: only the files, and a small player for pages. */
function addFiles(
  origin: string,
  set: LibrarySet,
  names: string[],
  real: string[],
) {
  const { files, code, start } = frameworks.other;
  const get = (from: string, some: string, end: string, to: string) =>
    `"${origin}/library/${from}/${some}${end}" -o "${to}"`;
  const save = (from: string, some: string) =>
    get(from, some, ".mp3", `${files}/#1.mp3`);
  const query = [
    names.length < momentIds.length && `only=${names.join(",")}`,
    real.length && `things=${real.join(",")}`,
  ].filter(Boolean);
  const command = [
    "curl -fsSLZ --create-dirs",
    save(
      set.id,
      filesOf(names, (id) => set.sounds[id].takes ?? 1),
    ),
    real.length &&
      save(
        THINGS,
        filesOf(real, (id) => thingSounds[id].takes ?? 1),
      ),
    get(
      set.id,
      "tonette.{js,d.ts}",
      query.length ? `?${query.join("&")}` : "",
      `${code}.#1`,
    ),
  ]
    .filter(Boolean)
    .join(" \\\n  ");
  return `# ${set.name}
${set.about}

## 1. Save the files
Run this in the project's folder. It saves the sounds, and a player for web pages with its types:

\`\`\`sh
${command}
\`\`\`

A page finds the sounds at /sounds. If they end up at another address, change \`folder\` at the top of the player. An app that isn't on the web needs only the MP3s. Without a terminal, the same is in ${origin}${packOf(set.id)}.

## 2. Start them, once

\`\`\`
${start}
\`\`\`

## 3. Give the rest a sound
${listOf(rules([...names, ...real]))}

${namesFor(names, real, "playSound")}

${licence} ${onlyFiles(set.id)}`;
}

function addSounds(
  origin: string,
  set: LibrarySet,
  ids: string[] = momentIds,
  real: string[] = [],
  framework?: Framework,
) {
  const names = momentIds.filter((id) => ids.includes(id));
  return framework === "other"
    ? addFiles(origin, set, names, real)
    : addPreset(origin, set, names, real, framework);
}

function setNamed(id: unknown) {
  const set = sets.find((set) => set.id === id);
  if (!set)
    throw new NotThere(
      `There's no preset called ${JSON.stringify(id) ?? "nothing"}. There are: ${setIds.join(", ")}.`,
    );
  return set;
}

/** A list of names from what was asked, or an answer that says what there is. */
function some(asked: unknown, name: string, all: string[]) {
  if (asked === undefined) return undefined;
  if (!Array.isArray(asked))
    throw new NotThere(`\`${name}\` is a list, such as ["${all[0]}"].`);
  const unknown = asked.filter((one) => !all.includes(one));
  if (unknown.length)
    throw new NotThere(
      `Not in \`${name}\`: ${unknown
        .slice(0, 5)
        .map((one) => JSON.stringify(one))
        .join(", ")}. There are: ${all.join(", ")}.`,
    );
  return asked.length ? (asked as string[]) : undefined;
}

const wordsOf = (value: unknown, name: string, most: number) => {
  if (typeof value !== "string" || !value.trim())
    throw new NotThere(`Say it in \`${name}\`, in a few words.`);
  return value.slice(0, most);
};

/** Answers one of the tools, or undefined when there's no such tool. */
export function callTool(
  origin: string,
  name: unknown,
  args: Record<string, unknown>,
): Answer | undefined {
  switch (name) {
    case "suggest_presets": {
      const [kind] = some(args.kind && [args.kind], "kind", appIds) ?? [];
      return suggestPresets(origin, {
        app: wordsOf(args.app, "app", 1000),
        feels: some(args.feels, "feels", feelIds),
        avoid: some(args.avoid, "avoid", feelIds),
        not: some(args.not, "not", setIds),
        kind,
      });
    }
    case "add_sounds": {
      const [framework] =
        some(args.framework && [args.framework], "framework", frameworkIds) ??
        [];
      return {
        text: addSounds(
          origin,
          setNamed(args.preset),
          some(args.moments, "moments", momentIds),
          some(args.things, "things", thingIds),
          framework as Framework | undefined,
        ),
      };
    }
    case "find_sounds": {
      const words = wordsOf(args.words, "words", 200);
      const only =
        args.preset === undefined ? undefined : setNamed(args.preset);
      return { text: findSounds(origin, words, only?.id) };
    }
    case "list_presets":
      return { text: listPresets() };
  }
}
