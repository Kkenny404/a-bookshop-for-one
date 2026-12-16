import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createServer } from "node:http";
import { loadEnv } from "vite";
import { createServer as createViteServer } from "vite";
import { extractBookCluesWithOpenAI } from "./server/bookClueExtractor.js";
import { openLibraryCoverUrl, searchOpenLibrary } from "./server/openLibraryProvider.js";
import { readState, recordSignal, resetState, addPermanentBook, nextDay } from "./server/demoState.js";

const env = loadEnv("development", process.cwd(), "");
const host = "127.0.0.1";
const preferredPort = Number(env.PORT || 5173);
const runFile = promisify(execFile);
let advancingVisit = false;
const maxRequestBytes = 12 * 1024 * 1024;

const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });

function sendJson(response, status, value) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(value));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxRequestBytes) throw new Error("Request image is too large.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || host}`);
  if (requestUrl.pathname === "/api/demo/state" && request.method === "GET") {
    return sendJson(response, 200, await readState());
  }
  if (requestUrl.pathname === "/api/demo/signal" && request.method === "POST") {
    try { return sendJson(response, 200, await recordSignal(await readJson(request))); }
    catch (error) { return sendJson(response, 400, { error: error.message }); }
  }
  if (requestUrl.pathname === "/api/demo/next-day" && request.method === "POST") {
    if (advancingVisit) return sendJson(response, 409, { error: "The next visit is already being prepared." });
    advancingVisit = true;
    try {
      if (requestUrl.searchParams.get("live") === "1") {
        if (!env.OPENAI_API_KEY) return sendJson(response, 503, { error: "Live curation needs OPENAI_API_KEY on the server." });
        await runFile(process.execPath, ["scripts/curate.mjs"], {
          env: { ...process.env, OPENAI_API_KEY: env.OPENAI_API_KEY, CURATION_MODEL: env.CURATION_MODEL },
          timeout: 65000,
        });
      }
      return sendJson(response, 200, await nextDay());
    } catch (error) {
      console.error("Could not prepare the next visit:", error.message);
      const message = error.stderr?.includes("No new curation signals")
        ? "Leave a note or handle a book before trying the door again."
        : "Could not prepare the next visit. Try again.";
      return sendJson(response, 500, { error: message });
    } finally {
      advancingVisit = false;
    }
  }
  if (requestUrl.pathname === "/api/demo/permanent" && request.method === "POST") {
    try { return sendJson(response, 200, await addPermanentBook((await readJson(request)).bookId)); }
    catch (error) { return sendJson(response, 400, { error: error.message }); }
  }
  if (requestUrl.pathname === "/api/demo/reset" && request.method === "POST") {
    return sendJson(response, 200, await resetState());
  }
  if (request.method === "POST" && request.url === "/api/book-clues") {
    try {
      if (env.BOOK_CLUE_EXTRACTOR !== "openai") throw new Error("Unsupported BOOK_CLUE_EXTRACTOR provider.");
      const body = await readJson(request);
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(body.imageDataUrl || "")) {
        return sendJson(response, 400, { error: "A valid JPEG, PNG, or WebP image is required." });
      }
      const clues = await extractBookCluesWithOpenAI({
        imageDataUrl: body.imageDataUrl,
        apiKey: env.OPENAI_API_KEY,
        model: env.OPENAI_BOOK_VISION_MODEL,
      });
      return sendJson(response, 200, { clues });
    } catch (error) {
      console.error("Book clue extraction failed:", error.message);
      return sendJson(response, 502, { error: error.message || "Book clue extraction failed." });
    }
  }
  if (request.method === "GET" && requestUrl.pathname === "/api/book-metadata") {
    try {
      const candidates = await searchOpenLibrary({
        title: requestUrl.searchParams.get("title"),
        author: requestUrl.searchParams.get("author"),
        publisher: requestUrl.searchParams.get("publisher"),
      });
      return sendJson(response, 200, { candidates });
    } catch (error) {
      return sendJson(response, 502, { error: error.message || "Book metadata lookup failed." });
    }
  }
  if (request.method === "GET" && requestUrl.pathname === "/api/open-library-cover") {
    try {
      const coverResponse = await fetch(openLibraryCoverUrl(requestUrl.searchParams.get("id"), requestUrl.searchParams.get("size")), {
        signal: AbortSignal.timeout(12000),
      });
      if (!coverResponse.ok) return sendJson(response, 404, { error: "Cover not found." });
      response.writeHead(200, {
        "Content-Type": coverResponse.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, max-age=86400",
      });
      response.end(Buffer.from(await coverResponse.arrayBuffer()));
      return;
    } catch (error) {
      return sendJson(response, 502, { error: error.message || "Cover lookup failed." });
    }
  }
  vite.middlewares(request, response, () => sendJson(response, 404, { error: "Not found" }));
});

function listen(port, attemptsLeft = 10) {
  const onError = (error) => {
    server.off("error", onError);
    if (error.code === "EADDRINUSE" && attemptsLeft > 0) return listen(port + 1, attemptsLeft - 1);
    throw error;
  };
  server.once("error", onError);
  server.listen(port, host, () => {
    server.off("error", onError);
    console.log(`Spatial Shelf ready at http://${host}:${port}/`);
  });
}

listen(preferredPort);
