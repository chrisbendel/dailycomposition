/**
 * Loads the photos into Cloudflare: catalog/photos/*.json into the database (D1), and
 * their images into the file storage (R2). Photos in lessons (catalog/lesson-photos/) only
 * need their images there: the lesson itself has the rest.
 *
 *   node scripts/sync-catalog.ts --check                   only look for mistakes
 *   node scripts/sync-catalog.ts --local                   approved photos -> the pretend Cloudflare on your computer
 *   node scripts/sync-catalog.ts --local --preview-drafts  drafts too, so you can try them locally
 *   node scripts/sync-catalog.ts --preview                 approved photos -> pull request previews
 *   node scripts/sync-catalog.ts --remote                  approved photos -> the live site
 */
import { existsSync } from "node:fs";
import path from "node:path";
import type { CatalogPhoto, LessonPhoto } from "../shared/types.ts";
import { findLessonPhotoProblems, findPhotoProblems } from "../shared/validate-photo.ts";
import { listImages, uploadImages } from "./bucket.ts";
import {
  findAllProblems,
  findLookalikes,
  findMissingImages,
  findRepeatedSources,
  imagePath,
  readCatalog,
  readLessonPhotos,
  SIZES,
} from "./catalog.ts";
import { runSql, type Target } from "./cloudflare.ts";

const root = path.join(import.meta.dirname, "..");
const args = process.argv.slice(2);
const target = (["local", "preview", "remote"] as Target[]).find((name) => args.includes(`--${name}`));
const online = target === "preview" || target === "remote";
const previewDrafts = args.includes("--preview-drafts");

if (["--check", "--local", "--preview", "--remote"].filter((name) => args.includes(name)).length !== 1) {
  fail(["Choose exactly one of --check, --local, --preview or --remote."]);
}
if (previewDrafts && online) fail(["Drafts only go to your own computer."]);

const photos = readCatalog(root);
const lessonPhotos = readLessonPhotos(root);
// Online, most images are already there, so a deploy only needs the new ones on this computer.
const findProblems = (photo: CatalogPhoto) => (online ? findPhotoProblems(photo) : findAllProblems(root, photo));
fail(photos.flatMap((photo) => findProblems(photo).map((problem) => `${photo.id}: ${problem}`)));
const findLessonProblems = (photo: LessonPhoto) => [
  ...findLessonPhotoProblems(photo),
  ...(online ? [] : findMissingImages(root, photo)),
];
fail(lessonPhotos.flatMap((photo) => findLessonProblems(photo).map((problem) => `${photo.id}: ${problem}`)));
fail(findRepeatedSources([...photos, ...lessonPhotos]));

const approved = photos.filter((photo) => photo.status === "approved");
const drafts = photos.filter((photo) => photo.status === "draft");
const rejected = photos.length - approved.length - drafts.length;
console.log(`Catalog is fine: ${approved.length} approved, ${drafts.length} draft, ${rejected} rejected, ${lessonPhotos.length} in lessons.`);

if (!target) {
  const { same, lookCloser } = await findLookalikes(root, photos, lessonPhotos);
  if (lookCloser.length > 0) console.log(`Look a bit alike, so compare them by eye:\n${lookCloser.map((pair) => `  ${pair}`).join("\n")}`);
  fail(same);
} else {
  const toLoad = previewDrafts ? [...approved, ...drafts] : approved;
  // Images first, so no photo is ever listed without its image. The review page shows
  // rejected photos too, so locally every image goes in.
  const withImages = [...(previewDrafts ? photos : approved), ...lessonPhotos];
  const images = withImages.flatMap((photo) => SIZES.map((size) => path.join(root, imagePath(photo, size))));
  const uploaded = uploadImages(images.filter((image) => existsSync(image)), target);
  console.log(`Uploaded ${uploaded} new images.`);

  const inBucket = listImages(target);
  fail(images.map((image) => path.basename(image)).filter((name) => !inBucket.has(name)).map((name) => `${name} is not in the bucket`));

  // A few at a time, because one command can only be so long.
  for (let start = 0; start < toLoad.length; start += 25) {
    runSql(toLoad.slice(start, start + 25).map(buildInsert), target);
  }
  // Then hide what's no longer in the list. Rows are never deleted, because people's
  // saved answers point to them.
  runSql([`UPDATE photos SET status = 'draft' WHERE id NOT IN (${toLoad.map((photo) => sqlValue(photo.id)).join(", ")})`], target);
  if (target !== "remote") runSql(buildSamplePastDays(toLoad), target);
  console.log(`Loaded ${toLoad.length} photos${previewDrafts ? ", drafts included (local preview)" : ""}.`);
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
    status: "approved", // in a local preview, drafts are treated as approved
  };
  const columns = Object.keys(row);
  const updates = columns.filter((column) => column !== "id").map((column) => `${column} = excluded.${column}`);
  return (
    `INSERT INTO photos (${columns.join(", ")}) VALUES (${Object.values(row).map(sqlValue).join(", ")}) ` +
    `ON CONFLICT (id) DO UPDATE SET ${updates.join(", ")}`
  );
}

/** Never on the live site: pretends a few photos already had their day, so "Past days" isn't empty. */
function buildSamplePastDays(all: CatalogPhoto[]): string[] {
  const dayMs = 24 * 60 * 60 * 1000;
  return all.slice(0, Math.min(4, all.length - 1)).map((photo, index) => {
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
