/**
 * Applies new files from migrations/ to the database.
 *
 *   node scripts/migrate.ts --local    the database on your computer
 *   node scripts/migrate.ts --remote   the live database
 */
import { runD1 } from "./database.ts";

const target = process.argv[2];
if (target !== "--local" && target !== "--remote") {
  console.error("Choose --local or --remote.");
  process.exit(1);
}
runD1(["migrations", "apply"], [], target === "--local" ? "local" : "remote");
console.log("The database is up to date.");
