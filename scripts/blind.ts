/**
 * Prepares a blind test: the photos as visitors see them and their 4 choices, but
 * no labels, titles or text. Reviewers get only this folder.
 *
 *   npm run catalog:blind                every draft
 *   npm run catalog:blind -- photo-006   only these
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { pickChoices } from "../shared/choices.ts";
import { ELEMENT_LABELS } from "../shared/elements.ts";
import { imagePath, readCatalog } from "./catalog.ts";

const root = path.join(import.meta.dirname, "..");
const folder = path.join(root, "catalog/cache/blind");
const ids = process.argv.slice(2);
const photos = readCatalog(root).filter((photo) => (ids.length > 0 ? ids.includes(photo.id) : photo.status === "draft"));

rmSync(folder, { recursive: true, force: true }); // so nothing from an earlier test is left
mkdirSync(folder, { recursive: true });

const lines = [];
for (const photo of photos) {
  await sharp(path.join(root, imagePath(photo, 1600)))
    .grayscale()
    .resize(1000, 1000, { fit: "inside" })
    .jpeg()
    .toFile(path.join(folder, `${photo.id}.jpg`));
  const choices = pickChoices(photo.id, photo.primaryElement, photo.otherElements);
  lines.push(`${photo.id}: ${choices.map((choice) => ELEMENT_LABELS[choice]).join(" / ")}`);
}
writeFileSync(path.join(folder, "questions.txt"), `${lines.join("\n")}\n`);
console.log(`${photos.length} photos are ready in catalog/cache/blind/.`);
