/**
 * Applies new files from migrations/ to the database.
 *
 *   node scripts/migrate.ts --local    the database on your computer
 *   node scripts/migrate.ts --preview  the database for pull request previews
 *   node scripts/migrate.ts --remote   the live database
 */
import { databaseId, runCf, type Target } from "./cloudflare.ts";

const target = (["local", "preview", "remote"] as Target[]).find((name) => process.argv[2] === `--${name}`);
if (!target) {
  console.error("Choose --local, --preview or --remote.");
  process.exit(1);
}
runCf(["d1", "migrations", "apply", databaseId(target)], target);
console.log("The database is up to date.");
