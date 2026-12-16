import { useFrame } from "@react-three/fiber";
import React, { useEffect, useMemo } from "react";
import { materialPalettes } from "../../../data/palettes";
import { BookCovers, BottomShadow, PageBlock, SpineBoard } from "../../BookParts";
import { deriveBookGeometry } from "../../bookGeometry";
import { createBookMaterials, disposeBookMaterials } from "../../bookMaterials";
import { makeClothTexture, makeCoverTexture, makeSpineTexture } from "../../textures";
import { useCanonicalCoverTexture } from "./useCanonicalCoverTexture";

export default function BookRenderer({ object, active }) {
  const palette = materialPalettes[object.materialPalette] || materialPalettes.charcoal;
  const geometry = useMemo(() => deriveBookGeometry(object), [object]);
  const hasCoverArt = Boolean(object.coverImage || object.typographyStyle);
  const clothTexture = useMemo(
    () => makeClothTexture(palette.cloth, `${object.id}:cloth`),
    [object.id, palette.cloth]
  );
  const spineTexture = useMemo(() => makeSpineTexture(object), [object]);
  const generatedCoverTexture = useMemo(
    () => (hasCoverArt ? makeCoverTexture(object) : null),
    [hasCoverArt, object]
  );
  const canonicalCoverTexture = useCanonicalCoverTexture(object);
  const coverTexture = canonicalCoverTexture || generatedCoverTexture;
  const materials = useMemo(
    () => createBookMaterials({ clothTexture, coverTexture, spineTexture, palette, bindingStyle: object.bindingStyle }),
    [clothTexture, coverTexture, object.bindingStyle, palette, spineTexture]
  );

  useEffect(
    () => () => {
      disposeBookMaterials(materials);
      clothTexture.dispose();
      spineTexture.dispose();
      generatedCoverTexture?.dispose();
    },
    [clothTexture, generatedCoverTexture, materials, spineTexture]
  );

  useFrame((_, delta) => {
    materials.spine.emissiveIntensity +=
      ((active ? 0.22 : 0.1) - materials.spine.emissiveIntensity) * Math.min(1, delta * 8);
  });

  return (
    <>
      <PageBlock geometry={geometry} material={materials.paper} />
      <SpineBoard geometry={geometry} materials={materials} />
      <BookCovers active={active} geometry={geometry} materials={materials} />
      <BottomShadow geometry={geometry} material={materials.shadow} />
    </>
  );
}
