import React from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

export const bookshopRoom = {
  dimensions: { width: 10.4, depth: 8.4, height: 4.1 },
  fixtures: {
    window: { center: [5.12, 2.05, 0], size: [0.14, 3.42, 6.65] },
    nook: {
      rug: { position: [3.65, 0.02, -1.58], size: [2.4, 2.3], rotation: 0 },
      armchair: { position: [3.65, 0, -1.95], rotation: -0.62 },
      lamp: { position: [4.57, 0, -2.58] },
      sideTable: { position: [2.55, 0, -1.7], rotation: 0 },
      stackedBooks: { position: [2.55, 0.56, -1.7] },
      mug: { position: [2.77, 0.58, -1.52] },
      plant: { position: [4.6, 0, 1.86] },
    },
  },
};

export function bookshopAtmosphere(base, night) {
  return {
    ...base,
    background: night ? '#242a25' : '#d5d3c6',
    exposure: night ? 1.22 : 1.15,
    fog: { color: night ? '#302c27' : '#d8d3c4', near: 9, far: 26 },
    surfaces: {
      ...base.surfaces,
      floor: night ? '#826850' : '#aa8b6c',
      wall: night ? '#b6a994' : '#e8e0d0',
      wallShaded: night ? '#aa9d88' : '#d9ceba',
      ceiling: night ? '#9f927f' : '#eee9dd',
      trim: night ? '#705b43' : '#9a7a56',
      rug: { base: night ? '#8e7363' : '#aa9584', accent: '#d3bf9e' },
      upholstery: night ? '#8b806f' : '#c6b8a2',
      wood: '#806349',
    },
    postfx: { bloom: { intensity: 0.18, threshold: 0.85, smoothing: 0.18, radius: 0.45 } },
    lights: {
      ...base.lights,
      hemisphere: { sky: night ? '#e9d5b5' : '#f3f3e5', ground: '#8b7258', intensity: night ? 0.35 : 0.55 },
      key: { position: [5.4, 3.5, 1], intensity: night ? 2.1 : 3.8, color: night ? '#afc0ca' : '#fff2d9' },
      fill: { position: [-3, 3, 2], intensity: night ? 0.38 : 0.75, color: '#ffe1b3' },
    },
  };
}

export default function BookshopGarden({ night }) {
  const garden = useTexture('/environment/garden.jpg');
  garden.colorSpace = THREE.SRGBColorSpace;
  return <group>
    {/* Timber reveals and a recessed wall give the shelves a real architectural setting. */}
    <mesh position={[0, 2.47, -4.065]} receiveShadow><boxGeometry args={[9.8, 2.78, 0.16]} /><meshStandardMaterial color="#b9a68f" roughness={0.96} /></mesh>
    {Array.from({ length: 33 }, (_, index) => <mesh key={`slat-${index}`} position={[-4.8 + index * 0.3, 2.47, -3.948]} castShadow receiveShadow>
      <boxGeometry args={[0.038, 2.78, 0.075]} /><meshStandardMaterial color={index % 3 ? '#795e43' : '#8b6e50'} roughness={0.82} />
    </mesh>)}
    <mesh position={[0, 3.87, -3.91]} castShadow><boxGeometry args={[10.1, 0.22, 0.28]} /><meshStandardMaterial color="#74573d" roughness={0.76} /></mesh>
    <mesh position={[0, 1.02, -3.94]} castShadow><boxGeometry args={[10.1, 0.13, 0.22]} /><meshStandardMaterial color="#765a40" roughness={0.78} /></mesh>
    {[-3.2, 0, 3.2].map((z) => <mesh key={`beam-${z}`} position={[0, 4.0, z]} castShadow receiveShadow>
      <boxGeometry args={[10.2, 0.24, 0.16]} /><meshStandardMaterial color="#806448" roughness={0.78} />
    </mesh>)}
    {[-1.86, 1.84].map((x) => <group key={`sconce-${x}`} position={[x, 2.82, -3.76]}>
      <mesh castShadow><boxGeometry args={[0.08, 0.54, 0.12]} /><meshStandardMaterial color="#76614b" metalness={0.34} roughness={0.55} /></mesh>
      <mesh position={[0, 0.14, 0.15]}><sphereGeometry args={[0.12, 16, 12]} /><meshStandardMaterial color="#ffe3ad" emissive="#ffca74" emissiveIntensity={night ? 2.0 : 0.5} /></mesh>
      <pointLight position={[0, 0.14, 0.25]} intensity={night ? 5 : 1.4} distance={2.6} decay={2} color="#ffd39b" />
    </group>)}
    <mesh position={[5.8, 2.0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[8.4, 4.15]} />
      <meshBasicMaterial map={garden} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
    {night ? <mesh position={[5.72, 2.0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[8.2, 4.1]} />
      <meshBasicMaterial color="#263b35" transparent opacity={0.36} depthWrite={false} />
    </mesh> : null}
    <mesh position={[5.03, 2.05, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[6.54, 3.3]} />
      <meshStandardMaterial color="#d9e7dd" transparent opacity={0.075} metalness={0.1} roughness={0.12} depthWrite={false} />
    </mesh>
    {[[-3.55, 1.9], [3.55, 2.6]].map(([x, z], index) => <group key={index} position={[x, 0, z]}>
      <mesh position={[0, 0.23, 0]} castShadow><cylinderGeometry args={[0.25, 0.19, 0.46, 24]} /><meshStandardMaterial color="#b8a487" roughness={0.86} /></mesh>
      {[0, 1, 2, 3, 4].map((leaf) => <mesh key={leaf} position={[Math.cos(leaf * 2.4) * 0.14, 0.62 + (leaf % 2) * 0.15, Math.sin(leaf * 2.4) * 0.13]} rotation={[0, leaf * 2.4, -0.25]}>
        <sphereGeometry args={[0.2, 8, 5]} /><meshStandardMaterial color={leaf % 2 ? '#556e48' : '#71875b'} roughness={0.95} />
      </mesh>)}
    </group>)}
    <mesh position={[3.85, 0.26, 0.55]} castShadow receiveShadow><boxGeometry args={[0.55, 0.5, 1.75]} /><meshStandardMaterial color="#a18463" roughness={0.85} /></mesh>
  </group>;
}
