import { describe, expect, it } from "vitest";
import { toGray, toTwoTones, type GrayPicture } from "../src/lessons/tones.ts";

const WIDTH = 400;
const HEIGHT = 200;

/** The left half is one gray and the right half a lighter one. */
function halves(left: number, right: number): GrayPicture {
  const pixels = new Uint8ClampedArray(WIDTH * HEIGHT).map((_, index) => (index % WIDTH < WIDTH / 2 ? left : right));
  return { width: WIDTH, height: HEIGHT, pixels };
}

describe("reducing a photo to dark and light", () => {
  it("leaves two tones, with the edge where it was", () => {
    const { pixels } = toTwoTones(halves(30, 200));
    const row = [...pixels.slice(100 * WIDTH, 101 * WIDTH)];
    expect(new Set(pixels).size).toBe(2);
    expect(row.lastIndexOf(Math.min(...row))).toBe(WIDTH / 2 - 1);
  });

  it("drops small details", () => {
    const picture = halves(30, 200);
    picture.pixels[100 * WIDTH + 50] = 255;
    expect(toTwoTones(picture).pixels).toEqual(toTwoTones(halves(30, 200)).pixels);
  });

  it("fits the limit to the photo, so a dark or a pale one still gets both tones", () => {
    expect(new Set(toTwoTones(halves(10, 60)).pixels).size).toBe(2);
    expect(new Set(toTwoTones(halves(190, 240)).pixels).size).toBe(2);
  });

  it("can handle a photo that is one flat gray", () => {
    expect(new Set(toTwoTones(halves(128, 128)).pixels).size).toBe(1);
  });

  it("reads white as white and black as black", () => {
    const data = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    expect([...toGray({ width: 2, height: 1, data }).pixels]).toEqual([255, 0]);
  });
});
