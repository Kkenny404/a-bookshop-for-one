import { catalogObjects } from "../data/catalog.js";
import { normalizeMetadataCandidate } from "./candidates.js";

export function createLocalBookMetadataProvider(records = catalogObjects) {
  return {
    async search({ title, author }) {
      const titleTokens = String(title || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((token) => token.length > 2);
      const authorTokens = String(author || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((token) => token.length > 2);
      if (!titleTokens.length && !authorTokens.length) return [];
      return records
        .map((record) => normalizeMetadataCandidate(record, "local-catalog"))
        .filter(Boolean)
        .filter((candidate) => {
          const candidateTitle = candidate.title.toLowerCase();
          const candidateAuthor = candidate.author.toLowerCase();
          const titleMatches = !titleTokens.length || titleTokens.every((token) => candidateTitle.includes(token));
          const authorMatches = !authorTokens.length || authorTokens.every((token) => candidateAuthor.includes(token));
          return titleMatches && authorMatches;
        });
    },
  };
}

export function createOpenLibraryBookMetadataProvider(fetchImpl = fetch) {
  return {
    async search({ title, author, publisher }) {
      if (!title) return [];
      const parameters = new URLSearchParams({ title });
      if (author) parameters.set("author", author);
      if (publisher) parameters.set("publisher", publisher);
      const response = await fetchImpl(`/api/book-metadata?${parameters}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Book metadata lookup failed.");
      return payload.candidates || [];
    },
  };
}

export function createTieredBookMetadataProvider({
  local = createLocalBookMetadataProvider(),
  external = createOpenLibraryBookMetadataProvider(),
} = {}) {
  return {
    async search(query) {
      const localCandidates = await local.search(query);
      if (localCandidates.length >= 3) return localCandidates;
      try {
        const externalCandidates = await external.search(query);
        return [...localCandidates, ...externalCandidates];
      } catch {
        return localCandidates;
      }
    },
  };
}

export const bookMetadataProvider = createTieredBookMetadataProvider();
