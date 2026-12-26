import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";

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

  setCookie(c, COOKIE_NAME, id, {
    httpOnly: true, // page scripts can't read it
    secure: true, // only sent over HTTPS (browsers make an exception for localhost)
    sameSite: "Lax", // not sent with requests that other sites make
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return id;
}
