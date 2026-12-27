import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import type { CatalogPhoto, ReviewChange } from "../shared/types.ts";
import { findLessonPhotoProblems, findPhotoProblems } from "../shared/validate-photo.ts";
import { findRepeatedSources, formatPhoto, readCatalog, readLessonPhotos, reviewPhoto } from "./catalog.ts";

// Works on throwaway files. Only the last test reads the real catalog.
let root = "";
const load = () => readCatalog(root)[0];

const photo: CatalogPhoto = {
  id: "photo-001",
  file: "photo-001",
  imageUrl: "https://example.com/photo.jpg",
  width: 1600,
  height: 1067,
  title: "Title",
  creator: "Someone",
  sourceUrl: "https://example.com/photo",
  license: "CC0 1.0",
  licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  altText: "A photo",
  primaryElement: "framing",
  otherElements: ["light"],
  explanation: "Why it works.",
  fieldCue: "try this.",
  status: "draft",
};
const change: ReviewChange = {
  altText: "A photo",
  primaryElement: "framing",
  otherElements: [],
  explanation: "It costs $& and \"quotes\".",
  fieldCue: "try this.",
  status: "approved",
};

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "catalog-"));
  for (const folder of ["catalog/photos", "catalog/images"]) mkdirSync(path.join(root, folder), { recursive: true });
  writeFileSync(path.join(root, "catalog/photos/photo-001.json"), formatPhoto(photo));
  for (const size of [800, 1600]) writeFileSync(path.join(root, `catalog/images/photo-001-${size}.webp`), "image");
});
afterEach(() => rmSync(root, { recursive: true }));

test("approving saves the edits, and can be undone", () => {
  assert.deepEqual(reviewPhoto(root, "photo-001", change), []);
  assert.deepEqual(load(), { ...photo, ...change });

  assert.deepEqual(reviewPhoto(root, "photo-001", { ...change, status: "draft" }), []);
  assert.equal(load().status, "draft");
});

test("rejecting keeps the file, so the photo is not suggested again", () => {
  assert.deepEqual(reviewPhoto(root, "photo-001", { ...change, status: "rejected" }), []);
  assert.equal(load().status, "rejected");
});

test("a mistake or a missing image changes nothing", () => {
  assert.equal(reviewPhoto(root, "photo-001", { ...change, explanation: " " }).length, 1);
  rmSync(path.join(root, "catalog/images/photo-001-1600.webp"));
  assert.equal(reviewPhoto(root, "photo-001", change).length, 1);
  assert.equal(reviewPhoto(root, "nope", change).length, 1);
  assert.deepEqual(load(), photo);
});

test("only the listed fields can be changed", () => {
  reviewPhoto(root, "photo-001", { ...change, creator: "Me", id: "other" } as ReviewChange);
  assert.equal(load().creator, "Someone");
});

test("saving keeps the real photo files looking the same", () => {
  const real = path.join(import.meta.dirname, "..");
  for (const entry of readCatalog(real)) {
    const text = readFileSync(path.join(real, `catalog/photos/${entry.id}.json`), "utf8");
    assert.deepEqual(JSON.parse(formatPhoto(entry)), JSON.parse(text));
    assert.equal(formatPhoto(entry), text);
  }
});

test("the same source page can't be used twice, however it's written", () => {
  const again = { ...photo, id: "photo-002", sourceUrl: "https://EXAMPLE.com/photo/" };
  assert.deepEqual(findRepeatedSources([photo, { ...again, sourceUrl: "https://example.com/other" }]), []);
  assert.equal(findRepeatedSources([photo, again]).length, 1);
});

test("every photo in the real catalog is allowed and complete", () => {
  const real = path.join(import.meta.dirname, "..");
  const photos = readCatalog(real);
  const lessonPhotos = readLessonPhotos(real);
  assert.deepEqual(photos.flatMap((photo) => findPhotoProblems(photo).map((problem) => `${photo.id}: ${problem}`)), []);
  assert.deepEqual(lessonPhotos.flatMap((photo) => findLessonPhotoProblems(photo).map((problem) => `${photo.id}: ${problem}`)), []);
  // Together, so a lesson can't show a coming photo of the day.
  assert.deepEqual(findRepeatedSources([...photos, ...lessonPhotos]), []);
});
