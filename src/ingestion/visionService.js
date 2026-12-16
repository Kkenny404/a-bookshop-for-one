import { validateVisionExtraction } from "./validation.js";
import { prepareAnalysisImage } from "./imageAnalysis.js";

const CACHE_PREFIX = "spatial-shelf:book-clues:v1:";

function fileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the selected cover image."));
    reader.readAsDataURL(file);
  });
}

export const serverVisionAdapter = {
  async extractSingleBook({ image }) {
    const imageDataUrl = await fileAsDataUrl(image);
    const response = await fetch("/api/book-clues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageDataUrl }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Book cover extraction failed.");
    return payload.clues;
  },
};

export function createVisionIngestionService(adapter = serverVisionAdapter) {
  return {
    async extractSingleBook({ image }) {
      const analysis = await prepareAnalysisImage(image);
      const cacheKey = `${CACHE_PREFIX}${analysis.hash}`;
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (cached) return { ...validateVisionExtraction(cached), cache: { hit: true, imageHash: analysis.hash } };
      } catch {
        // A corrupt cache entry should never block ingestion.
      }
      const raw = await adapter.extractSingleBook({ image: analysis.blob });
      const extraction = validateVisionExtraction(raw);
      localStorage.setItem(cacheKey, JSON.stringify(extraction));
      return { ...extraction, cache: { hit: false, imageHash: analysis.hash } };
    },
  };
}

export const visionIngestionService = createVisionIngestionService();
