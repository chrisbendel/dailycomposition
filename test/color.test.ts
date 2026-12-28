import { describe, expect, it } from "vitest";
import { hasColor } from "../src/components/color.ts";

type Color = [red: number, green: number, blue: number];

/** A picture with the same amount of each color. */
const picture = (...colors: Color[]) => new Uint8ClampedArray(colors.flatMap((color) => [...color, 255]));

describe("telling color photos from black and white ones", () => {
  it("sees gray as black and white", () => {
    expect(hasColor(picture([0, 0, 0], [128, 128, 128], [255, 255, 255]))).toBe(false);
  });

  it("sees an old print on brown paper as black and white", () => {
    expect(hasColor(picture([40, 30, 20], [140, 120, 100], [220, 210, 200]))).toBe(false);
  });

  it("sees a photo with different colors as color", () => {
    expect(hasColor(picture([200, 40, 40], [40, 160, 60], [120, 120, 120]))).toBe(true);
  });

  it("sees a photo that is blue all over as color", () => {
    expect(hasColor(picture([100, 120, 140], [150, 170, 190]))).toBe(true);
  });

  it("sees a brown photo with a bit of blue water as color", () => {
    const rock: Color[] = Array.from({ length: 19 }, () => [120, 105, 95]);
    expect(hasColor(picture(...rock, [90, 95, 98]))).toBe(true);
  });
});
