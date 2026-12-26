import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import type { CatalogPhoto, ReviewChange } from "../shared/types.ts";
import { findRepeatedSources, formatPhoto, readCatalog, reviewPhoto } from "./catalog.ts";

// Works on throwaway files, never on the real catalog.
let root = "";
const has = (file: string) => existsSync(path.join(root, file));
const load = () => readCatalog(root)[0];

const photo: CatalogPhoto = {
  id: "photo-001",
  file: "photo-001",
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
  for (const folder of ["catalog/photos", "catalog/drafts", "public/photos"]) mkdirSync(path.join(root, folder), { recursive: true });
  writeFileSync(path.join(root, "catalog/photos/photo-001.json"), formatPhoto(photo));
  for (const size of [800, 1600]) writeFileSync(path.join(root, `catalog/drafts/photo-001-${size}.webp`), "image");
});
afterEach(() => rmSync(root, { recursive: true }));

test("approving saves the edits and moves the images, and can be undone", () => {
  assert.deepEqual(reviewPhoto(root, "photo-001", change), []);
  assert.deepEqual(load(), { ...photo, ...change });
  assert.ok(has("public/photos/photo-001-800.webp") && has("public/photos/photo-001-1600.webp"));
  assert.ok(!has("catalog/drafts/photo-001-800.webp"));

  assert.deepEqual(reviewPhoto(root, "photo-001", { ...change, status: "draft" }), []);
  assert.ok(has("catalog/drafts/photo-001-800.webp") && !has("public/photos/photo-001-800.webp"));
});

test("rejecting never puts images in the public folder", () => {
  assert.deepEqual(reviewPhoto(root, "photo-001", { ...change, status: "rejected" }), []);
  assert.equal(load().status, "rejected");
  assert.ok(has("catalog/drafts/photo-001-800.webp") && !has("public/photos/photo-001-800.webp"));
});

test("a mistake or a missing image changes nothing", () => {
  assert.equal(reviewPhoto(root, "photo-001", { ...change, explanation: " " }).length, 1);
  rmSync(path.join(root, "catalog/drafts/photo-001-1600.webp"));
  assert.equal(reviewPhoto(root, "photo-001", change).length, 1);
  assert.equal(reviewPhoto(root, "nope", change).length, 1);
  assert.deepEqual(load(), photo);
  assert.ok(has("catalog/drafts/photo-001-800.webp"));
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
