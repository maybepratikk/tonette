import { soundIds } from "../sound/sounds";

// What the site says about the sounds, counted from them. It's for what's put
// together on the server, as it brings all of the sounds along.

/** How many sounds the package comes with. */
export const soundTotal = soundIds.length;

/**
 * The home page's description, for search results and shared links. Under 160
 * characters, or search results cut it off.
 */
export const description = `${soundTotal} UI sound effects for buttons, switches, alerts and typing. Hear them here, install them in your React app and tune them there. No audio files needed.`;
