import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { packageName } from "@/lib/site/site";

/** Every folder from this one up. */
function* above(folder: string) {
  for (let at = folder; ; at = dirname(at)) {
    yield at;
    if (at === dirname(at)) return;
  }
}

const read = (file: string) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {}
};

/** The version the app has now. */
export function installed(root: string): string | undefined {
  for (const folder of above(root)) {
    const file = join(folder, "node_modules", packageName, "package.json");
    const found = read(file)?.version;
    if (found) return found;
  }
}

/** Yarn can keep what it installs in its own files, where nobody else looks. */
const isZipped = (root: string) =>
  [...above(root)].some((folder) => existsSync(join(folder, ".pnp.cjs")));

const LOCKS = {
  "pnpm-lock.yaml": "pnpm",
  "bun.lock": "bun",
  "bun.lockb": "bun",
  "yarn.lock": "yarn",
  "package-lock.json": "npm",
} as const;

/** What the project is installed with, from the nearest lockfile. */
function manager(root: string) {
  for (const folder of above(root))
    for (const [lock, name] of Object.entries(LOCKS))
      if (existsSync(join(folder, lock))) return name;
  return "npm";
}

/** The command someone would type, for one version of this package only. */
export function commandFor(root: string, version: string) {
  const name = manager(root);
  const args = [
    name === "npm" ? "install" : "add",
    `${packageName}@${version}`,
  ];
  // It stays where the project has it.
  if (read(join(root, "package.json"))?.devDependencies?.[packageName])
    args.push(name === "bun" ? "--dev" : "-D");
  // pnpm asks whether you're sure at the top of a workspace.
  if (name === "pnpm" && existsSync(join(root, "pnpm-workspace.yaml")))
    args.push("--workspace-root");
  return [name, ...args];
}

const LONGEST = 3 * 60 * 1000;

/**
 * pnpm says that it failed when it left out a package's build script, once all
 * is installed.
 */
const LEFT_OUT = "ERR_PNPM_IGNORED_BUILDS";

/** Installs that version, and gives what went wrong, if anything. */
export function install(root: string, version: string) {
  const [name, ...args] = commandFor(root, version);
  // What the dev server was started with isn't about this.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !["NODE_ENV", "NODE_OPTIONS"].includes(name),
    ),
  ) as NodeJS.ProcessEnv;
  return new Promise<string | undefined>((resolve) => {
    let said = "";
    const run = spawn(name, args, {
      cwd: root,
      env,
      // Windows only finds these through its shell. All that's put in the line
      // is a checked version number.
      shell: process.platform === "win32",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: LONGEST,
    });
    const hear = (part: Buffer) => (said = `${said}${part}`.slice(-4000));
    run.stdout.on("data", hear);
    run.stderr.on("data", hear);
    run.on("error", (error) => resolve(error.message));
    run.on("close", (code) => {
      const isIn = installed(root) === version || (!code && isZipped(root));
      if (code === 0 && isIn) return resolve(undefined);
      const why = said.trim() || `${name} stopped without saying why.`;
      if (!isIn || !why.includes(LEFT_OUT)) return resolve(why);
      console.log(why);
      resolve(undefined);
    });
  });
}
