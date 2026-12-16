import { RoundedBox } from "@react-three/drei";
import React from "react";

export function PageBlock({ geometry, material }) {
  return (
    <mesh position={geometry.pageBlockPosition} castShadow receiveShadow>
      <boxGeometry args={[geometry.pageWidth, geometry.pageHeight, geometry.pageDepth, 1, 1, 1]} />
      <primitive attach="material" object={material} />
    </mesh>
  );
}

export function SpineBoard({ geometry, materials }) {
  return (
    <mesh position={geometry.frontBoardPosition} castShadow receiveShadow>
      <boxGeometry
        args={[
          geometry.width + geometry.coverOverhang,
          geometry.height + geometry.coverOverhang,
          geometry.boardThickness,
          1,
          1,
          1,
        ]}
      />
      {[
        materials.board,
        materials.board,
        materials.board,
        materials.board,
        materials.spine,
        materials.darkBoard,
      ].map((material, index) => (
        <primitive key={index} attach={`material-${index}`} object={material} />
      ))}
    </mesh>
  );
}

export function BookCovers({ active, geometry, materials }) {
  return (
    <>
      <RoundedBox
        args={[geometry.boardThickness, geometry.coverHeight, geometry.coverDepth]}
        radius={geometry.coverRadius}
        smoothness={4}
        position={geometry.frontCoverPosition}
        castShadow
        receiveShadow
      >
        <primitive attach="material" object={active ? materials.cover : materials.board} />
      </RoundedBox>
      <mesh
        position={geometry.coverArtPosition}
        rotation={[0, Math.PI / 2, 0]}
        visible={active}
        castShadow
        receiveShadow
      >
        <planeGeometry args={[geometry.depth * 0.94, geometry.height * 0.94]} />
        <primitive attach="material" object={materials.cover} />
      </mesh>
      <RoundedBox
        args={[geometry.boardThickness, geometry.coverHeight, geometry.coverDepth]}
        radius={geometry.coverRadius}
        smoothness={4}
        position={geometry.backCoverPosition}
        castShadow
        receiveShadow
      >
        <primitive attach="material" object={materials.darkBoard} />
      </RoundedBox>
    </>
  );
}

export function BottomShadow({ geometry, material }) {
  return (
    <mesh position={geometry.bottomShadowPosition} receiveShadow>
      <boxGeometry args={geometry.bottomShadowSize} />
      <primitive attach="material" object={material} />
    </mesh>
  );
}

