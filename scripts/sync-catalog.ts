/**
 * Loads catalog/photos/*.json into D1.
 *
 *   node scripts/sync-catalog.ts --check                   only look for mistakes
 *   node scripts/sync-catalog.ts --local                   approved photos -> local database
 *   node scripts/sync-catalog.ts --local --preview-drafts  drafts too, so you can try them locally
 *   node scripts/sync-catalog.ts --remote                  approved photos -> live database
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { CatalogPhoto } from "../shared/types.ts";
import { findPhotoProblems } from "../shared/validate-photo.ts";
import { runSql, type Target } from "./database.ts";

const root = path.join(import.meta.dirname, "..");
const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const remote = args.includes("--remote");
const previewDrafts = args.includes("--preview-drafts");

if ([checkOnly, remote, args.includes("--local")].filter(Boolean).length !== 1) {
  fail(["Choose exactly one of --check, --local or --remote."]);
}
if (previewDrafts && remote) fail(["Drafts can never go to the live database."]);

const photos = readCatalog();
fail(findProblems(photos));

const approved = photos.filter((photo) => photo.status === "approved");
console.log(`Catalog is fine: ${approved.length} approved, ${photos.length - approved.length} draft.`);

if (!checkOnly) {
  const toLoad = previewDrafts ? photos : approved;
  const target: Target = remote ? "remote" : "local";
  // Hide everything first, then switch on what's in the list. Rows are never
  // deleted, because people's saved answers point to them.
  runSql(["UPDATE photos SET status = 'draft'", ...toLoad.map(buildInsert), ...(previewDrafts ? buildSamplePastDays(toLoad) : [])], target);
  console.log(`Loaded ${toLoad.length} photos${previewDrafts ? ", drafts included (local preview)" : ""}.`);
}

function readCatalog(): CatalogPhoto[] {
  const folder = path.join(root, "catalog/photos");
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => {
      const photo = JSON.parse(readFileSync(path.join(folder, name), "utf8")) as CatalogPhoto;
      if (`${photo.id}.json` !== name) fail([`${name}: the id inside must match the file name`]);
      return photo;
    });
}

function findProblems(all: CatalogPhoto[]): string[] {
  return all.flatMap((photo) => {
    const problems = findPhotoProblems(photo);
    // Approved images must be in public/ (deployed); drafts must not be.
    const folder = photo.status === "approved" ? "public/photos" : "catalog/drafts";
    for (const size of [800, 1600]) {
      const image = `${folder}/${photo.file}-${size}.webp`;
      if (!existsSync(path.join(root, image))) problems.push(`missing image ${image}`);
    }
    return problems.map((problem) => `${photo.id}: ${problem}`);
  });
}

function buildInsert(photo: CatalogPhoto): string {
  const row: Record<string, string | number> = {
    id: photo.id,
    file: photo.file,
    width: photo.width,
    height: photo.height,
    title: photo.title,
    creator: photo.creator,
    source_url: photo.sourceUrl,
    license: photo.license,
    license_url: photo.licenseUrl,
    alt_text: photo.altText,
    primary_element: photo.primaryElement,
    other_elements: JSON.stringify(photo.otherElements),
    explanation: photo.explanation,
    field_cue: photo.fieldCue,
    sketch: JSON.stringify(photo.sketch),
    status: "approved", // in a local preview, drafts are treated as approved
  };
  const columns = Object.keys(row);
  const updates = columns.filter((column) => column !== "id").map((column) => `${column} = excluded.${column}`);
  return (
    `INSERT INTO photos (${columns.join(", ")}) VALUES (${Object.values(row).map(sqlValue).join(", ")}) ` +
    `ON CONFLICT (id) DO UPDATE SET ${updates.join(", ")}`
  );
}

/** Local preview only: pretends each photo but the last already had its day, so "Past days" isn't empty. */
function buildSamplePastDays(all: CatalogPhoto[]): string[] {
  const dayMs = 24 * 60 * 60 * 1000;
  return all.slice(0, -1).map((photo, index) => {
    const date = new Date(Date.now() - (index + 1) * dayMs).toISOString().slice(0, 10);
    return `INSERT OR IGNORE INTO daily_photos (date, photo_id) VALUES ('${date}', '${photo.id}')`;
  });
}

function sqlValue(value: string | number): string {
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

function fail(problems: string[]): void {
  if (problems.length === 0) return;
  console.error(problems.map((problem) => `✗ ${problem}`).join("\n"));
  process.exit(1);
}
