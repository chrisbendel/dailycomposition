/** Puts images into R2, Cloudflare's file storage. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BUCKET_NAME, PREVIEW_BUCKET_NAME } from "../shared/bucket-name.ts";
import { runCf, type Target } from "./cloudflare.ts";

const bucket = (target: Target) => ["--bucket-name", target === "preview" ? PREVIEW_BUCKET_NAME : BUCKET_NAME];
const PER_PAGE = 1000; // the most R2 gives at once

/** Every image in the bucket: its name, and its etag, which is the MD5 of the file. */
export function listImages(target: Target): Map<string, string> {
  const images = new Map<string, string>();
  let page: { key: string; etag: string }[];
  do {
    const last = [...images.keys()].at(-1);
    const startAfter = last ? ["--start-after", last] : [];
    page = JSON.parse(runCf(["r2", "objects", "list", ...bucket(target), "--per-page", String(PER_PAGE), ...startAfter], target) || "[]");
    for (const image of page) images.set(image.key, image.etag);
  } while (page.length === PER_PAGE);
  return images;
}

/** Uploads the files that aren't in the bucket yet, or that changed. Returns how many. */
export function uploadImages(files: string[], target: Target): number {
  const existing = listImages(target);
  const toUpload = files.filter((file) => existing.get(path.basename(file)) !== md5(file));
  for (const file of toUpload) {
    runCf(["r2", "objects", "put", path.basename(file), ...bucket(target), "--file", file, "--content-type", "image/webp"], target);
  }
  return toUpload.length;
}

function md5(file: string): string {
  return createHash("md5").update(readFileSync(file)).digest("hex");
}
