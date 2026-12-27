/** Runs Cloudflare's command line tool, cf. */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { DATABASE_ID, PREVIEW_DATABASE_ID } from "../shared/database-id.ts";

const root = path.join(import.meta.dirname, "..");
const cf = path.join(root, "node_modules/cf/bin/cf");

/** "local" is the pretend Cloudflare on your computer, "preview" is for pull requests, "remote" is the live site. */
export type Target = "local" | "preview" | "remote";

export const databaseId = (target: Target) => (target === "preview" ? PREVIEW_DATABASE_ID : DATABASE_ID);

/** Runs `cf <command>` and returns what it printed. If it fails, the error says why. */
export function runCf(command: string[], target: Target): string {
  // Without --local, cf talks to the real Cloudflare.
  const where = target === "local" ? ["--local"] : [];
  return execFileSync(process.execPath, [cf, ...command, ...where], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Runs several SQL statements as one batch: either all of them work, or none do. */
export function runSql(statements: string[], target: Target) {
  runCf(["d1", "raw", databaseId(target), `--sql=${statements.join(";\n")};`], target);
}
