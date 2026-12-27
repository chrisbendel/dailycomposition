/**
 * Gets the images that aren't on this computer yet. They aren't in Git: each photo
 * file says where its image comes from (`imageUrl`), so this can always make them again.
 *
 *   npm run catalog:images                 every photo, for working on your computer
 *   node scripts/get-images.ts --live      only photos the live site needs and has no images of yet
 *   node scripts/get-images.ts --preview   the same, for pull request previews
 *
 * For every missing one it downloads the original once, cuts off the paper margin of
 * a scan if there is a `crop`, and makes the two sizes the site uses.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import sharp from "sharp";
import type { LessonPhoto } from "../shared/types.ts";
import { listImages } from "./bucket.ts";
import type { Target } from "./cloudflare.ts";
import { formatPhoto, imagePath, readCatalog, readLessonPhotos, SIZES } from "./catalog.ts";

const root = path.join(import.meta.dirname, "..");
const originals = path.join(root, "catalog/originals");
const PAUSE_MS = 3000; // sources ask for slow downloads

mkdirSync(originals, { recursive: true });
mkdirSync(path.join(root, "catalog/images"), { recursive: true });

const photos = readCatalog(root);
const lessonPhotos = readLessonPhotos(root);
const missing = process.argv.includes("--live")
  ? findMissingOnline("remote")
  : process.argv.includes("--preview")
    ? findMissingOnline("preview")
    : [...photos, ...lessonPhotos].filter((photo) => !hasImages(photo));

for (const photo of missing) {
  const original = path.join(originals, photo.id);
  if (!existsSync(original)) {
    await download(photo.imageUrl, original);
    await wait(PAUSE_MS);
  }

  // Read first, so sharp never has the file open while something else changes it.
  let image = sharp(readFileSync(original)).rotate(); // turns it the way the camera was held
  if (photo.crop) image = image.extract(photo.crop);

  for (const size of SIZES) {
    const { width, height } = await image
      .clone()
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(root, imagePath(photo, size)));
    if (Math.max(width, height) < size) throw new Error(`${photo.id}: the image is too small, its longest side should be ${size}`);
    if (size === 1600 && (width !== photo.width || height !== photo.height)) {
      const folder = lessonPhotos.includes(photo) ? "catalog/lesson-photos" : "catalog/photos";
      writeFileSync(path.join(root, folder, `${photo.id}.json`), formatPhoto({ ...photo, width, height }));
      console.log(`${photo.id}: saved its size, ${width} x ${height}`);
    }
  }
  console.log(`${photo.id}: ready`);
}
console.log(missing.length === 0 ? "All images are here." : `Got ${missing.length} images.`);

function hasImages(photo: LessonPhoto): boolean {
  return SIZES.every((size) => existsSync(path.join(root, imagePath(photo, size))));
}

function findMissingOnline(target: Target): LessonPhoto[] {
  const online = listImages(target);
  const isOnline = (photo: LessonPhoto) => SIZES.every((size) => online.has(path.basename(imagePath(photo, size))));
  const needed = [...photos.filter((photo) => photo.status === "approved"), ...lessonPhotos];
  return needed.filter((photo) => !isOnline(photo) && !hasImages(photo));
}

async function download(url: string, target: string) {
  const response = await fetch(url, { headers: { "User-Agent": "photo-import/1.0" } });
  if (!response.ok) {
    const retry = response.headers.get("Retry-After");
    throw new Error(`${url} answered ${response.status}${retry ? `, try again after ${retry} seconds` : ""}`);
  }
  writeFileSync(target, Buffer.from(await response.arrayBuffer()));
}
