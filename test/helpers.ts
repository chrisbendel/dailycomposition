import { env, exports } from "cloudflare:workers";
import type { Element } from "../shared/elements.ts";
import { utcDate } from "../worker/daily.ts";

/** Adds a photo to the test database. */
export async function addPhoto(
  id: string,
  { primary = "framing", others = [], status = "approved" }: { primary?: Element; others?: Element[]; status?: string } = {},
) {
  await env.DB.prepare(
    `INSERT INTO photos (id, file, width, height, title, creator, source_url, license, license_url,
       alt_text, primary_element, other_elements, explanation, field_cue, status)
     VALUES (?, ?, 1600, 1067, 'Secret title', 'Someone', 'https://example.com', 'CC0', 'https://example.com',
       'A photo', ?, ?, 'Secret explanation', 'Secret cue', ?)`,
  )
    .bind(id, id, primary, JSON.stringify(others), status)
    .run();
}

/** Makes a photo the photo of the day, `daysAgo` days before today (0 is today). */
export async function useOnDay(id: string, daysAgo: number): Promise<string> {
  const date = utcDate(new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000));
  await env.DB.prepare("INSERT INTO daily_photos (date, photo_id) VALUES (?, ?)").bind(date, id).run();
  return date;
}

export async function clearDatabase() {
  for (const table of ["challenges", "passkeys", "flags", "responses", "daily_photos", "players", "photos"]) {
    await env.DB.exec(`DELETE FROM ${table}`);
  }
}

/** Calls the API like a browser would. Pass a cookie to be a returning player. */
export function api(
  path: string,
  options: { body?: unknown; cookie?: string; ip?: string; host?: string } = {},
): Promise<Response> {
  const url = `https://${options.host ?? "test.local"}${path}`;
  const headers = new Headers();
  if (options.cookie) headers.set("Cookie", options.cookie);
  if (options.ip) headers.set("CF-Connecting-IP", options.ip);
  if (options.body === undefined) return exports.default.fetch(url, { headers });

  headers.set("Content-Type", "application/json");
  return exports.default.fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(options.body),
  });
}

/** Turns a Set-Cookie response into the Cookie header for the next request. */
export function cookieFrom(response: Response): string {
  return (response.headers.get("Set-Cookie") ?? "").split(";")[0];
}
