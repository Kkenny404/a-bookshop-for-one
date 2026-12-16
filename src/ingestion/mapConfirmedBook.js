import { normalizeCatalogObject } from "../data/catalog.js";

function slug(value) {
  return String(value || "book")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "book";
}

export function mapConfirmedCandidateToBook({ candidate, originalText, imageAsset, coverAsset, coverSource = "user_upload", extraction }) {
  if (!candidate?.title) throw new Error("A confirmed candidate must include a title.");
  const createdAt = new Date().toISOString();
  const note = String(originalText || "");
  return normalizeCatalogObject({
    id: `${slug(candidate.title)}-${crypto.randomUUID().slice(0, 8)}`,
    objectType: "publication",
    renderType: "book",
    type: "book",
    title: candidate.title,
    maker: candidate.author || "Unknown author",
    category: "Personal Library",
    bindingStyle: candidate.formatHint?.toLowerCase().includes("paperback") ? "paperback" : "clothbound",
    visualTemplate: "framed-title",
    typographyStyle: "classic-stacked",
    materialPalette: "charcoal",
    description: candidate.description || "A book added to the personal shelf.",
    factualMetadata: {
      publisher: candidate.publisher || "",
      language: candidate.language || "",
      formatHint: candidate.formatHint || "",
      source: candidate.source || "user-correction",
      sourceId: candidate.sourceId || "",
      workId: candidate.workId || "",
      editionId: candidate.editionId || "",
      isbn: candidate.isbn || "",
      publishDate: candidate.publishDate || "",
      firstPublishYear: candidate.firstPublishYear || null,
      providerUrl: candidate.providerUrl || "",
    },
    personalContent: {
      originalText: note,
      fragments: note ? [{ id: crypto.randomUUID(), type: "note", text: note, createdAt }] : [],
    },
    ingestion: {
      originalImage: imageAsset,
      aiExtraction: extraction,
      confirmation: { status: "confirmed", confirmedAt: createdAt },
    },
    assets: [
      ...(imageAsset ? [{ id: imageAsset.id, role: "source_image", source: { type: "user_upload" }, mimeType: imageAsset.type }] : []),
      ...(coverAsset ? [{ id: coverAsset.id, role: "canonical_cover", source: { type: "open_library", providerId: candidate.editionId || candidate.workId }, mimeType: coverAsset.type }] : []),
    ],
    canonicalCover: coverAsset ? {
      assetId: coverAsset.id,
      source: { type: "open_library", providerId: candidate.editionId || candidate.workId },
      status: "provider_cover",
    } : imageAsset ? {
      assetId: imageAsset.id,
      source: { type: coverSource },
      status: "uncropped_source",
    } : null,
    metadata: {},
  });
}
