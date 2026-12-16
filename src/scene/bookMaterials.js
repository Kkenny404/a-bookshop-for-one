import * as THREE from "three";
import { makePaperTexture } from "./textures";

const paperTexture = makePaperTexture();

export function createBookMaterials({ clothTexture, coverTexture, spineTexture, palette, bindingStyle }) {
  const baseColor = new THREE.Color(palette.cloth);
  const board = new THREE.MeshStandardMaterial({
    map: clothTexture,
    color: baseColor.clone().multiplyScalar(0.92),
    roughness: 0.84,
    metalness: 0.02,
    bumpMap: clothTexture,
    bumpScale: 0.01,
  });
  const paper = new THREE.MeshStandardMaterial({
    map: paperTexture,
    color: palette.paper,
    roughness: 0.95,
    metalness: 0,
    bumpMap: paperTexture,
    bumpScale: 0.01,
  });
  const darkBoard = new THREE.MeshStandardMaterial({
    map: clothTexture,
    color: baseColor.clone().multiplyScalar(0.58),
    roughness: 0.9,
    metalness: 0.01,
    bumpMap: clothTexture,
    bumpScale: 0.012,
  });
  const spine = new THREE.MeshStandardMaterial({
    map: spineTexture,
    color: "#ffffff",
    roughness: 0.76,
    metalness: 0.035,
    bumpMap: spineTexture,
    bumpScale: 0.006,
    emissive: baseColor.clone().multiplyScalar(0.07),
    emissiveIntensity: 0.1,
  });
  const cover = new THREE.MeshStandardMaterial({
    map: coverTexture,
    color: coverTexture ? "#ffffff" : baseColor.clone().multiplyScalar(0.88),
    roughness: bindingStyle === "paperback" ? 0.68 : 0.78,
    metalness: 0.025,
    bumpMap: coverTexture || clothTexture,
    bumpScale: 0.004,
  });
  const shadow = new THREE.MeshStandardMaterial({
    color: baseColor.clone().multiplyScalar(0.42),
    roughness: 0.92,
    metalness: 0.01,
  });

  return { board, cover, darkBoard, paper, shadow, spine };
}

export function disposeBookMaterials(materials) {
  Object.values(materials).forEach((material) => material.dispose());
}
