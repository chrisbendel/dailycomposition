import type { Element } from "./elements.ts";

/** A spot on the photo as [x, y]. Both are percentages, 0 to 100, from the top left. */
export type Point = [x: number, y: number];

/** The shapes an overlay can be made of. */
export type Shape =
  | { type: "thirds" }
  | { type: "line"; points: Point[] }
  | { type: "area"; points: Point[] }
  | { type: "ellipse"; center: Point; radius: Point }
  | { type: "point"; at: Point };

export type Overlay = Shape[];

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
  overlay: Overlay;
  status: "draft" | "approved";
};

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
  tapX: number;
  tapY: number;
  choice: Element;
  responseMs: number;
};

export type Votes = {
  total: number;
  counts: { element: Element; votes: number }[];
};

/** What the browser gets back after answering. */
export type Reveal = {
  tapX: number;
  tapY: number;
  choice: Element;
  correct: boolean;
  primaryElement: Element;
  otherElements: Element[];
  explanation: string;
  fieldCue: string;
  overlay: Overlay;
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
  /** Set when this player already answered today. */
  reveal: Reveal | null;
};

export type PracticeResponse = { question: Question };
