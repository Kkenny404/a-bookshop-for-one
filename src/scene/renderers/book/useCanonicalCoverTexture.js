import { useEffect, useState } from "react";
import * as THREE from "three";
import { getOriginalCoverImage } from "../../../ingestion/imageAssetStore";

export function useCanonicalCoverTexture(object) {
  const [texture, setTexture] = useState(null);
  const assetId = object.canonicalCover?.assetId;

  useEffect(() => {
    let disposed = false;
    let objectUrl;
    let loadedTexture;
    setTexture(null);
    if (!assetId) return undefined;

    getOriginalCoverImage(assetId)
      .then((asset) => {
        if (!asset?.blob || disposed) return;
        objectUrl = URL.createObjectURL(asset.blob);
        new THREE.TextureLoader().load(objectUrl, (nextTexture) => {
          if (disposed) return nextTexture.dispose();
          nextTexture.colorSpace = THREE.SRGBColorSpace;
          nextTexture.anisotropy = 8;
          loadedTexture = nextTexture;
          setTexture(nextTexture);
        });
      })
      .catch(() => setTexture(null));

    return () => {
      disposed = true;
      loadedTexture?.dispose();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assetId]);

  return texture;
}

