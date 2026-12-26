import { ELEMENTS, type Element } from "../shared/elements.ts";

const DISTRACTOR_COUNT = 3;

/**
 * Picks the 4 choices for a photo: the right answer plus 3 distractors.
 *
 * - An element that is also in the photo is never a distractor, because
 *   picking it would not really be wrong.
 * - The same photo always gets the same 4 choices. That keeps "how others
 *   voted" fair, and reloading the page can't reveal the answer.
 * - Choices keep the order of ELEMENTS, so their position says nothing about
 *   which one is right.
 */
export function pickChoices(photoId: string, primary: Element, others: Element[]): Element[] {
  const distractors = ELEMENTS
    .filter((element) => element !== primary && !others.includes(element))
    .sort((a, b) => hash(photoId + a) - hash(photoId + b))
    .slice(0, DISTRACTOR_COUNT);

  return ELEMENTS.filter((element) => element === primary || distractors.includes(element));
}

/** Turns text into a number that looks random but is always the same (FNV-1a plus a final mix). */
function hash(text: string): number {
  let value = 2166136261;
  for (const character of text) {
    value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  }
  value = Math.imul(value ^ (value >>> 16), 2246822507);
  return (value ^ (value >>> 13)) >>> 0;
}
