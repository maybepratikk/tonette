import type { SaveAnswer, SaveRequest } from "@/lib/studio/saving";
import { packageVersion } from "@/lib/site/site";

// The other side of it is in `helper/`, in the app's dev server.

declare const __TONETTE_HELPER__: string | undefined;

/** Where the helper answers, if the app has it. */
function address() {
  if (typeof __TONETTE_HELPER__ === "string") return __TONETTE_HELPER__;
  try {
    // Next.js fills it in. Without that there's often no `process` at all.
    return process.env.TONETTE_HELPER;
  } catch {}
}

export const hasHelper = () => !!address();

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const UPDATING = "tonette-updating";

/** The version this page was just updated to, if it was. Said once. */
export function justUpdated() {
  try {
    const version = sessionStorage.getItem(UPDATING);
    if (version !== packageVersion) return false;
    sessionStorage.removeItem(UPDATING);
    return true;
  } catch {
    return false;
  }
}

function remember(version: string | null) {
  try {
    if (version) sessionStorage.setItem(UPDATING, version);
    else sessionStorage.removeItem(UPDATING);
  } catch {}
}

const SAVED = "tonette-saved";
const SOON = 8000;

/** Whether the page is only here again because of what was just saved. */
export function justSaved() {
  try {
    const at = Number(sessionStorage.getItem(SAVED));
    sessionStorage.removeItem(SAVED);
    return Date.now() - at < SOON;
  } catch {
    return false;
  }
}

/** Has the panel open again if the page loads again because of a save. */
export function savingNow(now: boolean) {
  try {
    if (now) sessionStorage.setItem(SAVED, String(Date.now()));
    else sessionStorage.removeItem(SAVED);
  } catch {}
}

export interface Can {
  saves: boolean;
  /** Where it gets the library's presets from, if it can put one in the app. */
  library?: string;
}

/**
 * What it can do. One from before that keeps running until the dev server is
 * started again, even when the panel is a newer one by now.
 */
export async function whatItCan(): Promise<Can> {
  if (hasHelper())
    try {
      const { saves, library } = await (await fetch(address()!)).json();
      return { saves: !!saves, library };
    } catch {}
  return { saves: false };
}

export async function saveWith(save: SaveRequest): Promise<SaveAnswer> {
  const answer = await fetch(address()!, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ save }),
  });
  if (!answer.ok) throw new Error();
  return answer.json();
}

/** Once the server has started again, or after a while either way. */
async function started(old: string) {
  const until = Date.now() + 30_000;
  while (Date.now() < until) {
    await wait(400);
    try {
      const { id } = await (await fetch(address()!)).json();
      if (id !== old) return;
    } catch {
      // Not yet.
    }
  }
}

/**
 * Has the helper install a version, then loads the page again with it. Gives
 * whether that worked, so it only comes back when it didn't.
 */
export async function update(version: string) {
  // Kept first: the server may load the page again before this does.
  remember(version);
  try {
    const answer = await fetch(address()!, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ version }),
    });
    const { done, id } = await answer.json();
    if (!done) throw new Error();
    await started(id);
    location.reload();
    return true;
  } catch {
    remember(null);
    return false;
  }
}
