import type { SetId } from "./library";
import { packageName } from "../site/site";

/**
 * What puts a preset in an app. With `@latest`, or npx would take the version
 * an app already has, which can be from before there was a command.
 */
export const addCommand = (preset: SetId): string =>
  `npx ${packageName}@latest add ${preset}`;
