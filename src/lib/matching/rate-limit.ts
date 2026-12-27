// Counts in this server's own memory. A busy site runs on a few of them, so
// someone can get a little more than this, which is fine: it's there to stop
// one person or script from using this to fetch the web.

const MINUTE = 60_000;

/**
 * How many each may ask for in a minute, and everyone together, so that many
 * addresses don't get around it.
 */
function limit(each: number, all: number) {
  const seen = new Map<string, number[]>();
  const room = (key: string, most: number, now: number) => {
    const recent = (seen.get(key) ?? []).filter((at) => now - at < MINUTE);
    seen.set(key, recent);
    return recent.length < most;
  };
  /** Whether this one may go ahead. It then counts. */
  return (who: string, now = Date.now()): boolean => {
    // Nothing is kept about anyone for longer than it's needed.
    for (const [key, times] of seen)
      if (now - times.at(-1)! >= MINUTE) seen.delete(key);
    const ok = room(who, each, now) && room("", all, now);
    if (ok) for (const key of [who, ""]) seen.get(key)!.push(now);
    else if (!seen.get(who)?.length) seen.delete(who);
    return ok;
  };
}

/** Reading a site: more than anyone tries by hand. */
export const mayRead = limit(10, 120);
