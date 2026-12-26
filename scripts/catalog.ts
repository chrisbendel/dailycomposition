/** Reads and changes the photo files: catalog/photos/*.json and their images. */
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CatalogPhoto, PhotoStatus, ReviewChange } from "../shared/types.ts";
import { findPhotoProblems } from "../shared/validate-photo.ts";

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
    renameSync(path.join(root, imagePath(old, size)), path.join(root, imagePath(photo, size)));
  }
  writeFileSync(path.join(root, "catalog/photos", `${id}.json`), formatPhoto(photo));
  return [];
}

/** Images in public/ get deployed, so only approved ones may be there. */
function imagePath(photo: { file: string; status: PhotoStatus }, size: number): string {
  const folder = photo.status === "approved" ? "public/photos" : "catalog/drafts";
  return `${folder}/${photo.file}-${size}.webp`;
}

/** Normal JSON, except that every shape in the sketch stays on one line. */
export function formatPhoto(photo: CatalogPhoto): string {
  const { base, masses, lines } = photo.sketch;
  const list = (items: unknown[]) =>
    items.length === 0 ? "[]" : `[\n${items.map((item) => `      ${JSON.stringify(item)}`).join(",\n")}\n    ]`;
  const sketch = `{\n    "base": "${base}",\n    "masses": ${list(masses)},\n    "lines": ${list(lines)}\n  }`;
  // A function as the second argument, because "$" has a special meaning in a plain replacement text.
  return `${JSON.stringify({ ...photo, sketch: "SKETCH" }, null, 2).replace('"sketch": "SKETCH"', () => `"sketch": ${sketch}`)}\n`;
}
