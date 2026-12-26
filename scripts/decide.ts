/**
 * Approves or rejects photos, exactly like the buttons on the /review page.
 *
 *   npm run catalog:decide -- approved photo-006 photo-007
 */
import path from "node:path";
import type { PhotoStatus } from "../shared/types.ts";
import { readCatalog, reviewPhoto } from "./catalog.ts";

const root = path.join(import.meta.dirname, "..");
const [status, ...ids] = process.argv.slice(2);
if (!["approved", "rejected", "draft"].includes(status) || ids.length === 0) {
  console.error("Usage: npm run catalog:decide -- <approved|rejected|draft> photo-<number> ...");
  process.exit(1);
}

for (const id of ids) {
  const photo = readCatalog(root).find((candidate) => candidate.id === id);
  const problems = photo ? reviewPhoto(root, id, { ...photo, status: status as PhotoStatus }) : ["there is no photo with this id"];
  console.log(problems.length === 0 ? `${id}: ${status}` : `${id}: not changed, ${problems.join("; ")}`);
  if (problems.length > 0) process.exitCode = 1;
}
