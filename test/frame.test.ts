import { describe, expect, it } from "vitest";
import { moveFrame, resizeFrame } from "../src/lessons/frame.ts";

const MIDDLE = { left: 0.25, top: 0.25, size: 0.5 };

describe("the frame you move over a photo", () => {
  it("moves", () => {
    expect(moveFrame(MIDDLE, 0.125, -0.125)).toEqual({ left: 0.375, top: 0.125, size: 0.5 });
  });

  it("stops at the edges of the photo", () => {
    expect(moveFrame(MIDDLE, 2, 2)).toEqual({ left: 0.5, top: 0.5, size: 0.5 });
    expect(moveFrame(MIDDLE, -2, -2)).toEqual({ left: 0, top: 0, size: 0.5 });
  });

  it("grows and shrinks around its middle", () => {
    expect(resizeFrame(MIDDLE, 0.75)).toEqual({ left: 0.125, top: 0.125, size: 0.75 });
  });

  it("stays on the photo when it grows in a corner", () => {
    expect(resizeFrame({ left: 0.5, top: 0.5, size: 0.5 }, 1)).toEqual({ left: 0, top: 0, size: 1 });
  });
});
