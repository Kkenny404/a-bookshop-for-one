import assert from "node:assert/strict";
import test from "node:test";
import { mapConfirmedCandidateToBook } from "./mapConfirmedBook.js";

test("keeps facts, personal text, and AI extraction separate", () => {
  globalThis.crypto ||= { randomUUID: () => "12345678-1234-1234-1234-123456789abc" };
  const note = "This was my favourite book in high school.";
  const book = mapConfirmedCandidateToBook({
    candidate: { title: "Selected Poems", author: "Emily Dickinson", publisher: "Example Press" },
    originalText: note,
    imageAsset: { id: "asset-1" },
    extraction: { title: "Selected Poems", confidence: 0.8 },
  });
  assert.equal(book.personalContent.originalText, note);
  assert.equal(book.factualMetadata.publisher, "Example Press");
  assert.equal(book.ingestion.aiExtraction.confidence, 0.8);
  assert.equal(book.ingestion.confirmation.status, "confirmed");
  assert.equal(book.renderType, "book");
  assert.equal(book.canonicalCover.assetId, "asset-1");
  assert.equal(book.assets[0].source.type, "user_upload");
});
