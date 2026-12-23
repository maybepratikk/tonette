import { packageVersion } from "@/lib/site";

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
