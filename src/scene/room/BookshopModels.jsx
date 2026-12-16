import React, { useEffect, useMemo } from 'react';
import { Clone, useGLTF } from '@react-three/drei';

// Each compartment has 49 cm of clear height above a 4 cm board.
const shelfLevels = [
  [0, 0], [0.097, 0.097], [0.313, 0.587], [0.353, 0.627],
  [0.565, 1.117], [0.604, 1.157], [0.825, 1.647], [0.864, 1.687],
  [1.109, 2.177], [1.149, 2.217], [1.457, 2.707], [1.497, 2.747],
];
export const shelfSurfaces = shelfLevels.filter((_, index) => index % 2).map(([, height]) => height);

export function ModelShelf({ personal = false }) {
  const { scene } = useGLTF('/models/wooden_bookshelf_worn/wooden_bookshelf_worn.gltf');
  const { geometry, material } = useMemo(() => {
    const mesh = scene.getObjectByProperty('isMesh', true);
    const geometry = mesh.geometry.clone();
    const vertices = geometry.attributes.position;
    const [originalTop, shortenedTop] = shelfLevels.at(-1);
    const indices = geometry.index;
    const kept = [];
    for (let i = 0; i < indices.count; i += 3) {
      const face = [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)];
      if (face.some((vertex) => vertices.getY(vertex) * 0.9 <= originalTop + 0.001)) {
        kept.push(...face);
      }
    }
    geometry.setIndex(kept);
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i) * 0.9;
      if (y >= originalTop) {
        vertices.setY(i, shortenedTop);
        continue;
      }
      const next = Math.max(1, shelfLevels.findIndex(([original]) => original >= y));
      const [[bottom, low], [top, high]] = shelfLevels.slice(next - 1, next + 1);
      vertices.setY(i, low + (y - bottom) * (high - low) / (top - bottom));
    }
    vertices.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return { geometry, material: mesh.material };
  }, [scene]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const finish = useMemo(() => {
    if (!personal) return material;
    const stainedWood = material.clone();
    stainedWood.color.set('#788479');
    stainedWood.roughness = 0.92;
    return stainedWood;
  }, [material, personal]);
  useEffect(() => () => { if (finish !== material) finish.dispose(); }, [finish, material]);
  return <mesh scale={[1.19, 1, 0.85]} geometry={geometry} material={finish} castShadow receiveShadow />;
}

export function ModelTable() {
  const { scene } = useGLTF('/models/WoodenTable_01/WoodenTable_01.gltf');
  return <group scale={[1.18, 1.25, 1.75]}><Clone object={scene} castShadow receiveShadow /></group>;
}

export function ModelChair() {
  const { scene } = useGLTF('/models/modern_arm_chair_01/modern_arm_chair_01.gltf');
  return <group scale={1.22}><Clone object={scene} castShadow receiveShadow /></group>;
}

useGLTF.preload('/models/wooden_bookshelf_worn/wooden_bookshelf_worn.gltf');
useGLTF.preload('/models/WoodenTable_01/WoodenTable_01.gltf');
useGLTF.preload('/models/modern_arm_chair_01/modern_arm_chair_01.gltf');
