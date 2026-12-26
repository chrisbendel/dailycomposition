import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { fingerprint, likeness, LOOK_CLOSER, SAME_PHOTO } from "./alike.ts";

/** A made-up picture: a few big shapes, different for every seed. */
function picture(seed: number): Promise<Buffer> {
  const shapes = Array.from({ length: 6 }, (_, index) => {
    const value = (step: number) => Math.abs(Math.sin(seed * 12.9 + index * 78.2 + step * 37.7) * 43758.5) % 1;
    const gray = Math.round(value(1) * 255);
    return `<circle cx="${value(2) * 600}" cy="${value(3) * 400}" r="${40 + value(4) * 120}" fill="rgb(${gray},${gray},${gray})"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#777"/>${shapes.join("")}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

const original = await picture(1);
const compare = async (other: Buffer) => likeness(await fingerprint(original), await fingerprint(other));

const copies: Record<string, () => Promise<Buffer>> = {
  "a smaller, compressed copy": () => sharp(original).resize(300).jpeg({ quality: 40 }).toBuffer(),
  "a tinted, darker copy": () => sharp(original).linear(0.7, 5).tint("#c9a06a").png().toBuffer(),
  "a mirrored copy": () => sharp(original).flop().png().toBuffer(),
  "a cropped copy": () => sharp(original).extract({ left: 60, top: 20, width: 460, height: 320 }).png().toBuffer(),
};
for (const [name, make] of Object.entries(copies)) {
  test(`recognizes ${name}`, async () => assert.ok((await compare(await make())) >= SAME_PHOTO));
}

test("tells different pictures apart", async () => {
  for (const seed of [2, 3, 4, 5]) assert.ok((await compare(await picture(seed))) < LOOK_CLOSER);
});
