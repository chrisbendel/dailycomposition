/** The composition elements, in the order they are always listed. */
export const ELEMENTS = [
  "rule-of-thirds",
  "leading-lines",
  "symmetry",
  "framing",
  "negative-space",
  "pattern",
  "diagonals",
  "layering",
  "fill-the-frame",
  "light",
] as const;

export type Element = (typeof ELEMENTS)[number];

export const ELEMENT_LABELS: Record<Element, string> = {
  "rule-of-thirds": "Rule of thirds",
  "leading-lines": "Leading lines",
  symmetry: "Symmetry",
  framing: "Framing",
  "negative-space": "Negative space",
  pattern: "Pattern",
  diagonals: "Diagonals",
  layering: "Layers and depth",
  "fill-the-frame": "Fill the frame",
  light: "Light and contrast",
};

export function isElement(value: unknown): value is Element {
  return ELEMENTS.includes(value as Element);
}
