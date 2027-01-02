import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { DailyResponse, FieldCueResponse, PastDaysResponse, Reveal } from "../shared/types.ts";
import { getChoices, type PhotoRow } from "../worker/photos.ts";
import { addPhoto, api, clearDatabase, cookieFrom, useOnDay } from "./helpers.ts";

const answer = { photoId: "a", choice: "framing", responseMs: 1234 };

async function wrongChoice() {
  const photo = await env.DB.prepare("SELECT * FROM photos WHERE id = 'a'").first<PhotoRow>();
  return getChoices(photo!).find((choice) => choice !== "framing")!;
}

beforeEach(async () => {
  await clearDatabase();
  await addPhoto("a", { others: ["light"] });
  await useOnDay("a", 0);
});

describe("GET /api/daily", () => {
  it("sends the question without giving away the answer", async () => {
    const response = await api("/api/daily");
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(text).not.toMatch(/Secret|primary/i);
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
    expect(mine.reveal).toMatchObject({ choice: "framing", correct: true });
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

describe("past days", () => {
  const list = async (cookie?: string) => (await (await api("/api/days", { cookie })).json<PastDaysResponse>()).days;

  it("lists earlier days newest first, without today, drafts or answers", async () => {
    for (const id of ["b", "c", "d", "waiting"]) await addPhoto(id, { status: id === "d" ? "draft" : "approved" });
    await useOnDay("b", 2);
    await useOnDay("c", 1);
    await useOnDay("d", 3);
    expect((await list()).map((day) => day.file)).toEqual(["c", "b"]);
    expect(await (await api("/api/days")).text()).not.toMatch(/Secret|primary|framing/i);
  });

  it("lists a repeated photo once, on its latest day", async () => {
    await addPhoto("b");
    await useOnDay("b", 5);
    const latest = await useOnDay("b", 1);
    expect((await list()).map((day) => day.date)).toEqual([latest]);
  });

  it("opens a past day, and keeps my first answer to it", async () => {
    await addPhoto("b");
    const date = await useOnDay("b", 3);
    const fresh = await (await api(`/api/days/${date}`)).json<DailyResponse>();
    expect(fresh).toMatchObject({ date, question: { photoId: "b" }, reveal: null });

    const cookie = cookieFrom(await api("/api/responses", { body: { ...answer, photoId: "b" } }));
    const answered = await (await api(`/api/days/${date}`, { cookie })).json<DailyResponse>();
    expect(answered.reveal).toMatchObject({ choice: "framing" });
    expect((await list(cookie))[0].answered).toBe(true);
    expect((await list())[0].answered).toBe(false);
  });

  it("has nothing for the future, days without a photo, or junk", async () => {
    await addPhoto("b");
    const tomorrow = await useOnDay("b", -1);
    for (const date of [tomorrow, "2020-01-01", "junk"]) expect((await api(`/api/days/${date}`)).status).toBe(404);
  });
});

describe("GET /api/field-cue", () => {
  const cue = async (cookie?: string) =>
    (await (await api("/api/field-cue", { cookie })).json<FieldCueResponse>()).fieldCue;

  it("gives the thing to try from the last photo I answered, and nothing before that", async () => {
    await addPhoto("b");
    await useOnDay("b", 1);
    await env.DB.exec("UPDATE photos SET field_cue = 'cue of ' || id");
    expect(await cue()).toBeNull();

    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    expect(await cue(cookie)).toBe("cue of a");
    await api("/api/responses", { body: { ...answer, photoId: "b" }, cookie });
    expect(await cue(cookie)).toBe("cue of b");
    expect(await cue()).toBeNull();
  });

  it("skips a photo that was taken off the site", async () => {
    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    await env.DB.exec("UPDATE photos SET status = 'draft' WHERE id = 'a'");
    expect(await cue(cookie)).toBeNull();
  });
});

describe("POST /api/responses", () => {
  it("stops someone who sends far too many answers, and nobody else", async () => {
    const send = (ip: string) => api("/api/responses", { body: { ...answer, photoId: "none" }, ip });
    for (let i = 0; i < 60; i++) expect((await send("192.0.2.1")).status).toBe(404);
    expect((await send("192.0.2.1")).status).toBe(429);
    expect((await send("192.0.2.2")).status).toBe(404);
  });

  it("saves the answer and reveals the photo", async () => {
    const response = await api("/api/responses", { body: answer });
    const reveal = await response.json<Reveal>();
    expect(reveal).toMatchObject({ correct: true, primaryElement: "framing", votes: null });

    const row = await env.DB.prepare("SELECT * FROM responses").first();
    expect(row).toMatchObject({ photo_id: "a", choice: "framing", correct: 1, response_ms: 1234, is_first: 1 });
  });

  it("says what else is in the photo, but only after answering, and at most two things", async () => {
    await addPhoto("busy", { others: ["light", "layering", "pattern"] });
    const date = await useOnDay("busy", 1);
    expect(await (await api(`/api/days/${date}`)).text()).not.toMatch(/light|layering|pattern/);

    const response = await api("/api/responses", { body: { ...answer, photoId: "busy" } });
    expect((await response.json<Reveal>()).alsoHere).toEqual(["light", "layering"]);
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

  it("rejects drafts, waiting photos, unknown photos, junk and oversized bodies", async () => {
    await addPhoto("draft", { status: "draft" });
    await addPhoto("waiting");
    expect((await api("/api/responses", { body: { ...answer, photoId: "waiting" } })).status).toBe(404);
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

describe("GET /photos", () => {
  it("serves an image from the bucket, and lets browsers keep it", async () => {
    await env.IMAGES.put("a-800.webp", "pixels");
    const response = await api("/photos/a-800.webp");
    expect(await response.text()).toBe("pixels");
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toContain("immutable");
  });

  it("answers 404 for an image that isn't there", async () => {
    expect((await api("/photos/nope-800.webp")).status).toBe(404);
  });
});

describe("POST /api/flags", () => {
  const count = async () => env.DB.prepare("SELECT COUNT(*) AS n FROM flags").first<number>("n");

  it("saves one flag per person, only after they answered", async () => {
    const stranger = await api("/api/flags", { body: { photoId: "a" } });
    expect(stranger.status).toBe(400);
    expect(await count()).toBe(0);

    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    expect((await api("/api/flags", { body: { photoId: "a" }, cookie })).status).toBe(204);
    expect((await api("/api/flags", { body: { photoId: "a" }, cookie })).status).toBe(204);
    expect(await count()).toBe(1);
  });

  it("refuses photos that weren't answered, and nonsense", async () => {
    const cookie = cookieFrom(await api("/api/responses", { body: answer }));
    for (const body of [{ photoId: "b" }, { photoId: 5 }, {}, null]) {
      expect((await api("/api/flags", { body, cookie })).status).toBe(400);
    }
    expect(await count()).toBe(0);
  });
});
