/** Puts images into R2, Cloudflare's file storage. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BUCKET_NAME } from "../shared/bucket-name.ts";
import { runCf, type Target } from "./cloudflare.ts";

/** Uploads the files that aren't in the bucket yet, or that changed. Returns how many. */
export function uploadImages(files: string[], target: Target): number {
  const bucket = ["--bucket-name", BUCKET_NAME];
  const listed = JSON.parse(runCf(["r2", "objects", "list", ...bucket], target) || "[]") as { key: string; etag: string }[];
  // R2's etag is the MD5 of the file, so we can tell what's already there.
  const existing = new Map(listed.map((object) => [object.key, object.etag]));

  const toUpload = files.filter((file) => existing.get(path.basename(file)) !== md5(file));
  for (const file of toUpload) {
    runCf(["r2", "objects", "put", path.basename(file), ...bucket, "--file", file, "--content-type", "image/webp"], target);
  }
  return toUpload.length;
}

function md5(file: string): string {
  return createHash("md5").update(readFileSync(file)).digest("hex");
}
