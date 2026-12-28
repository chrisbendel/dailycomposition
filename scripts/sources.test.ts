import assert from "node:assert/strict";
import { test } from "node:test";
import { readLicense, readName } from "./sources.ts";

test("only takes CC0 and plain CC BY", () => {
  assert.equal(readLicense("http://creativecommons.org/publicdomain/zero/1.0/deed.en")?.license, "CC0 1.0");
  assert.deepEqual(readLicense("https://creativecommons.org/licenses/by/4.0"), {
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  });
  for (const kind of ["by-sa/4.0", "by-nc/4.0", "by-nd/4.0", "by/3.0/de"]) {
    assert.equal(readLicense(`https://creativecommons.org/licenses/${kind}/`), null, kind);
  }
  assert.equal(readLicense(undefined), null);
});

test("finds the name in a piece of web page", () => {
  assert.equal(readName('<bdi><a href="https://example.com" title="x">Dorothea Lange</a></bdi>'), "Dorothea Lange");
  assert.equal(readName("Smith &amp; Sons"), "Smith & Sons");
  assert.equal(readName('Unknown author<span style="display: none;">Unknown author</span>'), "Unknown");
  assert.equal(readName(""), "Unknown");
});
