/** Reads and changes the photo files: catalog/photos/*.json and their images. */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CatalogPhoto, PhotoStatus, ReviewChange } from "../shared/types.ts";
import { findPhotoProblems } from "../shared/validate-photo.ts";
import { fingerprint, likeness, LOOK_CLOSER, SAME_PHOTO } from "./alike.ts";

const SIZES = [800, 1600];

export function readCatalog(root: string): CatalogPhoto[] {
  return readdirSync(path.join(root, "catalog/photos"))
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => {
      const photo = JSON.parse(readFileSync(path.join(root, "catalog/photos", name), "utf8")) as CatalogPhoto;
      if (`${photo.id}.json` !== name) throw new Error(`${name}: the id inside must match the file name`);
      return photo;
    });
}

/** Everything wrong with a photo, including missing images. */
export function findAllProblems(root: string, photo: CatalogPhoto): string[] {
  const missing = SIZES.map((size) => imagePath(photo, size)).filter((image) => !existsSync(path.join(root, image)));
  return [...findPhotoProblems(photo), ...missing.map((image) => `missing image ${image}`)];
}

/** Photos that link to the same source page. Rejected ones count too, so they don't come back. */
export function findRepeatedSources(photos: CatalogPhoto[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  for (const photo of photos) {
    const source = decodeURIComponent(photo.sourceUrl).toLowerCase().replace(/\/$/, "");
    const first = seen.get(source);
    if (first) problems.push(`${photo.id}: has the same source page as ${first}`);
    else seen.set(source, photo.id);
  }
  return problems;
}

/**
 * Compares every draft with every other photo by its pixels. Only drafts, because
 * the others were compared when they were drafts themselves.
 */
export async function findLookalikes(root: string, photos: CatalogPhoto[]) {
  const prints = await Promise.all(photos.map((photo) => fingerprint(path.join(root, imagePath(photo, 800)))));
  const same: string[] = [];
  const lookCloser: string[] = [];
  photos.forEach((photo, index) => {
    if (photo.status !== "draft") return;
    photos.forEach((other, otherIndex) => {
      // Two drafts would otherwise be compared twice.
      if (index === otherIndex || (other.status === "draft" && otherIndex > index)) return;
      const score = likeness(prints[index], prints[otherIndex]);
      if (score >= SAME_PHOTO) same.push(`${photo.id}: looks like the same photo as ${other.id} (${score.toFixed(2)})`);
      else if (score >= LOOK_CLOSER) lookCloser.push(`${photo.id} and ${other.id} (${score.toFixed(2)})`);
    });
  });
  return { same, lookCloser };
}

/**
 * Saves what was changed on the review page. Returns a list of problems, and
 * changes nothing at all if there are any.
 */
export function reviewPhoto(root: string, id: string, change: ReviewChange): string[] {
  const old = readCatalog(root).find((photo) => photo.id === id);
  if (!old) return ["there is no photo with this id"];

  // Named one by one, so the page can't change anything else, like the license.
  const photo: CatalogPhoto = {
    ...old,
    altText: change.altText,
    primaryElement: change.primaryElement,
    otherElements: change.otherElements,
    explanation: change.explanation,
    fieldCue: change.fieldCue,
    status: change.status,
  };
  const problems = [...findPhotoProblems(photo), ...findAllProblems(root, old).filter((problem) => problem.startsWith("missing"))];
  if (problems.length > 0) return problems;

  for (const size of SIZES) {
    const target = path.join(root, imagePath(photo, size));
    mkdirSync(path.dirname(target), { recursive: true }); // git doesn't keep empty folders
    renameSync(path.join(root, imagePath(old, size)), target);
  }
  writeFileSync(path.join(root, "catalog/photos", `${id}.json`), formatPhoto(photo));
  return [];
}

/** Images in public/ get deployed, so only approved ones may be there. */
export function imagePath(photo: { file: string; status: PhotoStatus }, size: number): string {
  const folder = photo.status === "approved" ? "public/photos" : "catalog/drafts";
  return `${folder}/${photo.file}-${size}.webp`;
}

export function formatPhoto(photo: CatalogPhoto): string {
  return `${JSON.stringify(photo, null, 2)}\n`;
}
