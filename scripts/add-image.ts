/**
 * Makes the two sizes of a photo that the site uses, and prints the size for its JSON file.
 *
 *   npm run catalog:add -- catalog/originals/some-photo.jpg photo-006
 */
import path from "node:path";
import sharp from "sharp";

const [original, id] = process.argv.slice(2);
if (!original || !/^photo-\d{3,}$/.test(id ?? "")) {
  console.error("Usage: npm run catalog:add -- <original image> photo-<number>");
  process.exit(1);
}

const folder = path.join(import.meta.dirname, "../catalog/drafts");
for (const size of [800, 1600]) {
  const { width, height } = await sharp(original)
    .rotate() // follows the camera's "this side up" note, which WebP files here don't keep
    .resize(size, size, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(folder, `${id}-${size}.webp`));
  console.log(`${id}-${size}.webp: "width": ${width}, "height": ${height}`);
  if (Math.max(width, height) < size) console.log(`  Too small: the longest side should be ${size}.`);
}
