import { Sparkles } from "@react-three/drei";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

// The world beyond the glass. Deliberately shallow — a few parallax layers, not
// an explorable 3D exterior — but enough that the Window view becomes an
// environmental/emotional moment that can change with the atmosphere.

function skyTexture(outside) {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grd = ctx.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, outside.skyTop);
  grd.addColorStop(0.62, outside.haze);
  grd.addColorStop(1, outside.skyBottom);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 8, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function hillsTexture(color, seed, ridgeline) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  ctx.clearRect(0, 0, 512, 256);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  let y = ridgeline;
  ctx.lineTo(0, y);
  for (let x = 0; x <= 512; x += 24) {
    y = ridgeline + Math.sin(x * 0.02 + seed) * 22 + (rnd() - 0.5) * 26;
    ctx.lineTo(x, Math.max(30, y));
  }
  ctx.lineTo(512, 256);
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function useDisposable(factory, deps) {
  const value = useMemo(factory, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => value?.dispose?.(), [value]);
  return value;
}

export default function RoomWindowWorld({ room, atmosphere, quality, reducedMotion }) {
  const window = room.fixtures.window;
  const outside = atmosphere.outside;
  const wx = room.dimensions.width / 2;
  const [, wh, ww] = window.size;
  const cz = window.center[2];
  const cy = window.center[1];

  const sky = useDisposable(() => skyTexture(outside), [outside.skyTop, outside.haze, outside.skyBottom]);
  const hillsFar = useDisposable(() => hillsTexture(outside.hillsFar, 7, 150), [outside.hillsFar]);
  const hillsNear = useDisposable(() => hillsTexture(outside.hills, 19, 185), [outside.hills]);

  const baseSnowCount = outside.precip === "snow" ? 90 : outside.precip === "snow-light" ? 40 : 0;
  const snowCount = Math.round(baseSnowCount * quality.precipitationDensity);

  return (
    <group>
      {/* Sky dome plane, well beyond the wall, facing into the room. */}
      <mesh position={[wx + 9, cy + 1.4, cz]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[26, 16]} />
        <meshBasicMaterial map={sky} toneMapped={false} fog={false} />
      </mesh>

      {/* Distant + nearer ridgelines for parallax depth. */}
      <mesh position={[wx + 6.5, cy - 0.1, cz]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[16, 8]} />
        <meshBasicMaterial map={hillsFar} transparent toneMapped={false} fog={false} depthWrite={false} />
      </mesh>
      <mesh position={[wx + 4.2, cy - 0.35, cz]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[12, 6]} />
        <meshBasicMaterial map={hillsNear} transparent toneMapped={false} fog={false} depthWrite={false} />
      </mesh>

      {/* Soft light glow just outside the glass so daylight reads as bleeding
          into the room rather than a flat backdrop. */}
      <mesh position={[wx + 0.6, cy, cz]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[ww + 1.2, wh + 1.2]} />
        <meshBasicMaterial
          color={outside.haze}
          transparent
          opacity={0.18 * outside.glow}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
          depthWrite={false}
        />
      </mesh>

      {snowCount > 0 ? (
        <group position={[wx + 2.6, cy + 0.5, cz]}>
          <Sparkles
            count={snowCount}
            scale={[3.4, wh + 2.2, ww + 1.2]}
            size={outside.precip === "snow" ? 5.5 : 3.5}
            speed={reducedMotion ? 0 : 0.4}
            opacity={0.85}
            color={outside.precipColor}
            noise={1.4}
          />
        </group>
      ) : null}

      {/* The glass: thin, mostly transparent, a faint cool sheen. Sits in the
          opening so the outside shows through. */}
      <mesh position={[wx - 0.04, cy, cz]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[ww - 0.05, wh - 0.05]} />
        <meshStandardMaterial
          color={atmosphere.window.pane}
          emissive={atmosphere.window.glow}
          emissiveIntensity={atmosphere.window.glowIntensity}
          transparent
          opacity={0.16}
          roughness={0.15}
          metalness={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
