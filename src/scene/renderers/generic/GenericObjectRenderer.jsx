import React from "react";
import { materialPalettes } from "../../../data/palettes";

export default function GenericObjectRenderer({ object, active }) {
  const { width, height, depth } = object.dimensions;
  const palette = materialPalettes[object.materialPalette] || materialPalettes.charcoal;

  return (
    <mesh castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial
        color={palette.cloth}
        roughness={0.78}
        metalness={0.03}
        emissive={palette.cloth}
        emissiveIntensity={active ? 0.08 : 0}
      />
    </mesh>
  );
}

