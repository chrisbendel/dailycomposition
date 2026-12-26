import { isElement, type Element } from "../shared/elements.ts";
import type { Answer, Reveal, Votes } from "../shared/types.ts";
import { getChoices, getOtherElements, getOverlay, type PhotoRow } from "./photos.ts";

/** Public totals stay hidden until this many people have answered. */
export const MIN_VOTES = 10;
const MAX_RESPONSE_MS = 60 * 60 * 1000;

/** Checks an answer from the browser. Returns null if anything about it is off. */
export function parseAnswer(body: unknown): Answer | null {
  if (typeof body !== "object" || body === null) return null;
  const { photoId, tapX, tapY, choice, responseMs } = body as Record<string, unknown>;

  if (typeof photoId !== "string" || photoId.length > 100) return null;
  if (!isNumberBetween(tapX, 0, 100) || !isNumberBetween(tapY, 0, 100)) return null;
  if (!isElement(choice)) return null;
  if (!isNumberBetween(responseMs, 0, MAX_RESPONSE_MS)) return null;

  return { photoId, tapX, tapY, choice, responseMs: Math.round(responseMs) };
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
         (photo_id, player_id, tap_x, tap_y, choice, correct, response_ms, created_at, is_first)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
         NOT EXISTS (SELECT 1 FROM responses WHERE photo_id = ?1 AND player_id = ?2))`,
    )
    .bind(photo.id, playerId, answer.tapX, answer.tapY, answer.choice, correct, answer.responseMs, now.toISOString())
    .run();
}

/** This player's first answer to a photo on a given UTC date, if there is one. */
export async function findAnswerOnDate(
  db: D1Database,
  photoId: string,
  playerId: string,
  date: string,
): Promise<Pick<Answer, "tapX" | "tapY" | "choice"> | null> {
  return db
    .prepare(
      `SELECT tap_x AS tapX, tap_y AS tapY, choice
         FROM responses
        WHERE photo_id = ? AND player_id = ? AND substr(created_at, 1, 10) = ?
        ORDER BY id
        LIMIT 1`,
    )
    .bind(photoId, playerId, date)
    .first();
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

export async function buildReveal(
  db: D1Database,
  photo: PhotoRow,
  answer: Pick<Answer, "tapX" | "tapY" | "choice">,
): Promise<Reveal> {
  return {
    tapX: answer.tapX,
    tapY: answer.tapY,
    choice: answer.choice,
    correct: answer.choice === photo.primary_element,
    primaryElement: photo.primary_element,
    otherElements: getOtherElements(photo),
    explanation: photo.explanation,
    fieldCue: photo.field_cue,
    overlay: getOverlay(photo),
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
