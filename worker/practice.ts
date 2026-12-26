import type { PhotoRow } from "./photos.ts";

/**
 * Picks the next practice photo: ones this player never answered come first,
 * then the one they answered longest ago. The photo they just answered is
 * therefore always last in line.
 */
export function getPracticePhoto(
  db: D1Database,
  playerId: string | null,
): Promise<PhotoRow | null> {
  return db
    .prepare(
      `SELECT photos.*
         FROM photos
         LEFT JOIN responses ON responses.photo_id = photos.id AND responses.player_id = ?1
        WHERE photos.status = 'approved'
        GROUP BY photos.id
        ORDER BY MAX(responses.id) IS NOT NULL, MAX(responses.id), RANDOM()
        LIMIT 1`,
    )
    .bind(playerId)
    .first<PhotoRow>();
}
