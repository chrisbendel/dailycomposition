import type { Element } from "../shared/elements.ts";
import type { Question, Sketch } from "../shared/types.ts";
import { pickChoices } from "../shared/choices.ts";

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
  sketch: string;
  status: string;
};

/** An approved photo whose day has come. Later ones stay secret until then. */
export function getReleasedPhoto(db: D1Database, photoId: string, today: string): Promise<PhotoRow | null> {
  return db
    .prepare(
      `SELECT * FROM photos
        WHERE id = ? AND status = 'approved'
          AND id IN (SELECT photo_id FROM daily_photos WHERE date <= ?)`,
    )
    .bind(photoId, today)
    .first<PhotoRow>();
}

export function getOtherElements(photo: PhotoRow): Element[] {
  return JSON.parse(photo.other_elements);
}

export function getSketch(photo: PhotoRow): Sketch {
  return JSON.parse(photo.sketch);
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
