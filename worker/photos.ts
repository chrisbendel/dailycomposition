import type { Element } from "../shared/elements.ts";
import type { Overlay, Question } from "../shared/types.ts";
import { pickChoices } from "./choices.ts";

/** A row in the photos table, exactly as D1 returns it. */
export type PhotoRow = {
  id: string;
  file: string;
  width: number;
  height: number;
  title: string;
  creator: string;
  source_url: string;
  license: string;
  license_url: string;
  alt_text: string;
  primary_element: Element;
  other_elements: string;
  explanation: string;
  field_cue: string;
  overlay: string;
  status: string;
};

export function getApprovedPhoto(db: D1Database, photoId: string): Promise<PhotoRow | null> {
  return db
    .prepare("SELECT * FROM photos WHERE id = ? AND status = 'approved'")
    .bind(photoId)
    .first<PhotoRow>();
}

export function getOtherElements(photo: PhotoRow): Element[] {
  return JSON.parse(photo.other_elements);
}

export function getOverlay(photo: PhotoRow): Overlay {
  return JSON.parse(photo.overlay);
}

export function getChoices(photo: PhotoRow): Element[] {
  return pickChoices(photo.id, photo.primary_element, getOtherElements(photo));
}

/** The safe-to-send version of a photo: nothing in here gives away the answer. */
export function toQuestion(photo: PhotoRow): Question {
  return {
    photoId: photo.id,
    file: photo.file,
    width: photo.width,
    height: photo.height,
    altText: photo.alt_text,
    choices: getChoices(photo),
  };
}
