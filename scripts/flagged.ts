/**
 * Lists the photos that need another look: people flagged them, or most people pick another
 * answer. It only reads, and changes nothing. It never prints an answer.
 *
 *   npm run catalog:flagged              the live site
 *   npm run catalog:flagged -- --local   the database on your computer
 *
 * After looking, either reject the photo, or keep it and set `checkedOn` in its file to today.
 * Then only newer flags and answers count.
 */
import path from "node:path";
import { DATABASE_ID } from "../shared/database-id.ts";
import { readCatalog } from "./catalog.ts";
import { runCf } from "./cloudflare.ts";
import { needsLook, type Row } from "./needs-look.ts";

const root = path.join(import.meta.dirname, "..");
const target = process.argv.includes("--local") ? "local" : "remote";

const flags = read("SELECT photo_id, created_at FROM flags");
const answers = read("SELECT photo_id, choice, created_at FROM responses WHERE is_first = 1");

const lines = readCatalog(root)
  .filter((photo) => photo.status === "approved")
  .flatMap((photo) => needsLook(photo, flags, answers) ?? []);
console.log(lines.length > 0 ? `Need another look:\n${lines.join("\n")}` : "No photo needs another look.");

function read(sql: string): Row[] {
  // cf gives the column names once, and then every row as a plain list of values.
  const [{ results }] = JSON.parse(runCf(["d1", "raw", DATABASE_ID, `--sql=${sql}`], target));
  const { columns, rows } = results as { columns: string[]; rows: string[][] };
  return rows.map((row) => Object.fromEntries(row.map((value, index) => [columns[index], value])) as Row);
}
