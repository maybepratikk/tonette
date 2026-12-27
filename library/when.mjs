import { moments } from "./moments.mjs";
import { sounds } from "./things/sounds.mjs";

/** When each sound plays, for whoever can't hear it. */
export const when = Object.fromEntries(
  [...moments, ...sounds].map(({ id, when }) => [id, when]),
);
