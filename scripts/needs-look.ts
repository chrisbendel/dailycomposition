import type { CatalogPhoto } from "../shared/types.ts";

/** A flag, or someone's first answer. Only answers have a choice. */
export type Row = { photo_id: string; created_at: string; choice?: string };

const MIN_FLAGS = 3;
const MIN_ANSWERS = 10; // with fewer, one or two people decide

/** Says in one line why a photo needs another look, or null if it doesn't. Never says the answer. */
export function needsLook(photo: Pick<CatalogPhoto, "id" | "primaryElement" | "checkedOn">, flags: Row[], answers: Row[]): string | null {
  // What came in on the day of the check itself counts as old.
  const isNew = (row: Row) => row.photo_id === photo.id && row.created_at.slice(0, 10) > (photo.checkedOn ?? "");
  const flagged = flags.filter(isNew).length;
  const answered = answers.filter(isNew);
  const others = answered.filter((row) => row.choice !== photo.primaryElement).length;

  const unclear = answered.length >= MIN_ANSWERS && others > answered.length / 2;
  if (flagged < MIN_FLAGS && !unclear) return null;
  return `  ${photo.id}: ${flagged} flags, ${others} of ${answered.length} people picked something else`;
}
