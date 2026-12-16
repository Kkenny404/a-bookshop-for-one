import assert from "node:assert/strict";
import test from "node:test";
import { bookRepository } from "./bookRepository.js";

test("repository rejects records that were not explicitly confirmed", async () => {
  globalThis.localStorage = {
    getItem: () => null,
    setItem: () => assert.fail("unconfirmed records must never be written"),
  };
  await assert.rejects(
    () => bookRepository.saveConfirmedBook({ title: "Unconfirmed", ingestion: { confirmation: { status: "suggested" } } }),
    /must be confirmed/
  );
});

