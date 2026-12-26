import { describe, expect, it } from "vitest";
import { ELEMENTS } from "../shared/elements.ts";
import { pickChoices } from "../shared/choices.ts";

const photoIds = Array.from({ length: 200 }, (_, index) => `photo-${index}`);

describe("the 4 choices", () => {
  it("always has 4 different choices including the right answer", () => {
    for (const id of photoIds) {
      const choices = pickChoices(id, "framing", []);
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain("framing");
    }
  });

  it("never offers another element that is also in the photo", () => {
    // Try every pair of "also present" elements for every primary element.
    for (const primary of ELEMENTS) {
      for (const first of ELEMENTS) {
        for (const second of ELEMENTS) {
          const others = [...new Set([first, second])].filter((element) => element !== primary);
          const choices = pickChoices("photo-1", primary, others);
          expect(choices).toHaveLength(4);
          expect(choices.filter((choice) => others.includes(choice))).toEqual([]);
        }
      }
    }
  });

  it("still finds 3 distractors when 6 other elements are present", () => {
    const others = ELEMENTS.filter((element) => element !== "light").slice(0, 6);
    expect(pickChoices("photo-1", "light", others)).toHaveLength(4);
  });

  it("gives a photo the same choices every time", () => {
    expect(pickChoices("photo-1", "light", [])).toEqual(pickChoices("photo-1", "light", []));
  });

  it("uses every distractor about equally often", () => {
    for (const element of ELEMENTS.filter((candidate) => candidate !== "light")) {
      const uses = photoIds.filter((id) => pickChoices(id, "light", []).includes(element)).length;
      expect(uses).toBeGreaterThan(35); // 200 photos x 3 distractors / 9 elements = 67 on average
      expect(uses).toBeLessThan(105);
    }
  });
});
