import { describe, expect, it } from "vitest";
import { findLimits, simplify, toGray, type GrayPicture } from "../src/lessons/tones.ts";

/** 120 x 60 pixels: a dark, a gray and a light stripe next to each other, with a small speck in the dark one. */
function stripes(): GrayPicture {
  const width = 120;
  const height = 60;
  const pixels = new Uint8ClampedArray(width * height);
  for (let index = 0; index < pixels.length; index++) {
    const x = index % width;
    pixels[index] = x < 40 ? 30 : x < 80 ? 110 : 200;
  }
  pixels[30 * width + 20] = 255;
  return { width, height, pixels };
}

describe("reducing a photo to three tones", () => {
  it("gives each of three clear shapes its own tone, and drops small details", () => {
    const picture = stripes();
    const { pixels } = simplify(picture, findLimits(picture), 1);
    const middleRow = [20, 60, 100].map((x) => pixels[30 * picture.width + x]);
    expect(new Set(pixels).size).toBe(3);
    expect(middleRow).toEqual([...new Set(pixels)].sort((a, b) => a - b)); // the speck at x = 20 is gone too
  });

  it("changes nothing at 0", () => {
    const picture = stripes();
    expect(simplify(picture, findLimits(picture), 0).pixels).toEqual(picture.pixels);
  });

  it("can handle a photo that is one flat gray", () => {
    const flat: GrayPicture = { width: 10, height: 10, pixels: new Uint8ClampedArray(100).fill(128) };
    expect(new Set(simplify(flat, findLimits(flat), 1).pixels).size).toBe(1);
  });

  it("reads white as white and black as black", () => {
    const data = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    expect([...toGray({ width: 2, height: 1, data }).pixels]).toEqual([255, 0]);
  });
});
