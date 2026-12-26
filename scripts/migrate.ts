/**
 * Applies new files from migrations/ to the database.
 *
 *   node scripts/migrate.ts --local    the database on your computer
 *   node scripts/migrate.ts --remote   the live database
 */
import { DATABASE_ID } from "../shared/database-id.ts";
import { runCf } from "./cloudflare.ts";

const target = process.argv[2];
if (target !== "--local" && target !== "--remote") {
  console.error("Choose --local or --remote.");
  process.exit(1);
}
runCf(["d1", "migrations", "apply", DATABASE_ID], target === "--local" ? "local" : "remote");
console.log("The database is up to date.");
