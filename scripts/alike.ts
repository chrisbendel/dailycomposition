/**
 * Finds photos that look like the same picture, even when one was resized,
 * recolored, mirrored or cropped. It gives a score, not a verdict: a person or
 * an agent still has to look at the pairs it finds.
 */
import sharp from "sharp";

/**
 * Measured on our first 18 photos: edited copies scored 0.93 or more, and different
 * photos at most 0.88. Heavy crops (over a third gone) and blown-out copies can score lower.
 */
export const SAME_PHOTO = 0.93;
export const LOOK_CLOSER = 0.8;

const SIZE = 32; // big enough to tell photos apart, small enough to compare thousands
const CROP_SIZES = [32, 30, 28, 26, 24, 22]; // 22 of 32: about a third of the width gone

type Pixels = Float64Array;
/** The whole photo, and the same photo shrunk to each crop size, also mirrored. */
export type Fingerprint = { whole: Pixels; small: { size: number; pixels: Pixels }[] };

export async function fingerprint(image: string | Buffer): Promise<Fingerprint> {
  const small = [];
  for (const size of CROP_SIZES) {
    small.push({ size, pixels: await toPixels(image, size, false) });
    small.push({ size, pixels: await toPixels(image, size, true) });
  }
  return { whole: small[0].pixels, small };
}

/** 1 means the same picture, around 0 means nothing in common. */
export function likeness(a: Fingerprint, b: Fingerprint): number {
  // Either one could be the cropped one.
  return Math.max(bestFit(a.whole, b.small), bestFit(b.whole, a.small));
}

/** Slides each small picture over the whole one, and returns the best match found. */
function bestFit(whole: Pixels, small: Fingerprint["small"]): number {
  let best = 0;
  for (const { size, pixels } of small) {
    for (let top = 0; top <= SIZE - size; top++) {
      for (let left = 0; left <= SIZE - size; left++) {
        best = Math.max(best, correlation(whole, pixels, size, left, top));
      }
    }
  }
  return best;
}

/** How much light and dark agree. Brightness and contrast don't matter, only the pattern. */
function correlation(whole: Pixels, small: Pixels, size: number, left: number, top: number): number {
  const count = size * size;
  let sumA = 0, sumB = 0, sumAA = 0, sumBB = 0, sumAB = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const a = whole[(top + y) * SIZE + left + x];
      const b = small[y * size + x];
      sumA += a; sumB += b; sumAA += a * a; sumBB += b * b; sumAB += a * b;
    }
  }
  const spread = Math.sqrt((sumAA - (sumA * sumA) / count) * (sumBB - (sumB * sumB) / count));
  return spread === 0 ? 0 : (sumAB - (sumA * sumB) / count) / spread;
}

async function toPixels(image: string | Buffer, size: number, mirrored: boolean): Promise<Pixels> {
  const { data, info } = await sharp(image)
    .flop(mirrored)
    .grayscale()
    .resize(size, size, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return Float64Array.from({ length: size * size }, (_, index) => data[index * info.channels]);
}
