import type { Element } from "./elements.ts";

/** A spot on the photo as [x, y]. Both are percentages, 0 to 100, from the top left. */
export type Point = [x: number, y: number];

export type Tone = "dark" | "mid" | "light";

/** One flat shape in a sketch: an outline of points, or an ellipse. */
export type Mass = { tone: Tone; points: Point[] } | { tone: Tone; center: Point; radius: Point };

/**
 * The photo reduced to what holds it together. This is the solution people see.
 * - base: the tone of everything that isn't a shape
 * - masses: a few big flat shapes, drawn in order, later ones on top
 * - lines: the main lines your eye follows
 */
export type Sketch = { base: Tone; masses: Mass[]; lines: Point[][] };

/** Rejected photos keep their file, so nobody suggests them again. */
export type PhotoStatus = "draft" | "approved" | "rejected";

/** One file in catalog/photos/. */
export type CatalogPhoto = {
  id: string;
  file: string;
  width: number;
  height: number;
  title: string;
  creator: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  altText: string;
  primaryElement: Element;
  otherElements: Element[];
  explanation: string;
  fieldCue: string;
  sketch: Sketch;
  /** Something to check before approving. Only shown on the review page. */
  reviewNote?: string;
  status: PhotoStatus;
};

/** What the review page can change about a photo. */
export type ReviewChange = Pick<
  CatalogPhoto,
  "altText" | "primaryElement" | "otherElements" | "explanation" | "fieldCue" | "status"
>;

/** What the browser gets before answering. It must not contain the answer. */
export type Question = {
  photoId: string;
  file: string;
  width: number;
  height: number;
  altText: string;
  choices: Element[];
};

/** What the browser sends when the player picks an element. */
export type Answer = {
  photoId: string;
  choice: Element;
  responseMs: number;
};

export type Votes = {
  total: number;
  counts: { element: Element; votes: number }[];
};

/** What the browser gets back after answering. */
export type Reveal = {
  choice: Element;
  correct: boolean;
  primaryElement: Element;
  otherElements: Element[];
  explanation: string;
  fieldCue: string;
  sketch: Sketch;
  /** null until enough people have answered. */
  votes: Votes | null;
  credit: {
    title: string;
    creator: string;
    sourceUrl: string;
    license: string;
    licenseUrl: string;
  };
};

export type DailyResponse = {
  date: string;
  question: Question;
  /** Set when this player already answered. */
  reveal: Reveal | null;
};

/** One photo on the "Past days" page. */
export type PastDay = {
  date: string;
  file: string;
  width: number;
  height: number;
  /** Whether this player already answered it. */
  answered: boolean;
};

export type PastDaysResponse = { days: PastDay[] };

export type PracticeResponse = { question: Question };
