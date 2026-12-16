const DB_NAME = "spatial-shelf-assets";
const STORE_NAME = "cover-images";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function storeImageAsset(blob, metadata = {}) {
  if (!blob) return null;
  const db = await openDatabase();
  const asset = {
    id: crypto.randomUUID(),
    blob,
    name: metadata.name || blob.name || "cover-image",
    type: metadata.type || blob.type,
    size: blob.size,
    source: metadata.source || { type: "user_upload" },
    createdAt: new Date().toISOString(),
  };
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(asset);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
  return { id: asset.id, name: asset.name, type: asset.type, size: asset.size };
}

export async function storeOriginalCoverImage(file) {
  return storeImageAsset(file, { source: { type: "user_upload" } });
}

export async function storeProviderCover(candidate) {
  if (!candidate?.coverId) return null;
  const response = await fetch(`/api/open-library-cover?id=${encodeURIComponent(candidate.coverId)}&size=L`);
  if (!response.ok) throw new Error("Could not save the selected edition cover.");
  return storeImageAsset(await response.blob(), {
    name: `${candidate.editionId || candidate.workId || "open-library"}-cover.jpg`,
    source: { type: "open_library", providerId: candidate.editionId || candidate.workId },
  });
}

export async function getOriginalCoverImage(assetId) {
  if (!assetId) return null;
  const db = await openDatabase();
  const asset = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).get(assetId);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return asset;
}
