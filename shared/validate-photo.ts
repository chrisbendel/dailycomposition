import { ELEMENTS, isElement } from "./elements.ts";
import type { CatalogPhoto } from "./types.ts";

/** What we accept: CC0, public domain, or no known restrictions. */
export const ALLOWED_LICENSE_URLS = [
  /^https:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/$/,
  /^https:\/\/creativecommons\.org\/publicdomain\/mark\/1\.0\/$/,
  // Library of Congress: "No known restrictions on publication"
  /^https:\/\/guides\.loc\.gov\/p-and-p-rights-and-restrictions\//,
  // "No Known Copyright", used by other museums and archives
  /^https:\/\/rightsstatements\.org\/page\/NKC\/1\.0\/$/,
];

/** Returns a list of problems in plain words. An empty list means the photo is fine. */
export function findPhotoProblems(photo: CatalogPhoto): string[] {
  const problems: string[] = [];
  const texts = [
    "title", "creator", "license", "altText", "explanation", "fieldCue",
  ] as const;

  if (!/^[a-z0-9-]+$/.test(photo.id ?? "")) problems.push("id must be lowercase letters, digits and dashes");
  if (!/^[a-z0-9-]+$/.test(photo.file ?? "")) problems.push("file must be lowercase letters, digits and dashes");
  for (const field of texts) {
    if (typeof photo[field] !== "string" || photo[field].trim() === "") problems.push(`${field} is empty`);
  }
  if (!/^https:\/\//.test(photo.sourceUrl ?? "")) problems.push("sourceUrl must start with https://");
  if (!ALLOWED_LICENSE_URLS.some((allowed) => allowed.test(photo.licenseUrl ?? ""))) {
    problems.push("licenseUrl must be a CC0, public domain or no-known-restrictions page");
  }
  if (!(photo.width > 0 && photo.height > 0)) problems.push("width and height must be positive");
  if (!["draft", "approved", "rejected"].includes(photo.status)) problems.push("status must be draft, approved or rejected");

  problems.push(...findElementProblems(photo));
  problems.push(...findSketchProblems(photo.sketch));
  return problems;
}

function findElementProblems(photo: CatalogPhoto): string[] {
  const problems: string[] = [];
  const others = Array.isArray(photo.otherElements) ? photo.otherElements : [];

  if (!isElement(photo.primaryElement)) problems.push("primaryElement is not a known element");
  if (!Array.isArray(photo.otherElements)) problems.push("otherElements must be a list");
  if (!others.every(isElement)) problems.push("otherElements has an unknown element");
  if (others.includes(photo.primaryElement)) problems.push("otherElements repeats the primary element");
  if (new Set(others).size !== others.length) problems.push("otherElements has duplicates");
  // We need 3 wrong choices that are not in the photo.
  if (ELEMENTS.length - 1 - others.length < 3) problems.push("too many otherElements to leave 3 distractors");
  return problems;
}

function findSketchProblems(sketch: any): string[] {
  if (!isTone(sketch?.base) || !Array.isArray(sketch.masses) || !Array.isArray(sketch.lines)) {
    return ["sketch needs a base tone, a list of masses and a list of lines"];
  }
  const problems: string[] = [];
  if (sketch.masses.length + sketch.lines.length === 0) problems.push("sketch is empty");
  sketch.masses.forEach((mass: unknown, index: number) => {
    if (!isMass(mass)) problems.push(`sketch mass ${index + 1} is not valid`);
  });
  sketch.lines.forEach((line: unknown, index: number) => {
    if (!isPath(line, 2)) problems.push(`sketch line ${index + 1} is not valid`);
  });
  return problems;
}

function isTone(value: unknown): boolean {
  return value === "dark" || value === "mid" || value === "light";
}

function isMass(mass: any): boolean {
  return isTone(mass?.tone) && (isPath(mass.points, 3) || (isPoint(mass.center) && isPoint(mass.radius)));
}

function isPath(value: unknown, minimum: number): boolean {
  return Array.isArray(value) && value.length >= minimum && value.every(isPoint);
}

function isPoint(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((number) => typeof number === "number" && number >= 0 && number <= 100)
  );
}
