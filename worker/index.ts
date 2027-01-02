import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import type { DailyResponse, FieldCueResponse, PastDaysResponse, Reveal } from "../shared/types.ts";
import { findSavedPhoto, getDailyPhoto, utcDate } from "./daily.ts";
import { getPastDays } from "./days.ts";
import { saveFlag } from "./flags.ts";
import { account } from "./passkeys.ts";
import { getReleasedPhoto, getChoices, toQuestion } from "./photos.ts";
import { ensurePlayer, readPlayerId } from "./player.ts";
import { buildReveal, findChoiceOnDate, findFirstChoice, findLastFieldCue, parseAnswer, saveAnswer } from "./responses.ts";

const app = new Hono<{ Bindings: Env }>();

// A real answer is about 100 bytes.
const limitBody = bodyLimit({
  maxSize: 2048,
  onError: (c) => c.json({ error: "Request is too large" }, 413),
});

// A passkey is about 1 kB, but some devices send more.
const limitPasskeyBody = bodyLimit({
  maxSize: 16 * 1024,
  onError: (c) => c.json({ error: "Request is too large" }, 413),
});

// Most people have no account, so the internet address is all we have to count by. It isn't saved.
const limitRequests = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  const { success } = await c.env.ANSWER_LIMIT.limit({ key: c.req.header("CF-Connecting-IP") ?? "unknown" });
  if (!success) return c.json({ error: "That's a lot at once. Wait a minute." }, 429);
  await next();
});

// Answers depend on who is asking and when, so nothing here may be cached.
app.use("/api/*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

app.get("/api/daily", async (c) => {
  const date = utcDate(new Date());
  const photo = await getDailyPhoto(c.env.DB, date);
  if (!photo) return c.json({ error: "No approved photos yet" }, 404);

  const playerId = readPlayerId(c);
  const choice = playerId ? await findChoiceOnDate(c.env.DB, photo.id, playerId, date) : null;
  const reveal = choice ? await buildReveal(c.env.DB, photo, choice) : null;

  return c.json<DailyResponse>({ date, question: toQuestion(photo), reveal });
});

app.get("/api/days", async (c) => {
  const days = await getPastDays(c.env.DB, readPlayerId(c), utcDate(new Date()));
  return c.json<PastDaysResponse>({ days });
});

app.get("/api/days/:date", async (c) => {
  const date = c.req.param("date");
  // Only looks up what was saved. Asking for a day must never pick a photo for it.
  const photo = date <= utcDate(new Date()) ? await findSavedPhoto(c.env.DB, date) : null;
  if (!photo) return c.json({ error: "There's no photo for this day" }, 404);

  const playerId = readPlayerId(c);
  const choice = playerId ? await findFirstChoice(c.env.DB, photo.id, playerId) : null;
  const reveal = choice ? await buildReveal(c.env.DB, photo, choice) : null;

  return c.json<DailyResponse>({ date, question: toQuestion(photo), reveal });
});

app.get("/api/field-cue", async (c) => {
  const playerId = readPlayerId(c);
  const fieldCue = playerId ? await findLastFieldCue(c.env.DB, playerId) : null;
  return c.json<FieldCueResponse>({ fieldCue });
});

app.post("/api/responses", limitRequests, limitBody, async (c) => {
  const answer = parseAnswer(await c.req.json().catch(() => null));
  if (!answer) return c.json({ error: "Invalid answer" }, 400);

  const now = new Date();
  const photo = await getReleasedPhoto(c.env.DB, answer.photoId, utcDate(now));
  if (!photo) return c.json({ error: "Unknown photo" }, 404);
  if (!getChoices(photo).includes(answer.choice)) return c.json({ error: "Invalid answer" }, 400);

  const playerId = await ensurePlayer(c, c.env.DB, now);
  await saveAnswer(c.env.DB, photo, playerId, answer, now);

  return c.json<Reveal>(await buildReveal(c.env.DB, photo, answer.choice));
});

app.post("/api/flags", limitRequests, limitBody, async (c) => {
  const { photoId } = ((await c.req.json().catch(() => null)) ?? {}) as { photoId?: unknown };
  const playerId = readPlayerId(c);
  const saved = playerId && typeof photoId === "string" && (await saveFlag(c.env.DB, photoId, playerId, new Date()));
  return saved ? c.body(null, 204) : c.json({ error: "Answer the photo first" }, 400);
});

app.post("/api/account/*", limitRequests, limitPasskeyBody);
app.route("/api/account", account);

// The images, straight from R2. The database only knows their file names.
app.get("/photos/:name", async (c) => {
  const image = await c.env.IMAGES.get(c.req.param("name"));
  if (!image) return c.json({ error: "There's no such image" }, 404);
  return c.body(image.body, 200, {
    "Content-Type": "image/webp",
    ETag: image.httpEtag,
    // Browsers may keep an image for a year. A published image never changes: a new version gets a new photo ID.
    "Cache-Control": "public, max-age=31536000, immutable",
  });
});

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Something went wrong" }, 500);
});

export default {
  fetch: app.fetch,

  /** Runs just after midnight UTC (see cloudflare.config.ts), so days add up even without visitors. */
  async scheduled(controller, env) {
    await getDailyPhoto(env.DB, utcDate(new Date(controller.scheduledTime)));
  },
} satisfies ExportedHandler<Env>;
