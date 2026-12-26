import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { DailyResponse, PracticeResponse, Reveal } from "../shared/types.ts";
import { getDailyPhoto, utcDate } from "./daily.ts";
import { getApprovedPhoto, getChoices, toQuestion } from "./photos.ts";
import { ensurePlayer, readPlayerId } from "./player.ts";
import { getPracticePhoto } from "./practice.ts";
import { buildReveal, findChoiceOnDate, parseAnswer, saveAnswer } from "./responses.ts";

const app = new Hono<{ Bindings: Env }>();

// A real answer is about 100 bytes.
const limitBody = bodyLimit({
  maxSize: 2048,
  onError: (c) => c.json({ error: "Request is too large" }, 413),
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

app.get("/api/practice", async (c) => {
  const photo = await getPracticePhoto(c.env.DB, readPlayerId(c));
  if (!photo) return c.json({ error: "No more photos to practice with yet" }, 404);
  return c.json<PracticeResponse>({ question: toQuestion(photo) });
});

app.post("/api/responses", limitBody, async (c) => {
  const answer = parseAnswer(await c.req.json().catch(() => null));
  if (!answer) return c.json({ error: "Invalid answer" }, 400);

  const photo = await getApprovedPhoto(c.env.DB, answer.photoId);
  if (!photo) return c.json({ error: "Unknown photo" }, 404);
  if (!getChoices(photo).includes(answer.choice)) return c.json({ error: "Invalid answer" }, 400);

  const now = new Date();
  const playerId = await ensurePlayer(c, c.env.DB, now);
  await saveAnswer(c.env.DB, photo, playerId, answer, now);

  return c.json<Reveal>(await buildReveal(c.env.DB, photo, answer.choice));
});

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Something went wrong" }, 500);
});

export default app;
