import type { Element } from "./elements.ts";

/** Rejected photos keep their file, so nobody suggests them again. */
export type PhotoStatus = "draft" | "approved" | "rejected";

/** One file in catalog/photos/. */
export type CatalogPhoto = {
  id: string;
  file: string;
  /** The original image, so `npm run catalog:images` can make our sizes from it. */
  imageUrl: string;
  /** The part of the original to keep, in its pixels. Only to cut the paper margin off a scan. */
  crop?: { left: number; top: number; width: number; height: number };
  width: number;
  height: number;
  title: string;
  creator: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  /** Where the license was confirmed, if the source page alone doesn't settle it. */
  licenseProof?: string;
  altText: string;
  primaryElement: Element;
  /** What else may be in the photo, strongest first. Never one of the choices. */
  otherElements: Element[];
  explanation: string;
  fieldCue: string;
  /** A question only Chris can answer, like an unclear license. Must not give away the answer. */
  reviewNote?: string;
  /** The day someone last looked at the flags of this photo, like "2027-01-05". Older ones don't count. */
  checkedOn?: string;
  status: PhotoStatus;
};

/** One file in catalog/lesson-photos/. The text around it is in the lesson itself. */
export type LessonPhoto = Pick<
  CatalogPhoto,
  | "id" | "file" | "imageUrl" | "crop" | "width" | "height"
  | "title" | "creator" | "sourceUrl" | "license" | "licenseUrl" | "altText"
>;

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
  /** What else may be in the photo, strongest first. At most two. */
  alsoHere: Element[];
  explanation: string;
  fieldCue: string;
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

/** The thing to try from the last photo this player answered, or null before the first answer. */
export type FieldCueResponse = { fieldCue: string | null };

/** Signed in means that this player has a passkey. */
export type Account = { signedIn: boolean };
