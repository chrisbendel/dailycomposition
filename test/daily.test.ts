import { createScheduledController } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { getDailyPhoto, utcDate } from "../worker/daily.ts";
import worker from "../worker/index.ts";
import { addPhoto, clearDatabase } from "./helpers.ts";

const pick = async (date: string) => (await getDailyPhoto(env.DB, date))?.id;

describe("photo of the day", () => {
  beforeEach(clearDatabase);

  it("returns nothing when no photo is approved", async () => {
    await addPhoto("draft", { status: "draft" });
    expect(await pick("2026-01-01")).toBeUndefined();
  });

  it("stays the same all day, even when more photos are approved", async () => {
    await addPhoto("a");
    expect(await pick("2026-01-01")).toBe("a");
    for (const id of ["b", "c", "d", "e"]) await addPhoto(id);
    expect(await pick("2026-01-01")).toBe("a");
  });

  it("gives everyone the same photo when requests arrive together", async () => {
    for (const id of ["a", "b", "c", "d", "e"]) await addPhoto(id);
    const picks = await Promise.all(Array.from({ length: 20 }, () => pick("2026-01-01")));
    expect(new Set(picks).size).toBe(1);
  });

  it("shows the newest photo first, and older ones on days without a new one", async () => {
    for (const id of ["photo-001", "photo-002"]) await addPhoto(id);
    expect(await pick("2026-01-01")).toBe("photo-002");
    await addPhoto("photo-003");
    expect(await pick("2026-01-02")).toBe("photo-003");
    expect(await pick("2026-01-03")).toBe("photo-001");
  });

  it("uses every photo once before repeating, then repeats the one used longest ago", async () => {
    for (const id of ["a", "b", "c"]) await addPhoto(id);
    const days = [];
    for (const day of ["01", "02", "03", "04", "05", "06"]) days.push(await pick(`2026-01-${day}`));
    expect(days).toEqual(["c", "b", "a", "c", "b", "a"]);
  });

  it("replaces today's photo if it stops being approved", async () => {
    await addPhoto("a");
    await pick("2026-01-01");
    await addPhoto("b");
    await env.DB.exec("UPDATE photos SET status = 'draft' WHERE id = 'a'");
    expect(await pick("2026-01-01")).toBe("b");
  });

  it("picks a photo on schedule, so days add up without visitors", async () => {
    for (const id of ["a", "b"]) await addPhoto(id);
    for (const day of ["01", "02"]) {
      const controller = createScheduledController({ scheduledTime: new Date(`2026-01-${day}T00:00:00Z`) });
      await worker.scheduled(controller, env);
    }
    const { results } = await env.DB.prepare("SELECT date FROM daily_photos ORDER BY date").all();
    expect(results).toEqual([{ date: "2026-01-01" }, { date: "2026-01-02" }]);
  });

  it("changes at midnight UTC", () => {
    expect(utcDate(new Date("2026-01-01T23:59:59Z"))).toBe("2026-01-01");
    expect(utcDate(new Date("2026-01-02T00:00:00Z"))).toBe("2026-01-02");
  });
});
