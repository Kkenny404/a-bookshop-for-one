const SEARCH_FIELDS = [
  "key", "title", "author_name", "first_publish_year", "cover_i",
  "editions", "editions.key", "editions.title", "editions.publisher",
  "editions.publish_date", "editions.language", "editions.isbn", "editions.cover_i",
].join(",");

function first(value) {
  return Array.isArray(value) ? value[0] : value;
}

export function normalizeOpenLibraryDocument(document) {
  const edition = document?.editions?.docs?.[0] || {};
  const coverId = first(edition.cover_i) || document.cover_i || null;
  const workId = String(document.key || "").replace("/works/", "");
  const editionId = String(edition.key || "").replace("/books/", "");
  if (!document?.title) return null;
  return {
    source: "open-library",
    sourceId: editionId || workId,
    workId,
    editionId,
    title: edition.title || document.title,
    author: first(document.author_name) || "",
    publisher: first(edition.publisher) || "",
    language: first(edition.language) || "",
    formatHint: "",
    publishDate: first(edition.publish_date) || "",
    firstPublishYear: document.first_publish_year || null,
    isbn: first(edition.isbn) || "",
    coverId,
    coverUrl: coverId ? `/api/open-library-cover?id=${encodeURIComponent(coverId)}&size=M` : "",
    providerUrl: editionId
      ? `https://openlibrary.org/books/${editionId}`
      : workId ? `https://openlibrary.org/works/${workId}` : "",
  };
}

export async function searchOpenLibrary({ title, author, publisher, fetchImpl = fetch }) {
  const parameters = new URLSearchParams({
    title: String(title || "").slice(0, 240),
    fields: SEARCH_FIELDS,
    limit: "6",
  });
  if (author) parameters.set("author", String(author).slice(0, 180));
  if (publisher) parameters.set("publisher", String(publisher).slice(0, 180));
  const response = await fetchImpl(`https://openlibrary.org/search.json?${parameters}`, {
    headers: { "User-Agent": "SpatialShelf/0.1 (book metadata lookup)" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Open Library search failed (${response.status}).`);
  const payload = await response.json();
  return (payload.docs || []).map(normalizeOpenLibraryDocument).filter(Boolean);
}

export function openLibraryCoverUrl(coverId, size = "M") {
  const safeId = String(coverId || "").replace(/[^0-9]/g, "");
  const safeSize = ["S", "M", "L"].includes(size) ? size : "M";
  if (!safeId) throw new Error("A valid Open Library cover ID is required.");
  return `https://covers.openlibrary.org/b/id/${safeId}-${safeSize}.jpg?default=false`;
}

