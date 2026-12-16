export const MAX_COVER_IMAGE_BYTES = 8 * 1024 * 1024;
export const ACCEPTED_COVER_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateCoverImage(file) {
  if (!file) return { ok: true };
  if (!ACCEPTED_COVER_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "Please upload a JPEG, PNG, or WebP image." };
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_COVER_IMAGE_BYTES) {
    return { ok: false, error: "The cover image must be no larger than 8 MB." };
  }
  return { ok: true };
}

function optionalString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function validateVisionExtraction(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { title: "", author: "", publisher: "", language: "", formatHint: "", confidence: 0 };
  }
  return {
    title: optionalString(value.title, 240),
    author: optionalString(value.author, 180),
    publisher: optionalString(value.publisher, 180),
    language: optionalString(value.language, 80),
    formatHint: optionalString(value.formatHint, 120),
    confidence: Math.max(0, Math.min(1, Number.isFinite(Number(value.confidence)) ? Number(value.confidence) : 0)),
  };
}

export function validateIngestionInput({ image, text }) {
  const imageResult = validateCoverImage(image);
  if (!imageResult.ok) return imageResult;
  if (!image && !String(text || "").trim()) {
    return { ok: false, error: "Add a cover image or a book title." };
  }
  return { ok: true };
}

