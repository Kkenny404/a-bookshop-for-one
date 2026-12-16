import { space } from "./space.js";

const DEFAULTS = {
  type: "book",
  category: "Uncategorized",
  visualTemplate: "framed-title",
  typographyStyle: "classic-stacked",
  bindingStyle: "clothbound",
  materialPalette: "charcoal",
  description: "",
  metadata: {},
};

function cleanDimensions(dimensions) {
  if (!dimensions) return undefined;
  const width = Number(dimensions.width);
  const height = Number(dimensions.height);
  const depth = Number(dimensions.depth);
  if (![width, height, depth].every((value) => Number.isFinite(value) && value > 0)) return undefined;
  return { width, height, depth };
}

export function normalizeCatalogObject(record, index = 0) {
  const objectType = String(record.objectType || record.type || DEFAULTS.type);
  const renderType = String(record.renderType || record.type || DEFAULTS.type);
  const normalized = {
    ...DEFAULTS,
    ...record,
    id: String(record.id || `catalog-object-${index}`),
    objectType,
    renderType,
    title: String(record.title || "Untitled"),
    maker: String(record.maker || "Unknown maker"),
    order: Number.isFinite(Number(record.order)) ? Number(record.order) : index,
    metadata: { ...DEFAULTS.metadata, ...(record.metadata || {}) },
    factualMetadata: { ...(record.factualMetadata || {}) },
    personalContent: {
      originalText: String(record.personalContent?.originalText || ""),
      fragments: Array.isArray(record.personalContent?.fragments)
        ? record.personalContent.fragments.map((fragment) => ({ ...fragment }))
        : [],
    },
    ingestion: record.ingestion ? { ...record.ingestion } : null,
    assets: Array.isArray(record.assets) ? record.assets.map((asset) => ({ ...asset })) : [],
    canonicalCover: record.canonicalCover ? { ...record.canonicalCover } : null,
  };
  const dimensions = cleanDimensions(record.dimensions);
  if (dimensions) normalized.dimensions = dimensions;
  return normalized;
}

// This is the current local adapter. A database adapter only needs to return
// records through normalizeCatalogObject; the layout and scene stay unchanged.
export const catalogObjects = space.objects.map(normalizeCatalogObject);

export function normalizeCatalogObjects(records) {
  return records.map(normalizeCatalogObject);
}
