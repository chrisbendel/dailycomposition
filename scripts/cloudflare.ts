/** Runs Cloudflare's command line tool, cf. */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { DATABASE_ID } from "../shared/database-id.ts";

const root = path.join(import.meta.dirname, "..");
const cf = path.join(root, "node_modules/cf/bin/cf");

/** "local" is the pretend Cloudflare on your computer, "remote" is the live one. */
export type Target = "local" | "remote";

/** Runs `cf <command>` and returns what it printed. If it fails, the error says why. */
export function runCf(command: string[], target: Target): string {
  // Without --local, cf talks to the live one.
  const where = target === "local" ? ["--local"] : [];
  return execFileSync(process.execPath, [cf, ...command, ...where], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Runs several SQL statements as one batch: either all of them work, or none do. */
export function runSql(statements: string[], target: Target) {
  runCf(["d1", "raw", DATABASE_ID, `--sql=${statements.join(";\n")};`], target);
}
