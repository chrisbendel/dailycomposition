import { execFileSync } from "node:child_process";
import path from "node:path";
import { DATABASE_ID } from "../shared/database-id.ts";

const root = path.join(import.meta.dirname, "..");
const cf = path.join(root, "node_modules/cf/bin/cf");

/** "local" is the database on your computer, "remote" is the live one. */
export type Target = "local" | "remote";

/** Runs `cf d1 <command> <database>` and shows its output only if it fails. */
export function runD1(command: string[], options: string[], target: Target) {
  // Without --local, cf talks to the live database.
  const where = target === "local" ? ["--local"] : [];
  execFileSync(process.execPath, [cf, "d1", ...command, DATABASE_ID, ...options, ...where], {
    cwd: root,
    stdio: ["ignore", "pipe", "inherit"],
  });
}

/** Runs several SQL statements as one batch: either all of them work, or none do. */
export function runSql(statements: string[], target: Target) {
  runD1(["raw"], [`--sql=${statements.join(";\n")};`], target);
}
