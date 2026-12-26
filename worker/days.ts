import type { PastDay } from "../shared/types.ts";

/*
 * Days that already happened. Only their photos can be browsed,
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
