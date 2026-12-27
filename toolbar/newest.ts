import { useCallback, useEffect, useState } from "react";
import { packageName, packageVersion } from "@/lib/site/site";
import { after } from "@/lib/version";

const KEPT = "tonette-update";
const MINUTE = 60 * 1000;

interface Kept {
  /** When npm was last asked. */
  at: number;
  /** The newest version then. */
  version?: string;
  /** The one someone has seen the notice of. */
  seen?: string;
}

// For a browser that keeps nothing.
let memory: Kept = { at: 0 };

function kept(): Kept {
  try {
    const { at, version, seen } = JSON.parse(localStorage.getItem(KEPT)!);
    return { at: Number(at) || 0, version, seen };
  } catch {
    return memory;
  }
}

function keep(what: Kept) {
  memory = what;
  try {
    localStorage.setItem(KEPT, JSON.stringify(what));
  } catch {}
}

/**
 * The newest version, from npm. It's asked once a minute at most, also when it
 * didn't answer, and it's told nothing about the app.
 */
async function newest() {
  const last = kept();
  const since = Date.now() - last.at;
  if (since >= 0 && since < MINUTE) return last;
  // Before it answers, so that a page that reloads a lot doesn't ask again.
  keep({ ...last, at: Date.now() });
  const answer = await fetch(
    `https://registry.npmjs.org/${packageName}/latest`,
    {
      // Not what the browser kept from before a release.
      cache: "no-cache",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(8000),
    },
  );
  const { version } = await answer.json();
  // The panel may have been opened in the meantime.
  const now = { ...kept(), version };
  keep(now);
  return now;
}

/**
 * The version that's out after this one, if any, and whether it's news: until
 * someone has had the panel open with it. It looks whenever someone comes to
 * the page or opens the panel, so that they hear about a release at once.
 */
export function useNewest(open: boolean) {
  const [version, setVersion] = useState<string>();
  const [seen, setSeen] = useState<string>();
  const look = useCallback(async () => {
    if (document.hidden) return;
    try {
      const { version, seen } = await newest();
      if (!after(version, packageVersion)) return;
      setVersion(version);
      setSeen(seen);
    } catch {
      // Offline, or not allowed. It's only a notice.
    }
  }, []);
  useEffect(() => {
    // The app goes first.
    const soon = setTimeout(look, 2000);
    // For a page that's never left.
    const later = setInterval(look, 10 * MINUTE);
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    return () => {
      clearTimeout(soon);
      clearInterval(later);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("focus", look);
    };
  }, [look]);
  useEffect(() => {
    if (!open) return;
    // Once it has opened.
    const soon = setTimeout(look, 300);
    return () => clearTimeout(soon);
  }, [open, look]);
  if (open && version !== seen) setSeen(version);
  useEffect(() => {
    if (open && version) keep({ ...kept(), seen: version });
  }, [open, version]);
  return { version, isNews: version !== seen };
}
