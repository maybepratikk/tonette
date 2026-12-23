import { useEffect, useState } from "react";
import { packageName, packageVersion } from "@/lib/site";
import { after } from "@/lib/version";

const KEPT = "tonette-update";
const DAY = 24 * 60 * 60 * 1000;

interface Kept {
  /** When npm was last asked. */
  at: number;
  /** The newest version then. */
  version?: string;
  /** The one someone has seen the notice of. */
  seen?: string;
}

function kept(): Kept {
  try {
    const { at, version, seen } = JSON.parse(localStorage.getItem(KEPT)!);
    return { at: Number(at) || 0, version, seen };
  } catch {
    return { at: 0 };
  }
}

function keep(what: Kept) {
  try {
    localStorage.setItem(KEPT, JSON.stringify(what));
  } catch {}
}

/**
 * The newest version, from npm. It's asked once a day at most, also when it
 * didn't answer, and it's told nothing about the app.
 */
async function newest() {
  const last = kept();
  const since = Date.now() - last.at;
  if (since >= 0 && since < DAY) return last;
  const now: Kept = { ...last, at: Date.now() };
  // Before it answers, so that a page that reloads a lot doesn't ask again.
  keep(now);
  const answer = await fetch(
    `https://registry.npmjs.org/${packageName}/latest`,
    {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(8000),
    },
  );
  now.version = (await answer.json()).version;
  keep(now);
  return now;
}

/**
 * The version that's out after this one, if any, and whether it's news: until
 * someone has had the panel open with it.
 */
export function useNewest(open: boolean) {
  const [version, setVersion] = useState<string>();
  const [seen, setSeen] = useState<string>();
  useEffect(() => {
    let gone = false;
    // The app goes first.
    const soon = setTimeout(async () => {
      try {
        const { version, seen } = await newest();
        if (gone || !after(version, packageVersion)) return;
        setVersion(version);
        setSeen(seen);
      } catch {
        // Offline, or not allowed. It's only a notice.
      }
    }, 2000);
    return () => {
      gone = true;
      clearTimeout(soon);
    };
  }, []);
  if (open && version !== seen) setSeen(version);
  useEffect(() => {
    if (open && version) keep({ ...kept(), seen: version });
  }, [open, version]);
  return { version, isNews: version !== seen };
}
