import { describe, expect, it } from "vitest";
import type { CatalogPhoto } from "../shared/types.ts";
import { findPhotoProblems } from "../shared/validate-photo.ts";

const good: CatalogPhoto = {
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
  sketch: { base: "light", masses: [{ tone: "dark", points: [[0, 0], [50, 0], [50, 50]] }], lines: [[[0, 0], [100, 100]]] },
  status: "draft",
};

describe("checking a photo file", () => {
  it("accepts a good one", () => {
    expect(findPhotoProblems(good)).toEqual([]);
  });

  it.each([
    "https://creativecommons.org/publicdomain/mark/1.0/",
    "https://guides.loc.gov/p-and-p-rights-and-restrictions/rights",
    "https://rightsstatements.org/page/NKC/1.0/",
  ])("accepts the license %s", (licenseUrl) => {
    expect(findPhotoProblems({ ...good, licenseUrl })).toEqual([]);
  });

  it.each<[string, object]>([
    ["a license that isn't free to use", { licenseUrl: "https://creativecommons.org/licenses/by/4.0/" }],
    ["the answer listed as an other element", { otherElements: ["framing"] }],
    ["too few elements left for distractors", { otherElements: ["light", "pattern", "symmetry", "diagonals", "layering", "leading-lines", "fill-the-frame"] }],
    ["an empty sketch", { sketch: { base: "light", masses: [], lines: [] } }],
    ["a sketch point outside the photo", { sketch: { base: "light", masses: [], lines: [[[0, 0], [101, 5]]] } }],
    ["an unknown tone", { sketch: { ...good.sketch, base: "pink" } }],
    ["a missing sketch", { sketch: undefined }],
  ])("rejects %s", (_name, change) => {
    expect(findPhotoProblems({ ...good, ...change } as CatalogPhoto)).toHaveLength(1);
  });
});
