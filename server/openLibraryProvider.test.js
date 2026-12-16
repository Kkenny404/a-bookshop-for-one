import assert from "node:assert/strict";
import test from "node:test";
import { normalizeOpenLibraryDocument, openLibraryCoverUrl } from "./openLibraryProvider.js";

test("normalizes work and best matching edition fields", () => {
  const candidate = normalizeOpenLibraryDocument({
    key: "/works/OL1W", title: "Big Magic", author_name: ["Elizabeth Gilbert"], cover_i: 12,
    first_publish_year: 2015,
    editions: { docs: [{ key: "/books/OL2M", publisher: ["Bloomsbury"], publish_date: ["2016"], language: ["eng"], isbn: ["123"], cover_i: [34] }] },
  });
  assert.equal(candidate.editionId, "OL2M");
  assert.equal(candidate.coverId, 34);
  assert.equal(candidate.publisher, "Bloomsbury");
});

test("cover URL accepts only a numeric cover id and known size", () => {
  assert.equal(openLibraryCoverUrl("123", "L"), "https://covers.openlibrary.org/b/id/123-L.jpg?default=false");
  assert.throws(() => openLibraryCoverUrl("bad"));
});

