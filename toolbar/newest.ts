import { useEffect, useState } from "react";
import { packageName, packageVersion } from "@/lib/site";

const KEPT = "tonette-update";
const DAY = 24 * 60 * 60 * 1000;

interface Kept {
  /** When npm was last asked. */
  at: number;
  /** The newest version then. */
  version?: string;
  /** The one someone would rather not hear about. */
  skipped?: string;
}

function kept(): Kept {
  try {
    const { at, version, skipped } = JSON.parse(localStorage.getItem(KEPT)!);
    return { at: Number(at) || 0, version, skipped };
  } catch {
    return { at: 0 };
  }
}

function keep(what: Kept) {
  try {
    localStorage.setItem(KEPT, JSON.stringify(what));
  } catch {}
}

/** Whether a version comes after another. One that's still a trial doesn't. */
export function after(version: unknown, than: string) {
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version))
    return false;
  const other = than.split(".").map(Number);
  const by = version.split(".").map((part, i) => Number(part) - other[i]);
  return (by.find((part) => part !== 0) ?? 0) > 0;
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

/** The version that's out after this one, if any, and a way to skip it. */
export function useNewest() {
  const [version, setVersion] = useState<string>();
  useEffect(() => {
    let gone = false;
    // The app goes first.
    const soon = setTimeout(async () => {
      try {
        const { version, skipped } = await newest();
        if (!gone && version !== skipped && after(version, packageVersion))
          setVersion(version);
      } catch {
        // Offline, or not allowed. It's only a notice.
      }
    }, 2000);
    return () => {
      gone = true;
      clearTimeout(soon);
    };
  }, []);
  const skip = () => {
    keep({ ...kept(), skipped: version });
    setVersion(undefined);
  };
  return { version, skip };
}
