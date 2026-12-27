import { realpathSync } from "node:fs";
import { movedTo, withoutPreset, type SaveRequest } from "@/lib/studio/saving";
import { bring } from "./add";
import type { Aliases } from "./find";
import { libraryUrl, Stop } from "./library";
import { reasonFor, save as put, type Answer } from "./save";

export { asked } from "./save";

/**
 * Saves what someone made in the panel. With a preset of the library that the
 * app doesn't have, that goes first, as the rest is about its sounds: its files
 * beside the app's own, and the line that plays them.
 */
export async function save(
  root: string,
  { preset: id, ...request }: SaveRequest,
  aliases?: Aliases,
): Promise<Answer> {
  if (!id) return put(root, request, aliases);
  let came: Awaited<ReturnType<typeof bring>>;
  try {
    came = await bring(root, id, aliases);
  } catch (error) {
    const why =
      error instanceof Stop
        ? ({ why: "away" } as const)
        : reasonFor(error, realpathSync(root));
    return { changes: false, wrote: false, marks: [], files: [], ...why };
  }
  const { preset, files } = came;
  const answer = put(
    root,
    {
      ...request,
      given: withoutPreset(request.given),
      next: movedTo(request.next, `${libraryUrl}/${id}`, preset.folder),
    },
    aliases,
  );
  return {
    ...answer,
    wrote: true,
    preset,
    files: [...new Set([...files, ...answer.files])],
  };
}
