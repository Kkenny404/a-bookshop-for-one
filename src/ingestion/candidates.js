function clean(value) {
  return String(value || "").trim();
}

function canonical(value) {
  return clean(value).toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function normalizeMetadataCandidate(value, source = "unknown") {
  if (!value || typeof value !== "object") return null;
  const title = clean(value.title);
  if (!title) return null;
  return {
    source,
    sourceId: clean(value.sourceId || value.id),
    title: title.slice(0, 240),
    author: clean(value.author || value.maker).slice(0, 180),
    publisher: clean(value.publisher).slice(0, 180),
    language: clean(value.language).slice(0, 80),
    formatHint: clean(value.formatHint || value.bindingStyle).slice(0, 120),
    description: clean(value.description).slice(0, 1000),
    workId: clean(value.workId),
    editionId: clean(value.editionId),
    publishDate: clean(value.publishDate),
    firstPublishYear: Number.isFinite(Number(value.firstPublishYear)) ? Number(value.firstPublishYear) : null,
    isbn: clean(value.isbn),
    coverId: Number.isFinite(Number(value.coverId)) ? Number(value.coverId) : null,
    coverUrl: clean(value.coverUrl),
    providerUrl: clean(value.providerUrl),
  };
}

function tokenScore(query, value) {
  const queryTokens = new Set(canonical(query).split(" ").filter(Boolean));
  const valueTokens = new Set(canonical(value).split(" ").filter(Boolean));
  if (!queryTokens.size || !valueTokens.size) return 0;
  let overlap = 0;
  queryTokens.forEach((token) => valueTokens.has(token) && (overlap += 1));
  return overlap / Math.max(queryTokens.size, valueTokens.size);
}

export function rankCandidates(candidates, query, limit = 5) {
  const seen = new Set();
  return candidates
    .map((candidate) => normalizeMetadataCandidate(candidate, candidate.source))
    .filter(Boolean)
    .filter((candidate) => {
      const key = `${canonical(candidate.title)}|${canonical(candidate.author)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((candidate) => ({
      ...candidate,
      score: tokenScore(query.title, candidate.title) * 0.75 + tokenScore(query.author, candidate.author) * 0.25,
    }))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit);
}
