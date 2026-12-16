import { rankCandidates } from "./candidates.js";
import { bookMetadataProvider } from "./bookMetadataProvider.js";
import { validateIngestionInput } from "./validation.js";
import { visionIngestionService } from "./visionService.js";
import { storeOriginalCoverImage } from "./imageAssetStore.js";

function likelyTitleFromText(text) {
  const value = String(text || "").trim();
  if (!value) return "";
  if (value.length <= 120 && !/[.!?]\s/.test(value)) return value;
  return "";
}

export function createBookIngestionService({ vision = visionIngestionService, metadata = bookMetadataProvider, storeImage = storeOriginalCoverImage } = {}) {
  return {
    async analyze({ image, text, onProgress = () => {} }) {
      const validation = validateIngestionInput({ image, text });
      if (!validation.ok) throw new Error(validation.error);

      onProgress(image ? "preparing" : "searching");
      const imageAssetPromise = image ? storeImage(image) : Promise.resolve(null);
      const extraction = image
        ? await vision.extractSingleBook({ image })
        : { title: likelyTitleFromText(text), author: "", publisher: "", language: "", formatHint: "", confidence: 0 };
      onProgress("identified", extraction);
      const fallbackTitle = extraction.title || likelyTitleFromText(text);
      const query = { title: fallbackTitle, author: extraction.author, publisher: extraction.publisher };
      onProgress("matching", extraction);
      const externalCandidates = await metadata.search(query);
      const suggestion = fallbackTitle
        ? [{ ...extraction, title: fallbackTitle, source: image ? "vision-suggestion" : "user-input" }]
        : [];

      return {
        extraction,
        candidates: rankCandidates([...externalCandidates, ...suggestion], query),
        imageAsset: await imageAssetPromise,
      };
    },
  };
}

export const bookIngestionService = createBookIngestionService();
