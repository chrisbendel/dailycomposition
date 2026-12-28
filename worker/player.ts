import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

const COOKIE_NAME = "player_id";
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60; // 400 days, the longest browsers allow
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The player ID from the cookie, or null for a new visitor. */
export function readPlayerId(c: Context): string | null {
  const id = getCookie(c, COOKIE_NAME);
  return id && UUID.test(id) ? id : null;
}

/**
 * Makes sure this visitor has a player ID, and refreshes the cookie so it keeps
 * lasting. Called when an answer is saved, so just looking creates nothing.
 */
export async function ensurePlayer(c: Context, db: D1Database, now: Date): Promise<string> {
  const id = readPlayerId(c) ?? crypto.randomUUID();

  await db
    .prepare("INSERT OR IGNORE INTO players (id, created_at) VALUES (?, ?)")
    .bind(id, now.toISOString())
    .run();

  rememberPlayer(c, id);
  return id;
}

/** Makes this browser the given player. The ID works like a password, so never send it anywhere else. */
export function rememberPlayer(c: Context, id: string): void {
  setCookie(c, COOKIE_NAME, id, {
    httpOnly: true, // page scripts can't read it
    secure: true, // only sent over HTTPS (browsers make an exception for localhost)
    sameSite: "Lax", // not sent with requests that other sites make
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/** Makes this browser a new visitor again. */
export function forgetPlayer(c: Context): void {
  deleteCookie(c, COOKIE_NAME, { path: "/", secure: true });
}

/**
 * Moves everything one player did to another player. If both answered the same photo, the earliest
 * answer is the first one, so one person never counts twice in the public totals.
 * A batch either works completely or changes nothing.
 */
export async function mergePlayers(db: D1Database, fromId: string, toId: string): Promise<void> {
  await db.batch([
    // The database allows one first answer per photo, so clear them all, move, and mark them again.
    db.prepare("UPDATE responses SET is_first = 0 WHERE player_id IN (?, ?)").bind(fromId, toId),
    db.prepare("UPDATE responses SET player_id = ? WHERE player_id = ?").bind(toId, fromId),
    db
      .prepare(
        `UPDATE responses SET is_first = 1
          WHERE id IN (SELECT MIN(id) FROM responses WHERE player_id = ? GROUP BY photo_id)`,
      )
      .bind(toId),
    // Skips photos that both flagged. The leftovers go with the old player.
    db.prepare("UPDATE OR IGNORE flags SET player_id = ? WHERE player_id = ?").bind(toId, fromId),
    ...deleteStatements(db, fromId),
  ]);
}

/** Deletes a player and everything we know about them. */
export async function deletePlayer(db: D1Database, id: string): Promise<void> {
  await db.batch(deleteStatements(db, id));
}

function deleteStatements(db: D1Database, id: string): D1PreparedStatement[] {
  return [
    db.prepare("DELETE FROM passkeys WHERE player_id = ?").bind(id),
    db.prepare("DELETE FROM flags WHERE player_id = ?").bind(id),
    db.prepare("DELETE FROM responses WHERE player_id = ?").bind(id),
    db.prepare("DELETE FROM players WHERE id = ?").bind(id),
  ];
}
