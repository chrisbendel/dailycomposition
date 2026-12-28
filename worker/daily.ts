import type { PhotoRow } from "./photos.ts";

/** "2026-12-26" for a moment in time, in UTC. The daily photo changes at midnight UTC. */
export function utcDate(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Returns the photo of the day, the same one for everybody.
 *
 * The first call on a new date picks a photo and saves it, so approving more
 * photos later never changes today's photo. Returns null if nothing is approved.
 */
export async function getDailyPhoto(db: D1Database, date: string): Promise<PhotoRow | null> {
  const saved = await findSavedPhoto(db, date);
  if (saved) return saved;

  await saveNewPick(db, date);

  // Read it back instead of trusting our own pick: if two people arrive at the
  // same moment, only the first save counts and both must see that photo.
  return findSavedPhoto(db, date);
}

/** The photo already saved for a date, or null. */
export function findSavedPhoto(db: D1Database, date: string): Promise<PhotoRow | null> {
  return db
    .prepare(
      `SELECT photos.*
         FROM daily_photos
         JOIN photos ON photos.id = daily_photos.photo_id
        WHERE daily_photos.date = ? AND photos.status = 'approved'`,
    )
    .bind(date)
    .first<PhotoRow>();
}

async function saveNewPick(db: D1Database, date: string): Promise<void> {
  // The newest photo that was never used comes first. If there is none, the one used longest ago.
  // The ON CONFLICT part only replaces a pick that is no longer approved.
  await db
    .prepare(
      `INSERT INTO daily_photos (date, photo_id)
       SELECT ?1, photos.id
         FROM photos
         LEFT JOIN daily_photos AS used ON used.photo_id = photos.id
        WHERE photos.status = 'approved'
        GROUP BY photos.id
        ORDER BY MAX(used.date) IS NOT NULL, MAX(used.date), photos.id DESC
        LIMIT 1
       ON CONFLICT (date) DO UPDATE SET photo_id = excluded.photo_id
        WHERE daily_photos.photo_id NOT IN (SELECT id FROM photos WHERE status = 'approved')`,
    )
    .bind(date)
    .run();
}
