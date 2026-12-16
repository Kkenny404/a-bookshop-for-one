import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { makePlankFloorTexture, makePlasterTexture } from "./surfaceTextures";

function useDisposable(factory, deps) {
  const value = useMemo(factory, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => value?.dispose?.(), [value]);
  return value;
}

function Box({ position, size, material, color, roughness = 0.92 }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      {material ? (
        <primitive attach="material" object={material} />
      ) : (
        <meshStandardMaterial color={color} roughness={roughness} />
      )}
    </mesh>
  );
}

export default function RoomShell({ room, atmosphere }) {
  const { width, depth, height } = room.dimensions;
  const s = atmosphere.surfaces;
  const window = room.fixtures.window;

  const floorTexture = useDisposable(() => makePlankFloorTexture(s.floor, `floor:${s.floor}`), [s.floor]);
  const floorMaterial = useDisposable(
    () => new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.82, metalness: 0.02 }),
    [floorTexture]
  );
  const wallTexture = useDisposable(() => makePlasterTexture(s.wall, `wall:${s.wall}`), [s.wall]);
  const wallMaterial = useDisposable(
    () => new THREE.MeshStandardMaterial({ map: wallTexture, roughness: 0.97 }),
    [wallTexture]
  );
  const backWallTexture = useDisposable(() => makePlasterTexture(s.wallShaded, `backwall:${s.wallShaded}`), [s.wallShaded]);
  const backWallMaterial = useDisposable(
    () => new THREE.MeshStandardMaterial({ map: backWallTexture, roughness: 0.97 }),
    [backWallTexture]
  );

  // Right-wall window opening, computed so the frame + glass + outside world
  // read through a real hole instead of a painted plane.
  const wx = width / 2;
  const winYTop = window.center[1] + window.size[1] / 2;
  const winYBot = window.center[1] - window.size[1] / 2;
  const winZFront = window.center[2] + window.size[2] / 2;
  const winZBack = window.center[2] - window.size[2] / 2;

  return (
    <group>
      {/* Floor + ceiling */}
      <Box position={[0, -0.16, 0]} size={[width, 0.32, depth]} material={floorMaterial} />
      <Box position={[0, height + 0.02, 0]} size={[width, 0.16, depth]} color={s.ceiling} roughness={0.98} />

      {/* Back wall (darker, so the shelf reads against it and gains depth) */}
      <Box position={[0, height / 2, -depth / 2]} size={[width, height, 0.18]} material={backWallMaterial} />
      {/* Left wall */}
      <Box position={[-width / 2, height / 2, 0]} size={[0.18, height, depth]} material={wallMaterial} />

      {/* Right wall, framed around the window opening */}
      <Box position={[wx, winYBot / 2, 0]} size={[0.18, winYBot, depth]} material={wallMaterial} />
      <Box
        position={[wx, (winYTop + height) / 2, 0]}
        size={[0.18, height - winYTop, depth]}
        material={wallMaterial}
      />
      <Box
        position={[wx, window.center[1], (winZBack + -depth / 2) / 2]}
        size={[0.18, window.size[1], winZBack + depth / 2]}
        material={wallMaterial}
      />
      <Box
        position={[wx, window.center[1], (winZFront + depth / 2) / 2]}
        size={[0.18, window.size[1], depth / 2 - winZFront]}
        material={wallMaterial}
      />

      {/* Baseboards for grounding */}
      <Box position={[0, 0.12, -depth / 2 + 0.12]} size={[width, 0.24, 0.12]} color={s.trim} roughness={0.7} />
      <Box position={[-width / 2 + 0.12, 0.12, 0]} size={[0.12, 0.24, depth]} color={s.trim} roughness={0.7} />
      <Box position={[width / 2 - 0.12, 0.12, 0]} size={[0.12, 0.24, depth]} color={s.trim} roughness={0.7} />

      {/* Window frame + a thin recessed sill. The glass itself is drawn by the
          outside-world component so it can sit in front of the sky. */}
      <group position={window.center}>
        <Box position={[-0.06, 0, -window.size[2] / 2]} size={[0.2, window.size[1] + 0.24, 0.14]} color={s.trim} roughness={0.55} />
        <Box position={[-0.06, 0, window.size[2] / 2]} size={[0.2, window.size[1] + 0.24, 0.14]} color={s.trim} roughness={0.55} />
        <Box position={[-0.06, window.size[1] / 2, 0]} size={[0.2, 0.14, window.size[2] + 0.14]} color={s.trim} roughness={0.55} />
        <Box position={[-0.06, -window.size[1] / 2, 0]} size={[0.24, 0.18, window.size[2] + 0.24]} color={s.trim} roughness={0.55} />
        {/* Central mullion */}
        <Box position={[-0.06, 0, 0]} size={[0.16, window.size[1], 0.08]} color={s.trim} roughness={0.55} />
      </group>
    </group>
  );
}
