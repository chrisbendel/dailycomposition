import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { Account, DailyResponse } from "../shared/types.ts";
import { FakeDevice } from "./fake-device.ts";
import { addPhoto, api, clearDatabase, useOnDay } from "./helpers.ts";

const answer = (photoId: string, choice = "framing") => ({ photoId, choice, responseMs: 1000 });
const count = (table: string) => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<number>("n");

/** A browser: it keeps its cookies between requests, and forgets the ones it's told to. */
class Browser {
  static count = 0;
  readonly cookies = new Map<string, string>();
  readonly ip = `192.0.2.${++Browser.count}`; // each its own, because of the limit per address
  readonly host: string;

  constructor(host = "test.local") {
    this.host = host;
  }

  async send(path: string, body?: unknown): Promise<Response> {
    const cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    const response = await api(path, { body, cookie, ip: this.ip, host: this.host });
    for (const header of response.headers.getSetCookie()) {
      const [name, value] = header.split(";")[0].split("=");
      if (/max-age=0/i.test(header)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return response;
  }

  async challenge(action: "register" | "login"): Promise<string> {
    const response = await this.send(`/api/account/${action}/options`, {});
    return (await response.json<{ challenge: string }>()).challenge;
  }

  async register(device: FakeDevice) {
    return this.send("/api/account/register", await device.register(await this.challenge("register")));
  }

  async signIn(device: FakeDevice) {
    return this.send("/api/account/login", await device.signIn(await this.challenge("login")));
  }

  async signedIn() {
    return (await (await this.send("/api/account")).json<Account>()).signedIn;
  }

  async todaysChoice() {
    return (await (await this.send("/api/daily")).json<DailyResponse>()).reveal?.choice;
  }
}

beforeEach(async () => {
  await clearDatabase();
  await addPhoto("a");
  await useOnDay("a", 0);
  await addPhoto("b");
  await useOnDay("b", 1);
});

describe("passkeys", () => {
  it("shows an answer from the phone on the computer", async () => {
    const [phone, computer, device] = [new Browser(), new Browser(), new FakeDevice()];
    await phone.send("/api/responses", answer("a"));
    expect(await phone.signedIn()).toBe(false);
    expect((await phone.register(device)).status).toBe(200);
    expect(await phone.signedIn()).toBe(true);

    expect(await computer.todaysChoice()).toBeUndefined();
    expect((await computer.signIn(device)).status).toBe(200);
    expect(await computer.signedIn()).toBe(true);
    expect(await computer.todaysChoice()).toBe("framing");
  });

  it("works for someone who hasn't answered anything yet", async () => {
    const browser = new Browser();
    expect((await browser.register(new FakeDevice())).status).toBe(200);
    expect(await browser.signedIn()).toBe(true);
  });

  it("puts two histories together, and counts one person once", async () => {
    const [phone, computer, device] = [new Browser(), new Browser(), new FakeDevice()];
    await phone.register(device);
    const { choices } = (await (await phone.send("/api/daily")).json<DailyResponse>()).question;
    const other = choices.find((choice) => choice !== "framing")!;

    await computer.send("/api/responses", answer("a", other)); // the earliest answer to a
    await phone.send("/api/responses", answer("a"));
    await computer.send("/api/responses", answer("b"));
    for (const browser of [phone, computer]) await browser.send("/api/flags", { photoId: "a" });
    await computer.send("/api/flags", { photoId: "b" });

    expect((await computer.signIn(device)).status).toBe(200);
    const { results } = await env.DB.prepare("SELECT photo_id, choice, is_first FROM responses ORDER BY id").all();
    expect(results).toEqual([
      { photo_id: "a", choice: other, is_first: 1 },
      { photo_id: "a", choice: "framing", is_first: 0 },
      { photo_id: "b", choice: "framing", is_first: 1 },
    ]);
    expect(await count("players")).toBe(1);
    expect(await count("flags")).toBe(2);
    expect(await phone.todaysChoice()).toBe(other);
  });

  it("never mixes two accounts on a shared computer", async () => {
    const [browser, mine, theirs] = [new Browser(), new FakeDevice(), new FakeDevice()];
    await new Browser().register(theirs);
    await browser.send("/api/responses", answer("a"));
    await browser.register(mine);

    await browser.signIn(theirs);
    expect(await browser.todaysChoice()).toBeUndefined();
    await browser.signIn(mine);
    expect(await browser.todaysChoice()).toBe("framing");
  });

  it("signs out without losing anything", async () => {
    const [browser, device] = [new Browser(), new FakeDevice()];
    await browser.send("/api/responses", answer("a"));
    await browser.register(device);
    await browser.send("/api/account/logout", {});
    expect(await browser.signedIn()).toBe(false);
    expect(await browser.todaysChoice()).toBeUndefined();
    await browser.signIn(device);
    expect(await browser.todaysChoice()).toBe("framing");
  });

  it("deletes everything about me, and nothing about others", async () => {
    const [browser, device, stranger] = [new Browser(), new FakeDevice(), new Browser()];
    for (const each of [browser, stranger]) {
      await each.send("/api/responses", answer("a"));
      await each.send("/api/flags", { photoId: "a" });
    }
    await browser.register(device);
    await browser.send("/api/account/delete", {});

    expect(await count("passkeys")).toBe(0);
    for (const table of ["players", "responses", "flags"]) expect(await count(table)).toBe(1);
    expect((await browser.signIn(device)).status).toBe(400);
    expect(await stranger.todaysChoice()).toBe("framing");
  });

  it("allows one passkey per player", async () => {
    const browser = new Browser();
    await browser.register(new FakeDevice());
    expect((await browser.register(new FakeDevice())).status).toBe(409);
    expect(await count("passkeys")).toBe(1);
  });

  it("treats www as the same site", async () => {
    const [www, plain] = [new Browser("www.test.local"), new Browser()];
    const device = new FakeDevice("test.local", "https://www.test.local");
    expect((await www.register(device)).status).toBe(200);
    expect((await www.signIn(device)).status).toBe(200);
    const options = await (await plain.send("/api/account/login/options", {})).json<{ rpId: string }>();
    expect(options.rpId).toBe("test.local");
  });
});

describe("a sign-in that must fail", () => {
  it("uses a challenge twice", async () => {
    const [browser, device] = [new Browser(), new FakeDevice()];
    await browser.register(device);
    const challenge = await browser.challenge("login");
    const signed = await device.signIn(challenge);
    expect((await browser.send("/api/account/login", signed)).status).toBe(200);
    browser.cookies.set("challenge", challenge);
    expect((await browser.send("/api/account/login", signed)).status).toBe(400);
  });

  it("uses a challenge from another browser", async () => {
    const [browser, attacker, device] = [new Browser(), new Browser(), new FakeDevice()];
    await browser.register(device);
    const signed = await device.signIn(await browser.challenge("login"));
    expect((await attacker.send("/api/account/login", signed)).status).toBe(400);
    await attacker.challenge("login");
    expect((await attacker.send("/api/account/login", signed)).status).toBe(400);
    expect(await attacker.signedIn()).toBe(false);
  });

  it("uses an expired challenge", async () => {
    const [browser, device] = [new Browser(), new FakeDevice()];
    await browser.register(device);
    const signed = await device.signIn(await browser.challenge("login"));
    await env.DB.exec("UPDATE challenges SET expires_at = '2020-01-01T00:00:00.000Z'");
    expect((await browser.send("/api/account/login", signed)).status).toBe(400);
  });

  it("is signed with another key", async () => {
    const [browser, device, forger] = [new Browser(), new FakeDevice(), new FakeDevice()];
    await browser.register(device);
    await new Browser().register(forger);
    await browser.send("/api/account/logout", {});
    const signed = await forger.signIn(await browser.challenge("login"));
    const claimed = { ...signed, id: (await device.signIn("x")).id, rawId: (await device.signIn("x")).id };
    expect((await browser.send("/api/account/login", claimed)).status).toBe(400);
    expect(await browser.signedIn()).toBe(false);
  });

  it("was made for another site", async () => {
    const [browser, device] = [new Browser(), new FakeDevice("evil.example")];
    expect((await browser.register(device)).status).toBe(400);
    expect(await count("passkeys")).toBe(0);
  });

  it("is junk", async () => {
    const browser = new Browser();
    for (const action of ["register", "login"] as const) {
      for (const body of [null, 5, {}, { id: "x" }, { id: 7 }]) {
        await browser.challenge(action);
        expect((await browser.send(`/api/account/${action}`, body)).status).toBe(400);
      }
    }
  });
});
