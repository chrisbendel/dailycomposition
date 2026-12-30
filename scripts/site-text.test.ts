// Catches the slips in WRITING.md that a computer can see. Whether it sounds right is still up to people.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.join(import.meta.dirname, "..");
const files = globSync(["src/{lessons,components,pages}/**/*.tsx", "src/lessons/lessons.ts"], { cwd: root });
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");

const SLIPS: [string, RegExp][] = [
  ["an em dash", /—|&mdash;/],
  ["an exclamation mark", /[a-z]!(?=\s*(<|"|$)|\s+[A-Z])/m],
  ["a big claim", /invites? the eye|creates? a sense of/i],
  ["\"not just\"", /\b(isn't|not) (just|only) (a|an|about)\b/i],
];

test("there is text to check", () => assert.ok(files.length > 10));

for (const [name, slip] of SLIPS) {
  test(`site text has no ${name.replace(/^an? /, "")}`, () => {
    const found = files.filter((file) => slip.test(withoutComments(read(file))));
    assert.deepEqual(found, [], `Found ${name}. WRITING.md says how to do without.`);
  });
}

test("every lesson is in the list", () => {
  const list = read("src/lessons/lessons.ts");
  const lessons = files.filter((file) => /<Lesson\b/.test(read(file))).map((file) => path.basename(file, ".tsx"));
  assert.ok(lessons.length > 0);
  assert.deepEqual(lessons.filter((name) => !list.includes(`Page: ${name},`)), []);
});
