const EXTRACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    author: { type: "string" },
    publisher: { type: "string" },
    language: { type: "string" },
    formatHint: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["title", "author", "publisher", "language", "formatHint", "confidence"],
};

function outputText(response) {
  if (typeof response?.output_text === "string" && response.output_text) return response.output_text;
  for (const item of response?.output || []) {
    for (const content of item?.content || []) {
      if (content?.type === "output_text" && typeof content.text === "string") return content.text;
    }
  }
  return "";
}

export function parseOpenAIBookClues(response) {
  const text = outputText(response);
  if (!text) {
    const refusal = response?.output
      ?.flatMap((item) => item?.content || [])
      .find((content) => content?.type === "refusal")?.refusal;
    if (refusal) throw new Error(`The model declined to inspect this image: ${refusal}`);
    if (response?.status === "incomplete") {
      const reason = response?.incomplete_details?.reason || "unknown reason";
      throw new Error(`Book clue extraction was incomplete (${reason}). Please try again.`);
    }
    const outputTypes = (response?.output || []).map((item) => item?.type).filter(Boolean).join(", ");
    throw new Error(`The model response contained no book clues${outputTypes ? ` (output: ${outputTypes})` : ""}.`);
  }
  return JSON.parse(text);
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function requestOpenAI({ apiKey, body, fetchImpl }) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetchImpl("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(75000),
      });
      if (response.ok || response.status < 500) return response;
      lastError = new Error(`OpenAI temporarily returned ${response.status}.`);
    } catch (error) {
      lastError = error;
    }
    if (attempt === 0) await wait(650);
  }
  const message = lastError?.name === "TimeoutError"
    ? "Book cover recognition timed out. Please try again."
    : "Could not reach the book recognition service. Please try again.";
  throw new Error(message, { cause: lastError });
}

export async function extractBookCluesWithOpenAI({ imageDataUrl, apiKey, model, fetchImpl = fetch }) {
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured.");
  if (!model) throw new Error("OPENAI_BOOK_VISION_MODEL is not configured.");
  const response = await requestOpenAI({
    apiKey,
    fetchImpl,
    body: {
      model,
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: "Inspect this single book cover. Extract only visible or reasonably inferable clues. Use empty strings when unknown. Never invent ISBN, dimensions, page count, or an exact edition. Confidence describes the overall identification confidence.",
          },
          { type: "input_image", image_url: imageDataUrl, detail: "high" },
        ],
      }],
      text: {
        format: {
          type: "json_schema",
          name: "book_cover_clues",
          strict: true,
          schema: EXTRACTION_SCHEMA,
        },
      },
      max_output_tokens: 1600,
    },
  });
  const payload = await response.json();
  if (!response.ok) {
    const message = payload?.error?.message || `OpenAI request failed (${response.status}).`;
    throw new Error(message);
  }
  return parseOpenAIBookClues(payload);
}
