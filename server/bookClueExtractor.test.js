import assert from "node:assert/strict";
import test from "node:test";
import { extractBookCluesWithOpenAI, parseOpenAIBookClues } from "./bookClueExtractor.js";

test("parses structured Responses API output", () => {
  const value = parseOpenAIBookClues({ output: [{ content: [{ type: "output_text", text: "{\"title\":\"Dune\"}" }] }] });
  assert.equal(value.title, "Dune");
});

test("reports incomplete responses instead of hiding their state", () => {
  assert.throws(
    () => parseOpenAIBookClues({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [] }),
    /incomplete \(max_output_tokens\)/
  );
});

test("sends an image to the configured model without exposing credentials in output", async () => {
  let request;
  const fetchImpl = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ output: [{ content: [{ type: "output_text", text: "{\"title\":\"Dune\"}" }] }] }) };
  };
  await extractBookCluesWithOpenAI({ imageDataUrl: "data:image/png;base64,AA==", apiKey: "secret", model: "gpt-test", fetchImpl });
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, "gpt-test");
  assert.equal(body.input[0].content[1].type, "input_image");
  assert.equal(request.options.headers.Authorization, "Bearer secret");
});

test("retries one transient network failure", async () => {
  let attempts = 0;
  const fetchImpl = async () => {
    attempts += 1;
    if (attempts === 1) throw new TypeError("fetch failed");
    return { ok: true, json: async () => ({ output: [{ content: [{ type: "output_text", text: "{\"title\":\"On Longing\"}" }] }] }) };
  };
  const result = await extractBookCluesWithOpenAI({ imageDataUrl: "data:image/png;base64,AA==", apiKey: "secret", model: "gpt-test", fetchImpl });
  assert.equal(attempts, 2);
  assert.equal(result.title, "On Longing");
});
