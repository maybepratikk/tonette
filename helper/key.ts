import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { packageName } from "@/lib/site/site";

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

/**
 * What a page has to say to have anything done. Only this app's page is told,
 * so another one on the same computer can't. It stays the same for a project,
 * as Next.js starts over with its cache when a value changes.
 */
export function keyFor(root: string) {
  const installs = join(root, "node_modules");
  const folder = existsSync(installs)
    ? join(installs, ".cache", packageName)
    : join(tmpdir(), `${packageName}-${hash(root).slice(0, 16)}`);
  const file = join(folder, "key");
  try {
    mkdirSync(folder, { recursive: true });
    try {
      // Another process of the same server may have just made it.
      writeFileSync(file, randomUUID(), { flag: "wx", mode: 0o600 });
    } catch {}
    const key = readFileSync(file, "utf8");
    if (/^[\w-]{36}$/.test(key)) return key;
  } catch {}
  // It can't be kept anywhere, so it's worked out the same way each time.
  return hash(`${packageName} ${root}`);
}
