/** Cuts the paper margin off a museum scan. */
import sharp from "sharp";
import type { CatalogPhoto } from "../shared/types.ts";

/** A photo without its margin: a small version to look at, and what to keep of the big one. */
export type Cut = { preview: Buffer; crop?: CatalogPhoto["crop"]; width: number; height: number };

const PAPER = 45; // how much the paper may change in color, from 0 to 255
const MAX_MARGIN = 0.15; // of the width or height, on one side
const EXTRA = 0.015; // cut a bit more, because paper and film edges are never quite straight

/**
 * Only cuts if there is an even margin on all four sides. An empty sky also has an even
 * color, but it doesn't go all the way around, and it's part of the composition.
 */
export async function cutMargin(preview: Buffer, big: { width: number; height: number }): Promise<Cut> {
  const uncut = { preview, width: big.width, height: big.height };
  const { width, height } = await sharp(preview).metadata();
  const { info } = await sharp(preview).trim({ threshold: PAPER }).toBuffer({ resolveWithObject: true });

  const left = -(info.trimOffsetLeft ?? 0);
  const top = -(info.trimOffsetTop ?? 0);
  const right = width - left - info.width;
  const bottom = height - top - info.height;
  if (Math.min(left, right, top, bottom) < 1) return uncut;
  if (Math.max(left / width, right / width, top / height, bottom / height) > MAX_MARGIN) return uncut;

  const keep = {
    left: Math.ceil(left + info.width * EXTRA),
    top: Math.ceil(top + info.height * EXTRA),
    width: Math.floor(info.width * (1 - 2 * EXTRA)),
    height: Math.floor(info.height * (1 - 2 * EXTRA)),
  };
  // The same part of the big version. Rounded down, so it never goes over the edge.
  const scale = big.width / width;
  const crop = {
    left: Math.floor(keep.left * scale),
    top: Math.floor(keep.top * scale),
    width: Math.floor(keep.width * scale),
    height: Math.floor(keep.height * scale),
  };
  return { preview: await sharp(preview).extract(keep).toBuffer(), crop, width: crop.width, height: crop.height };
}
