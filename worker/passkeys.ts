import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Account } from "../shared/types.ts";
import { utcDate } from "./daily.ts";
import { deletePlayer, ensurePlayer, forgetPlayer, mergePlayers, readPlayerId, rememberPlayer } from "./player.ts";

/*
 * Signing in with a passkey, to keep your history on more than one device.
 *
 * Creating a passkey and signing in both take two requests:
 *   1. "options": we send a challenge, a random value that works once.
 *   2. The device signs it, and we check the signature with the public key.
 *
 * After that the player cookie does the rest, just like for everyone else.
 */

const CHALLENGE_COOKIE = "challenge";
const CHALLENGE_SECONDS = 5 * 60;
const COOKIE_PATH = "/api/account";
const ALGORITHMS = [-7, -257]; // ES256 and RS256: together, every device has one of them

type AppContext = Context<{ Bindings: Env }>;

export const account = new Hono<{ Bindings: Env }>();

account.get("/", async (c) => {
  const playerId = readPlayerId(c);
  return c.json<Account>({ signedIn: playerId !== null && (await hasPasskey(c.env.DB, playerId)) });
});

account.post("/register/options", async (c) => {
  const options = await generateRegistrationOptions({
    rpName: "Daily Composition",
    rpID: siteOf(c).id,
    // Only shown in your list of passkeys, to tell two of them apart.
    userName: `History since ${utcDate(new Date())}`,
    // "required" means the device remembers which site it's for, so nobody has to type a name.
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
    supportedAlgorithmIDs: ALGORITHMS,
  });
  await saveChallenge(c, options.challenge);
  return c.json(options);
});

account.post("/register", async (c) => {
  const challenge = await useChallenge(c);
  if (!challenge) return c.json({ error: "That took too long. Try again." }, 400);

  const currentId = readPlayerId(c);
  if (currentId && (await hasPasskey(c.env.DB, currentId))) {
    return c.json({ error: "You're already signed in" }, 409);
  }

  const site = siteOf(c);
  const response = await c.req.json<RegistrationResponseJSON>().catch(() => null);
  const result =
    response &&
    (await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: site.origin,
      expectedRPID: site.id,
      requireUserVerification: false,
      supportedAlgorithmIDs: ALGORITHMS,
    }).catch(() => null)); // it throws when anything is off
  if (!result?.verified) return c.json({ error: "That passkey didn't work" }, 400);

  // The passkey belongs to the player you already are, so your history stays.
  const now = new Date();
  const playerId = await ensurePlayer(c, c.env.DB, now);
  const { id, publicKey } = result.registrationInfo.credential;
  await c.env.DB.prepare("INSERT INTO passkeys (id, player_id, public_key, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, playerId, publicKey, now.toISOString())
    .run();
  return c.json<Account>({ signedIn: true });
});

account.post("/login/options", async (c) => {
  // No list of passkeys: the device shows the ones it has for this site.
  const options = await generateAuthenticationOptions({ rpID: siteOf(c).id, userVerification: "preferred" });
  await saveChallenge(c, options.challenge);
  return c.json(options);
});

account.post("/login", async (c) => {
  const challenge = await useChallenge(c);
  if (!challenge) return c.json({ error: "That took too long. Try again." }, 400);

  const response = await c.req.json<AuthenticationResponseJSON>().catch(() => null);
  if (typeof response?.id !== "string") return c.json({ error: "That passkey didn't work" }, 400);

  const passkey = await c.env.DB.prepare("SELECT player_id, public_key FROM passkeys WHERE id = ?")
    .bind(response.id)
    .first<{ player_id: string; public_key: number[] }>();
  if (!passkey) return c.json({ error: "We don't know this passkey. Its history may be deleted." }, 400);

  const site = siteOf(c);
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: site.origin,
    expectedRPID: site.id,
    requireUserVerification: false,
    // The counter would spot a copied passkey, but phones and password managers always send 0.
    credential: { id: response.id, publicKey: new Uint8Array(passkey.public_key), counter: 0 },
  }).catch(() => null);
  if (!result?.verified) return c.json({ error: "That passkey didn't work" }, 400);

  // Answers from before signing in come along, but never those of someone else's account.
  const currentId = readPlayerId(c);
  if (currentId && currentId !== passkey.player_id && !(await hasPasskey(c.env.DB, currentId))) {
    await mergePlayers(c.env.DB, currentId, passkey.player_id);
  }
  rememberPlayer(c, passkey.player_id);
  return c.json<Account>({ signedIn: true });
});

account.post("/logout", (c) => {
  forgetPlayer(c);
  return c.json<Account>({ signedIn: false });
});

account.post("/delete", async (c) => {
  const playerId = readPlayerId(c);
  if (playerId) await deletePlayer(c.env.DB, playerId);
  forgetPlayer(c);
  return c.json<Account>({ signedIn: false });
});

/**
 * Which site a passkey is for. The live site, every preview and localhost each have their own
 * passkeys. With or without "www." is the same site.
 */
function siteOf(c: AppContext): { id: string; origin: string } {
  const url = new URL(c.req.url);
  return { id: url.hostname.replace(/^www\./, ""), origin: url.origin };
}

async function hasPasskey(db: D1Database, playerId: string): Promise<boolean> {
  return (await db.prepare("SELECT 1 FROM passkeys WHERE player_id = ?").bind(playerId).first()) !== null;
}

/** Remembers the challenge here and in a cookie, so only the browser that asked for it can use it. */
async function saveChallenge(c: AppContext, challenge: string): Promise<void> {
  const now = Date.now();
  const db = c.env.DB;
  await db.batch([
    db.prepare("DELETE FROM challenges WHERE expires_at < ?").bind(new Date(now).toISOString()),
    db
      .prepare("INSERT INTO challenges (challenge, expires_at) VALUES (?, ?)")
      .bind(challenge, new Date(now + CHALLENGE_SECONDS * 1000).toISOString()),
  ]);
  setCookie(c, CHALLENGE_COOKIE, challenge, {
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    path: COOKIE_PATH,
    maxAge: CHALLENGE_SECONDS,
  });
}

/** The challenge this browser got, or null. Deletes it, so it can't be used twice. */
async function useChallenge(c: AppContext): Promise<string | null> {
  const challenge = getCookie(c, CHALLENGE_COOKIE);
  if (!challenge) return null;
  deleteCookie(c, CHALLENGE_COOKIE, { path: COOKIE_PATH, secure: true });
  return c.env.DB.prepare("DELETE FROM challenges WHERE challenge = ? AND expires_at >= ? RETURNING challenge")
    .bind(challenge, new Date().toISOString())
    .first<string>("challenge");
}
