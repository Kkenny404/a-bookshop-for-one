import assert from "node:assert/strict";
import test from "node:test";
import { validateCoverImage, validateVisionExtraction } from "./validation.js";

test("rejects unsupported or oversized cover images", () => {
  assert.equal(validateCoverImage({ type: "image/gif", size: 100 }).ok, false);
  assert.equal(validateCoverImage({ type: "image/png", size: 9 * 1024 * 1024 }).ok, false);
  assert.equal(validateCoverImage({ type: "image/jpeg", size: 1024 }).ok, true);
});

test("sanitizes untrusted vision output", () => {
  assert.deepEqual(validateVisionExtraction(null), {
    title: "", author: "", publisher: "", language: "", formatHint: "", confidence: 0,
  });
  const value = validateVisionExtraction({ title: "  Book  ", confidence: 8, isbn: "invented" });
  assert.equal(value.title, "Book");
  assert.equal(value.confidence, 1);
  assert.equal("isbn" in value, false);
});

