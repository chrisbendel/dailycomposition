import assert from "node:assert/strict";
import { test } from "node:test";
import { ELEMENTS } from "../shared/elements.ts";
import { countNeurons, decide, readTexts } from "./judge.ts";
import { spread } from "./sources.ts";

/** What the model answers for a photo that clearly shows framing. */
function answers(change: Record<string, unknown> = {}) {
  const main = { choice: "framing", probabilities: { ...Object.fromEntries(ELEMENTS.map((element) => [element, 0.02])), framing: 0.82 } };
  return {
    main0: main,
    main1: main,
    main2: main,
    ...Object.fromEntries(ELEMENTS.map((element) => [`has-${element}`, { noul: element === "framing" || element === "light" ? 0.9 : 0.1 }])),
    strength: { score: 2.4 },
    border: { noul: 0.1 },
    upsetting: { noul: 0.1 },
    ...change,
  };
}

test("a clear photo passes, and what else is in it is never a wrong choice", () => {
  const judgment = decide(answers());
  assert.deepEqual(judgment.problems, []);
  assert.equal(judgment.element, "framing");
  assert.deepEqual(judgment.otherElements, ["light"]);
});

test("an unclear, weak, framed or upsetting photo doesn't pass", () => {
  const torn = { choice: "light", probabilities: { ...answers().main0.probabilities, framing: 0.4, light: 0.5 } };
  for (const change of [{ main2: torn }, { strength: { score: 1.2 } }, { border: { noul: 0.9 } }, { upsetting: { noul: 0.9 } }]) {
    assert.notEqual(decide(answers(change)).problems.length, 0, JSON.stringify(change));
  }
});

test("texts have to be complete, short and not give the answer away", () => {
  const good = { explanation: "The arch surrounds her. It leads you to her face.", fieldCue: "shoot through a doorway.", altText: "A woman under an arch." };
  const read = (change: object) => readTexts("```json\n" + JSON.stringify({ ...good, ...change }) + "\n```", "framing");
  assert.deepEqual(read({}), good);
  assert.equal(read({ altText: "A woman framed by an arch." }), null);
  assert.equal(read({ explanation: "Only one sentence." }), null);
  assert.equal(read({ fieldCue: undefined }), null);
  assert.equal(readTexts("Sorry, I can't help with that.", "framing"), null);
});

test("counts what every model used, and never guesses", () => {
  assert.equal(countNeurons({ neurons: 32.6 }), 32.6);
  assert.equal(Math.round(countNeurons({ input_tokens: 2524 })), 55);
  assert.throws(() => countNeurons({}));
  assert.throws(() => countNeurons(undefined));
});

test("jumping through a museum's list shows every page once", () => {
  for (const total of [7, 100, 470, 1012]) {
    const pages = Math.ceil(total / 10);
    const seen = new Set(Array.from({ length: pages }, (_, page) => spread(page, total)));
    assert.equal(seen.size, pages);
    assert.equal(spread(pages, total), null);
  }
});
