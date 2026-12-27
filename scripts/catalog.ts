/** Reads and changes the photo files: catalog/photos/*.json, catalog/lesson-photos/*.json and their images. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CatalogPhoto, LessonPhoto, PhotoStatus, ReviewChange } from "../shared/types.ts";
import { findPhotoProblems } from "../shared/validate-photo.ts";
import { fingerprint, likeness, LOOK_CLOSER, SAME_PHOTO } from "./alike.ts";

/** The longest side of the two versions we make of every image, in pixels. */
export const SIZES = [800, 1600];

/** The photos of the day. */
export function readCatalog(root: string): CatalogPhoto[] {
  return readPhotos<CatalogPhoto>(path.join(root, "catalog/photos"));
}

/** The photos in lessons. Kept apart, so a lesson never shows a coming photo of the day. */
export function readLessonPhotos(root: string): LessonPhoto[] {
  return readPhotos<LessonPhoto>(path.join(root, "catalog/lesson-photos"));
}

function readPhotos<Photo extends LessonPhoto>(folder: string): Photo[] {
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => {
      const photo = JSON.parse(readFileSync(path.join(folder, name), "utf8")) as Photo;
      if (`${photo.id}.json` !== name) throw new Error(`${name}: the id inside must match the file name`);
      return photo;
    });
}

/** Everything wrong with a photo, including missing images. */
export function findAllProblems(root: string, photo: CatalogPhoto): string[] {
  return [...findPhotoProblems(photo), ...findMissingImages(root, photo)];
}

export function findMissingImages(root: string, photo: { file: string }): string[] {
  return SIZES.map((size) => imagePath(photo, size))
    .filter((image) => !existsSync(path.join(root, image)))
    .map((image) => `missing image ${image}, run "npm run catalog:images"`);
}

/** Photos that link to the same source page. Rejected ones count too, so they don't come back. */
export function findRepeatedSources(photos: LessonPhoto[]): string[] {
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
export async function findLookalikes(root: string, catalog: CatalogPhoto[], lessonPhotos: LessonPhoto[]) {
  const photos: (LessonPhoto & { status?: PhotoStatus })[] = [...catalog, ...lessonPhotos];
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

  writeFileSync(path.join(root, "catalog/photos", `${id}.json`), formatPhoto(photo));
  return [];
}

/** Where an image is on your computer. This folder isn't in Git: the site gets its images from R2. */
export function imagePath(photo: { file: string }, size: number): string {
  return `catalog/images/${photo.file}-${size}.webp`;
}

export function formatPhoto(photo: LessonPhoto): string {
  return `${JSON.stringify(photo, null, 2)}\n`;
}
