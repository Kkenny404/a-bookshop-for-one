import assert from "node:assert/strict";
import test from "node:test";
import { rankCandidates } from "./candidates.js";

test("normalizes, deduplicates, and ranks candidates", () => {
  const ranked = rankCandidates([
    { title: "Selected Poems", author: "Emily Dickinson", source: "a" },
    { title: "Selected Poems", maker: "Emily Dickinson", source: "b" },
    { title: "Other Poems", author: "Someone", source: "a" },
  ], { title: "Selected Poems", author: "Emily Dickinson" });
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].title, "Selected Poems");
});

