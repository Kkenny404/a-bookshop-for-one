import assert from "node:assert/strict";
import test from "node:test";
import { createLocalBookMetadataProvider } from "./bookMetadataProvider.js";

test("local metadata search ignores common short words", async () => {
  const provider = createLocalBookMetadataProvider([
    { id: "origin", title: "On the Origin of Species", maker: "Charles Darwin" },
    { id: "room", title: "A Room of One's Own", maker: "Virginia Woolf" },
  ]);
  assert.deepEqual(await provider.search({ title: "On Longing", author: "" }), []);
});

test("local metadata search still finds a complete title", async () => {
  const provider = createLocalBookMetadataProvider([
    { id: "poems", title: "Selected Poems", maker: "Emily Dickinson" },
  ]);
  const matches = await provider.search({ title: "Selected Poems", author: "Emily Dickinson" });
  assert.equal(matches.length, 1);
});

