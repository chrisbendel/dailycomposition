import type { PastDay } from "../shared/types.ts";
import type { PhotoRow } from "./photos.ts";

/*
 * Days that already happened. Only their photos can be browsed or practiced,
 * so nobody sees a photo before its day.
 */

/** Every past day, newest first. A photo that was used twice is listed once, on its latest day. */
export async function getPastDays(db: D1Database, playerId: string | null, today: string): Promise<PastDay[]> {
  const { results } = await db
    .prepare(
      `SELECT MAX(daily_photos.date) AS date, photos.file, photos.width, photos.height,
              EXISTS (SELECT 1 FROM responses
                       WHERE responses.photo_id = photos.id AND responses.player_id = ?1) AS answered
         FROM daily_photos
         JOIN photos ON photos.id = daily_photos.photo_id
        WHERE daily_photos.date < ?2 AND photos.status = 'approved'
        GROUP BY photos.id
        ORDER BY 1 DESC`,
    )
    .bind(playerId, today)
    .all<Omit<PastDay, "answered"> & { answered: number }>();

  return results.map((row) => ({ ...row, answered: row.answered === 1 }));
}

/**
 * Picks a photo to practice with: ones this player never answered come first,
 * then the one they answered longest ago. The photo they just answered is
 * therefore always last in line.
 */
export function getPracticePhoto(db: D1Database, playerId: string | null, today: string): Promise<PhotoRow | null> {
  return db
    .prepare(
      `SELECT photos.*
         FROM photos
         LEFT JOIN responses ON responses.photo_id = photos.id AND responses.player_id = ?1
        WHERE photos.status = 'approved'
          AND photos.id IN (SELECT photo_id FROM daily_photos WHERE date < ?2)
        GROUP BY photos.id
        ORDER BY MAX(responses.id) IS NOT NULL, MAX(responses.id), RANDOM()
        LIMIT 1`,
    )
    .bind(playerId, today)
    .first<PhotoRow>();
}
