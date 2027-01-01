import { isElement, type Element } from "../shared/elements.ts";
import type { Answer, Reveal, Votes } from "../shared/types.ts";
import { getChoices, getOtherElements, type PhotoRow } from "./photos.ts";

/** Public totals stay hidden until this many people have answered. */
export const MIN_VOTES = 10;
const MAX_ALSO_HERE = 2; // the reveal teaches one idea, so the rest stays short
const MAX_RESPONSE_MS = 60 * 60 * 1000;

/** Checks an answer from the browser. Returns null if anything about it is off. */
export function parseAnswer(body: unknown): Answer | null {
  if (typeof body !== "object" || body === null) return null;
  const { photoId, choice, responseMs } = body as Record<string, unknown>;

  if (typeof photoId !== "string" || photoId.length > 100) return null;
  if (!isElement(choice)) return null;
  if (!isNumberBetween(responseMs, 0, MAX_RESPONSE_MS)) return null;

  return { photoId, choice, responseMs: Math.round(responseMs) };
}

function isNumberBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && value >= min && value <= max;
}

export async function saveAnswer(
  db: D1Database,
  photo: PhotoRow,
  playerId: string,
  answer: Answer,
  now: Date,
): Promise<void> {
  const correct = answer.choice === photo.primary_element ? 1 : 0;

  // is_first is worked out inside the INSERT, so two quick clicks can't both be first.
  await db
    .prepare(
      `INSERT INTO responses
         (photo_id, player_id, choice, correct, response_ms, created_at, is_first)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6,
         NOT EXISTS (SELECT 1 FROM responses WHERE photo_id = ?1 AND player_id = ?2))`,
    )
    .bind(photo.id, playerId, answer.choice, correct, answer.responseMs, now.toISOString())
    .run();
}

/** What this player first picked for a photo on a given UTC date, or null. */
export function findChoiceOnDate(
  db: D1Database,
  photoId: string,
  playerId: string,
  date: string,
): Promise<Element | null> {
  return db
    .prepare(
      `SELECT choice
         FROM responses
        WHERE photo_id = ? AND player_id = ? AND substr(created_at, 1, 10) = ?
        ORDER BY id
        LIMIT 1`,
    )
    .bind(photoId, playerId, date)
    .first<Element>("choice");
}

/** The first thing this player ever picked for a photo, or null. */
export function findFirstChoice(db: D1Database, photoId: string, playerId: string): Promise<Element | null> {
  return db
    .prepare("SELECT choice FROM responses WHERE photo_id = ? AND player_id = ? AND is_first = 1")
    .bind(photoId, playerId)
    .first<Element>("choice");
}

/** The thing to try from the last photo this player answered. Only answered ones: a cue can give the answer away. */
export function findLastFieldCue(db: D1Database, playerId: string): Promise<string | null> {
  return db
    .prepare(
      `SELECT photos.field_cue
         FROM responses
         JOIN photos ON photos.id = responses.photo_id
        WHERE responses.player_id = ? AND photos.status = 'approved'
        ORDER BY responses.id DESC
        LIMIT 1`,
    )
    .bind(playerId)
    .first<string>("field_cue");
}

/** How everyone voted, counting only each player's first answer. */
async function getVotes(db: D1Database, photo: PhotoRow): Promise<Votes | null> {
  const { results } = await db
    .prepare("SELECT choice, COUNT(*) AS votes FROM responses WHERE photo_id = ? AND is_first = 1 GROUP BY choice")
    .bind(photo.id)
    .all<{ choice: Element; votes: number }>();

  const counts = getChoices(photo).map((element) => ({
    element,
    votes: results.find((row) => row.choice === element)?.votes ?? 0,
  }));
  const total = counts.reduce((sum, count) => sum + count.votes, 0);
  return total >= MIN_VOTES ? { total, counts } : null;
}

export async function buildReveal(db: D1Database, photo: PhotoRow, choice: Element): Promise<Reveal> {
  return {
    choice,
    correct: choice === photo.primary_element,
    primaryElement: photo.primary_element,
    alsoHere: getOtherElements(photo).slice(0, MAX_ALSO_HERE),
    explanation: photo.explanation,
    fieldCue: photo.field_cue,
    votes: await getVotes(db, photo),
    credit: {
      title: photo.title,
      creator: photo.creator,
      sourceUrl: photo.source_url,
      license: photo.license,
      licenseUrl: photo.license_url,
    },
  };
}
