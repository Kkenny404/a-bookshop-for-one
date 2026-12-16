import { catalogObjects, normalizeCatalogObject } from "../data/catalog.js";

const STORAGE_KEY = "spatial-shelf:user-books:v1";

function readStoredRecords() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export const bookRepository = {
  async listAll() {
    return [...catalogObjects, ...readStoredRecords().map(normalizeCatalogObject)];
  },

  async saveConfirmedBook(book) {
    if (book.ingestion?.confirmation?.status !== "confirmed") {
      throw new Error("A book must be confirmed before it can be saved.");
    }
    const normalized = normalizeCatalogObject(book);
    const records = readStoredRecords();
    records.push(normalized);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return normalized;
  },
};
