import assert from "node:assert/strict";
import { test } from "node:test";
import { needsLook, type Row } from "./needs-look.ts";

const photo = { id: "photo-001", primaryElement: "framing" as const };
const rows = (count: number, row: Partial<Row> = {}): Row[] =>
  Array.from({ length: count }, () => ({ photo_id: "photo-001", created_at: "2027-01-05T10:00:00.000Z", ...row }));

test("three flags are enough, and two aren't", () => {
  assert.equal(needsLook(photo, rows(2), []), null);
  assert.match(needsLook(photo, rows(3), []) ?? "", /3 flags/);
  assert.equal(needsLook(photo, rows(3, { photo_id: "photo-002" }), []), null);
});

test("so are ten answers, if most of them are something else", () => {
  const split = (right: number, other: number) => [...rows(right, { choice: "framing" }), ...rows(other, { choice: "light" })];
  assert.equal(needsLook(photo, [], split(5, 5)), null);
  assert.equal(needsLook(photo, [], split(0, 9)), null);
  assert.match(needsLook(photo, [], split(4, 6)) ?? "", /6 of 10/);
});

test("after a check, only newer flags count", () => {
  assert.equal(needsLook({ ...photo, checkedOn: "2027-01-05" }, rows(3), []), null);
  assert.notEqual(needsLook({ ...photo, checkedOn: "2027-01-04" }, rows(3), []), null);
});
