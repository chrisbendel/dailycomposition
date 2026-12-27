/**
 * Saves that a player thinks a photo isn't a good example. Only for people who answered it, so a
 * script can't flag photos without playing them. A second flag from the same player changes nothing.
 */
export async function saveFlag(db: D1Database, photoId: string, playerId: string, now: Date): Promise<boolean> {
  const answered = await db
    .prepare("SELECT 1 FROM responses WHERE photo_id = ? AND player_id = ? AND is_first = 1")
    .bind(photoId, playerId)
    .first();
  if (!answered) return false;

  await db
    .prepare("INSERT OR IGNORE INTO flags (photo_id, player_id, created_at) VALUES (?, ?, ?)")
    .bind(photoId, playerId, now.toISOString())
    .run();
  return true;
}
