/**
 * Looks for one new photo and adds it to the catalog. GitHub runs this every night, see
 * .github/workflows/find-photos.yml. Most nights most photos aren't good enough, and
 * that's fine: no photo is better than an unclear one.
 *
 *   node scripts/find-photo.ts
 *
 * It prints no answers, because everyone can read the logs.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import type { CatalogPhoto } from "../shared/types.ts";
import { fingerprint, likeness, LOOK_CLOSER, SAME_PHOTO } from "./alike.ts";
import { formatPhoto, imagePath, readCatalog, readLessonPhotos, SIZES } from "./catalog.ts";
import { bestFirst, decide, isSamePhoto, look, neuronsUsed, playsTheSame, toDataUrl, write, type Judgment } from "./judge.ts";
import { cutMargin, type Cut } from "./margin.ts";
import { download, SOURCES, type Candidate } from "./sources.ts";

const PAUSE_MS = 1000; // sources ask for slow downloads
const BLOCKED = 3; // if this many photos fail and none work, the problem is the source, not the photos

const root = path.join(import.meta.dirname, "..");
const progressFile = path.join(root, "catalog/progress.json"); // the next page of every source
const progress = JSON.parse(readFileSync(progressFile, "utf8")) as Record<string, number>;
const catalog = readCatalog(root);
const allPhotos = [...catalog, ...readLessonPhotos(root)];
const known = new Set(allPhotos.map((photo) => photo.sourceUrl));

type Seen = { source: string; candidate: Candidate; cut: Cut; image: string; judgment: Judgment };
const clear: Seen[] = [];

for (const [source, { getPage, pagesPerNight }] of Object.entries(SOURCES)) {
  for (let turn = 0; turn < pagesPerNight; turn++) {
    let candidates: Candidate[];
    try {
      candidates = await getPage(progress[source] ?? 0);
    } catch (error) {
      console.log(`${source}: skipped tonight, ${(error as Error).message}`);
      break;
    }
    if (candidates.length === 0) console.log(`${source}: nothing to use on this page`);
    let worked = 0;
    let failed = 0;
    for (const candidate of candidates) {
      if (known.has(candidate.sourceUrl)) continue;
      try {
        const seen = await examine(source, candidate);
        if (seen) clear.push(seen);
        worked++;
      } catch (error) {
        console.log(`${candidate.sourceUrl}: skipped, ${(error as Error).message}`);
        failed++;
      }
      await wait(PAUSE_MS);
    }
    if (worked === 0 && failed >= BLOCKED) {
      console.log(`${source}: nothing worked, so we try this page again tomorrow`);
      break;
    }
    progress[source] = (progress[source] ?? 0) + 1;
  }
}
writeFileSync(progressFile, `${JSON.stringify(progress, null, 2)}\n`);

// Every night another source goes first, so old and new photos mix. If something is wrong with
// the best one, the next one gets a chance.
const today = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
const names = Object.keys(SOURCES);
const turn = names[today % names.length];
console.log(`Tonight ${turn} goes first.`);
let saved = false;
for (const seen of bestFirst(clear, turn)) {
  try {
    if ((saved = await save(seen))) break;
  } catch (error) {
    console.log(`${seen.candidate.sourceUrl}: not used, ${(error as Error).message}`);
  }
}
if (!saved) console.log("No new photo today.");
console.log(`Used ${neuronsUsed()} of the 10,000 free neurons.`);

/** Downloads a small version and judges it. Returns null if it isn't a clear example. Throws if that didn't work. */
async function examine(source: string, candidate: Candidate): Promise<Seen | null> {
  const preview = Buffer.from(await (await download(candidate.previewUrl)).arrayBuffer());
  const cut = await cutMargin(preview, candidate);
  if (Math.max(cut.width, cut.height) < Math.max(...SIZES)) {
    console.log(`${candidate.sourceUrl}: skipped, the image is too small`);
    return null;
  }
  const image = await toDataUrl(cut.preview);
  const judgment = decide(look(image));
  const verdict = judgment.problems.join(", ") || "clear";
  console.log(`${candidate.sourceUrl}: sure ${judgment.sure.toFixed(2)}, strength ${judgment.strength.toFixed(1)}: ${verdict}`);
  return judgment.problems.length === 0 ? { source, candidate, cut, image, judgment } : null;
}

/** The last checks. Saves the photo if it passes them all. */
async function save({ candidate, cut, image, judgment }: Seen): Promise<boolean> {
  const id = nextId();
  const skip = (reason: string) => {
    console.log(`${candidate.sourceUrl}: not used, ${reason}`);
    return false;
  };
  if (!playsTheSame(image, id, judgment)) return skip("the second model picked something else");
  if (await isRepeat(cut.preview)) return skip("we already have this photo");
  // A source that doesn't answer also counts as no proof.
  const licenseProof = candidate.findProof ? await candidate.findProof().catch(() => null) : undefined;
  if (licenseProof === null) return skip("there is no proof of its license");
  const texts = write(image, judgment.element) ?? write(image, judgment.element); // one more try
  if (!texts) return skip("the text wasn't good enough");

  const photo: CatalogPhoto = {
    id,
    file: id,
    imageUrl: candidate.imageUrl,
    ...(cut.crop ? { crop: cut.crop } : {}),
    width: cut.width, // get-images.ts changes these to the size of our own version
    height: cut.height,
    title: candidate.title,
    creator: candidate.creator,
    sourceUrl: candidate.sourceUrl,
    license: candidate.license,
    licenseUrl: candidate.licenseUrl,
    ...(licenseProof ? { licenseProof } : {}),
    altText: texts.altText,
    primaryElement: judgment.element,
    otherElements: judgment.otherElements,
    explanation: texts.explanation,
    fieldCue: texts.fieldCue,
    status: "approved",
  };
  writeFileSync(path.join(root, "catalog/photos", `${id}.json`), formatPhoto(photo));
  console.log(`${candidate.sourceUrl}: saved as ${id}`);
  return true;
}

/** True if this is a photo we already have, also when it's cropped or edited. */
async function isRepeat(preview: Buffer): Promise<boolean> {
  const print = await fingerprint(preview);
  for (const photo of allPhotos) {
    const file = path.join(root, imagePath(photo, 800));
    const score = likeness(print, await fingerprint(file));
    if (score >= SAME_PHOTO) return true;
    if (score >= LOOK_CLOSER && (await isSamePhoto(preview, file))) return true;
  }
  return false;
}

function nextId(): string {
  const highest = Math.max(...catalog.map((photo) => Number(photo.id.replace("photo-", ""))));
  return `photo-${String(highest + 1).padStart(3, "0")}`;
}
