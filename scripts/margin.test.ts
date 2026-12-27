import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { cutMargin } from "./margin.ts";

const big = { width: 2000, height: 1600 }; // twice the preview

/** A dark picture somewhere on light paper of 1000 x 800. */
function onPaper(left: number, top: number, width: number, height: number): Promise<Buffer> {
  const dark = { create: { width, height, channels: 3 as const, background: "#333" } };
  return sharp({ create: { width: 1000, height: 800, channels: 3, background: "#eee" } })
    .composite([{ input: dark, left, top }])
    .png()
    .toBuffer();
}

test("cuts a margin that goes all the way around", async () => {
  const cut = await cutMargin(await onPaper(50, 40, 900, 720), big);
  assert.deepEqual(cut.crop, { left: 128, top: 102, width: 1746, height: 1396 });
});

test("leaves an empty sky alone, and a small subject in the middle of nothing", async () => {
  assert.equal((await cutMargin(await onPaper(0, 100, 1000, 700), big)).crop, undefined);
  assert.equal((await cutMargin(await onPaper(400, 300, 200, 200), big)).crop, undefined);
});
