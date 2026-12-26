import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { DailyResponse, PracticeResponse, Reveal } from "../shared/types.ts";
import { getChoices, getApprovedPhoto } from "../worker/photos.ts";
import { addPhoto, api, clearDatabase, cookieFrom } from "./helpers.ts";

const answer = { photoId: "a", tapX: 40, tapY: 60.5, choice: "framing", responseMs: 1234 };

async function wrongChoice() {
  const photo = await getApprovedPhoto(env.DB, "a");
  return getChoices(photo!).find((choice) => choice !== "framing")!;
}

beforeEach(async () => {
  await clearDatabase();
  await addPhoto("a", { others: ["light"] });
});

describe("GET /api/daily", () => {
  it("sends the question without giving away the answer", async () => {
    const response = await api("/api/daily");
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(text).not.toMatch(/Secret|primary|overlay/i);
    const body = JSON.parse(text) as DailyResponse;
    expect(body.question.choices).toHaveLength(4);
    expect(body.reveal).toBeNull();
  });

  it("does not create a player for someone who is only looking", async () => {
    const response = await api("/api/daily");
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });

  it("shows my result again after I answered today, but only to me", async () => {
    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    const mine = await (await api("/api/daily", { cookie })).json<DailyResponse>();
    const theirs = await (await api("/api/daily")).json<DailyResponse>();
    expect(mine.reveal).toMatchObject({ tapX: 40, tapY: 60.5, choice: "framing", correct: true });
    expect(theirs.reveal).toBeNull();
  });

  it("asks again when my answer is from an earlier day", async () => {
    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    await env.DB.exec("UPDATE responses SET created_at = '2020-01-01T10:00:00.000Z'");
    const body = await (await api("/api/daily", { cookie })).json<DailyResponse>();
    expect(body.reveal).toBeNull();
  });

  it("answers 404 when nothing is approved", async () => {
    await clearDatabase();
    expect((await api("/api/daily")).status).toBe(404);
  });
});

describe("GET /api/practice", () => {
  const next = async (cookie?: string) =>
    (await (await api("/api/practice", { cookie })).json<PracticeResponse>()).question?.photoId;

  it("never shows drafts", async () => {
    await addPhoto("b", { status: "draft" });
    for (let i = 0; i < 10; i++) expect(await next()).toBe("a");
  });

  it("comes back to the photo I answered longest ago", async () => {
    await addPhoto("b");
    const cookie = cookieFrom(await api("/api/responses", { body: { ...answer, photoId: "b" } }));
    await api("/api/responses", { body: answer, cookie });
    expect(await next(cookie)).toBe("b");
  });

  it("prefers photos I have not answered yet", async () => {
    await addPhoto("b");
    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    for (let i = 0; i < 10; i++) expect(await next(cookie)).toBe("b");
  });
});

describe("POST /api/responses", () => {
  it("saves the answer and reveals the photo", async () => {
    const response = await api("/api/responses", { body: answer });
    const reveal = await response.json<Reveal>();
    expect(reveal).toMatchObject({ correct: true, primaryElement: "framing", otherElements: ["light"], votes: null });

    const row = await env.DB.prepare("SELECT * FROM responses").first();
    expect(row).toMatchObject({ photo_id: "a", tap_x: 40, tap_y: 60.5, choice: "framing", correct: 1, response_ms: 1234, is_first: 1 });
  });

  it("marks a wrong answer as wrong", async () => {
    const response = await api("/api/responses", { body: { ...answer, choice: await wrongChoice() } });
    expect(await response.json<Reveal>()).toMatchObject({ correct: false, primaryElement: "framing" });
  });

  it("sets a private, long-lived cookie and reuses the player", async () => {
    const first = await api("/api/responses", { body: answer });
    const header = first.headers.get("Set-Cookie");
    for (const part of ["HttpOnly", "Secure", "SameSite=Lax", "Path=/", "Max-Age=34560000"]) expect(header).toContain(part);

    await api("/api/responses", { body: answer, cookie: cookieFrom(first) });
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM players").first("n")).toBe(1);
  });

  it("replaces a cookie that is not a valid ID", async () => {
    const response = await api("/api/responses", { body: answer, cookie: "player_id=me" });
    expect(cookieFrom(response)).toMatch(/^player_id=[0-9a-f-]{36}$/);
  });

  it("counts only first answers in the totals, and only from 10 votes", async () => {
    const wrong = await wrongChoice();
    let cookie = "";
    for (let i = 0; i < 9; i++) cookie = cookieFrom(await api("/api/responses", { body: answer }));

    const again = await api("/api/responses", { body: { ...answer, choice: wrong }, cookie });
    expect((await again.json<Reveal>()).votes).toBeNull(); // 10 answers, but only 9 players

    const tenth = await api("/api/responses", { body: { ...answer, choice: wrong } });
    const { votes } = await tenth.json<Reveal>();
    expect(votes?.total).toBe(10);
    expect(votes?.counts.find((count) => count.element === "framing")?.votes).toBe(9);
    expect(votes?.counts.find((count) => count.element === wrong)?.votes).toBe(1);
  });

  it("keeps one first answer when the same player submits twice at once", async () => {
    const cookie = `player_id=${crypto.randomUUID()}`;
    await Promise.all(Array.from({ length: 5 }, () => api("/api/responses", { body: answer, cookie })));
    const row = await env.DB.prepare("SELECT COUNT(*) AS all_rows, SUM(is_first) AS firsts FROM responses").first();
    expect(row).toEqual({ all_rows: 5, firsts: 1 });
  });

  it.each([
    ["a tap outside the photo", { tapX: 101 }],
    ["a negative tap", { tapY: -1 }],
    ["a tap that is text", { tapX: "40" }],
    ["an unknown element", { choice: "vibes" }],
    ["an element that was not offered", { choice: "light" }],
    ["a missing time", { responseMs: undefined }],
    ["a negative time", { responseMs: -5 }],
    ["a photo ID that is not text", { photoId: 7 }],
  ])("rejects %s", async (_name, change) => {
    const response = await api("/api/responses", { body: { ...answer, ...change } });
    expect(response.status).toBe(400);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM responses").first("n")).toBe(0);
  });

  it("rejects drafts, unknown photos, junk and oversized bodies", async () => {
    await addPhoto("draft", { status: "draft" });
    expect((await api("/api/responses", { body: { ...answer, photoId: "draft" } })).status).toBe(404);
    expect((await api("/api/responses", { body: { ...answer, photoId: "nope" } })).status).toBe(404);
    expect((await api("/api/responses", { body: null })).status).toBe(400);
    expect((await api("/api/responses", { body: { ...answer, extra: "x".repeat(5000) } })).status).toBe(413);
  });
});

it("answers unknown API paths with JSON, not the web page", async () => {
  const response = await api("/api/nope");
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Not found" });
});
