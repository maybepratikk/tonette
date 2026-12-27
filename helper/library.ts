import type { FilePreset } from "@/lib/studio/changes";
import { homeUrl } from "@/lib/site/site";

// Fetches a preset from the library on the website: which sounds it has, and
// their files. Nothing else is asked for, and nothing is told about the app.

/** Another address is for trying a library that isn't on the website yet. */
export const HOME = (process.env.TONETTE_LIBRARY ?? homeUrl).replace(
  /\/+$/,
  "",
);
export const libraryUrl = `${HOME}/library`;

/** Said when it can't go on, in words for whoever typed the command. */
export class Stop extends Error {}

/** The names of real things are here, which go with any preset. */
export const THINGS = "things";

export interface Listed {
  id: string;
  name: string;
  about: string;
  /** What it's made of, which it's listed under. */
  kind: string;
}
export type Found = Pick<FilePreset, "name" | "takes"> & {
  id: string;
  /** What each is for, which is written behind it. */
  uses: Record<string, string>;
};

const TRIES = 3;
const LONGEST = 30_000;

async function get(path: string) {
  const address = `${libraryUrl}/${path}`;
  let why = "";
  for (let i = 0; i < TRIES; i++) {
    if (i) await new Promise((done) => setTimeout(done, 400 * i));
    try {
      const answer = await fetch(address, {
        signal: AbortSignal.timeout(LONGEST),
      });
      if (answer.status === 404) return undefined;
      if (answer.ok) return Buffer.from(await answer.arrayBuffer());
      why = `it answered ${answer.status}`;
    } catch (error) {
      const { cause, message } = error as Error & {
        cause?: Error & { code?: string };
      };
      why = cause?.code ?? cause?.message ?? message;
    }
  }
  throw new Stop(
    `Couldn't get ${address}: ${why}. Nothing in your app has changed.`,
  );
}

async function read(path: string): Promise<unknown> {
  const answer = await get(path);
  if (!answer) return undefined;
  try {
    return JSON.parse(answer.toString("utf8"));
  } catch {
    throw new Stop(`${libraryUrl}/${path} isn't what it should be.`);
  }
}

/** Names become files here, so they can't be anything else. */
export const isName = (name: unknown): name is string =>
  typeof name === "string" && /^[a-z][a-z0-9-]{0,40}$/.test(name);
const isTakes = (value: unknown): value is Found["takes"] =>
  !!value &&
  typeof value === "object" &&
  Object.entries(value).every(
    ([name, many]) =>
      isName(name) && Number.isInteger(many) && many >= 1 && many <= 9,
  );

/** It's written in a comment, so it can't have anything that ends one. */
const isUse = (value: unknown): value is string =>
  typeof value === "string" && /^[^\p{C}\p{Zl}\p{Zp}]{1,160}$/u.test(value);

/** All the presets, to choose from. */
export async function listed() {
  const all = await read("presets.json");
  if (!Array.isArray(all))
    throw new Stop(`${libraryUrl} has no presets right now.`);
  return all as Listed[];
}

/** One of them, or nothing if there's none by that name. */
export async function presetOf(asked: string): Promise<Found | undefined> {
  const id = asked.toLowerCase();
  if (!isName(id)) return undefined;
  const found = (await read(`${id}/preset.json`)) as Found | undefined;
  if (!found) return undefined;
  if (
    found.id !== id ||
    !isTakes(found.takes) ||
    typeof found.name !== "string"
  )
    throw new Stop(`${libraryUrl}/${id} isn't what it should be.`);
  const uses = Object.entries(found.uses ?? {}).filter(([, use]) => isUse(use));
  return { ...found, uses: Object.fromEntries(uses) };
}

/** How many are fetched at once. */
const TOGETHER = 12;
const LARGEST = 3_000_000;

/** An MP3 starts with its title, or with a frame of sound. */
const isSound = (file: Buffer) =>
  file.length > 100 &&
  file.length < LARGEST &&
  (file.toString("latin1", 0, 3) === "ID3" ||
    (file[0] === 0xff && (file[1] & 0xe0) === 0xe0));

/** All takes of these sounds, by the name of the file. */
export async function filesOf(from: { id: string; takes: Found["takes"] }[]) {
  const wanted = from.flatMap(({ id, takes }) =>
    Object.entries(takes).flatMap(([name, many]) =>
      Array.from({ length: many }, (_, i) => ({
        id,
        file: `${name}${i ? `-${i + 1}` : ""}.mp3`,
      })),
    ),
  );
  const files = new Map<string, Buffer>();
  const left = wanted.values();
  await Promise.all(
    Array.from({ length: TOGETHER }, async () => {
      for (const { id, file } of left) {
        const sound = await get(`${id}/${file}`);
        if (!sound || !isSound(sound))
          throw new Stop(
            `${libraryUrl}/${id}/${file} isn't a sound. Nothing in your app has changed.`,
          );
        files.set(file, sound);
      }
    }),
  );
  return files;
}
