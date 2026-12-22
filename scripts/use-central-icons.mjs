// The second half of `pnpm icons:install`: once the package is in, points the
// site's icons at it and removes the placeholders.
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const file = "src/components/icons.ts";
const source = readFileSync(file, "utf8");
writeFileSync(file, source.replace("./placeholder-icons", "central-icons"));
rmSync("src/components/placeholder-icons.tsx", { force: true });
