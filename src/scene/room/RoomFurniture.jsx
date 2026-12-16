import { ContactShadows, RoundedBox } from "@react-three/drei";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { makeRugTexture, makeUpholsteryTexture } from "./surfaceTextures";

function useDisposable(factory, deps) {
  const value = useMemo(factory, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => value?.dispose?.(), [value]);
  return value;
}

function useTexturedMaterial(textureFactory, materialOptions, deps) {
  const texture = useDisposable(textureFactory, deps);
  return useDisposable(() => new THREE.MeshStandardMaterial({ ...materialOptions, map: texture }), [texture]);
}

// Rounded, bevelled primitives. Softening the 90° box edges is what stops the
// furniture reading as toy blocks; real edges catch a highlight line.
function Soft({ position, size, radius = 0.05, material, color, roughness = 0.85, rotation, castShadow = true }) {
  return (
    <RoundedBox
      position={position}
      rotation={rotation}
      args={size}
      radius={radius}
      smoothness={4}
      steps={1}
      castShadow={castShadow}
      receiveShadow
    >
      {material ? (
        <primitive attach="material" object={material} />
      ) : (
        <meshStandardMaterial color={color} roughness={roughness} />
      )}
    </RoundedBox>
  );
}

function Armchair({ fixture, upholstery, wood }) {
  const seat = 0.5;
  return (
    <group position={fixture.position} rotation={[0, fixture.rotation, 0]}>
      {/* Seat cushion */}
      <Soft position={[0, seat, 0]} size={[1.15, 0.34, 1.1]} radius={0.16} material={upholstery} />
      {/* Backrest, reclined slightly */}
      <Soft position={[0, seat + 0.66, -0.52]} size={[1.15, 1.0, 0.28]} radius={0.14} material={upholstery} rotation={[-0.14, 0, 0]} />
      {/* Arms */}
      <Soft position={[-0.63, seat + 0.16, 0.02]} size={[0.24, 0.5, 1.12]} radius={0.11} material={upholstery} />
      <Soft position={[0.63, seat + 0.16, 0.02]} size={[0.24, 0.5, 1.12]} radius={0.11} material={upholstery} />
      {/* Base skirt */}
      <Soft position={[0, 0.24, 0]} size={[1.18, 0.34, 1.12]} radius={0.1} material={upholstery} />
      {/* Feet */}
      {[[-0.45, 0.42], [0.45, 0.42], [-0.45, -0.42], [0.45, -0.42]].map(([x, z], i) => (
        <Soft key={i} position={[x, 0.05, z]} size={[0.12, 0.12, 0.12]} radius={0.03} color={wood} roughness={0.6} />
      ))}
    </group>
  );
}

function SideTable({ fixture, wood }) {
  return (
    <group position={fixture.position} rotation={[0, fixture.rotation, 0]}>
      <Soft position={[0, 0.52, 0]} size={[0.72, 0.07, 0.72]} radius={0.03} color={wood} roughness={0.5} />
      <Soft position={[0, 0.28, 0]} size={[0.58, 0.05, 0.58]} radius={0.02} color={wood} roughness={0.55} />
      {[[-0.29, -0.29], [0.29, -0.29], [-0.29, 0.29], [0.29, 0.29]].map(([x, z], i) => (
        <Soft key={i} position={[x, 0.26, z]} size={[0.06, 0.52, 0.06]} radius={0.02} color={wood} roughness={0.55} />
      ))}
    </group>
  );
}

function StackedBooks({ fixture }) {
  const stack = [
    { c: "#7a4a3a", w: 0.42, d: 0.3, h: 0.07, r: 0 },
    { c: "#3f5648", w: 0.4, d: 0.28, h: 0.06, r: 0.12 },
    { c: "#5a4a63", w: 0.44, d: 0.31, h: 0.08, r: -0.08 },
  ];
  let y = fixture.position[1];
  return (
    <group position={[fixture.position[0], 0, fixture.position[2]]}>
      {stack.map((b, i) => {
        const py = y;
        y += b.h + 0.005;
        return (
          <Soft key={i} position={[0, py, 0]} size={[b.w, b.h, b.d]} radius={0.012} color={b.c} roughness={0.78} rotation={[0, b.r, 0]} />
        );
      })}
    </group>
  );
}

function Mug({ fixture, glowColor }) {
  return (
    <group position={fixture.position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.05, 0.11, 20]} />
        <meshStandardMaterial color="#d9cbb4" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.048, 0.048, 0.01, 20]} />
        <meshStandardMaterial color="#2a1a12" roughness={0.3} emissive={glowColor} emissiveIntensity={0.15} />
      </mesh>
    </group>
  );
}

function FloorLamp({ fixture, light, shadowMapSize }) {
  return (
    <group position={fixture.position}>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.1, 32]} />
        <meshStandardMaterial color="#2b2118" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.035, 1.78, 16]} />
        <meshStandardMaterial color="#37291d" roughness={0.45} metalness={0.5} />
      </mesh>
      {/* Warm shade — glows from the bulb within rather than reading as a cone. */}
      <mesh position={[0, 1.94, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.4, 0.5, 32, 1, true]} />
        <meshStandardMaterial
          color="#e6c98d"
          emissive={light.color}
          emissiveIntensity={0.85}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial color="#fff2d6" emissive={light.color} emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      <pointLight
        position={[0, 1.86, 0]}
        intensity={light.intensity}
        distance={light.distance}
        decay={2}
        color={light.color}
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0006}
      />
    </group>
  );
}

function Plant({ fixture }) {
  // A compact upright snake-plant: a dense ring of short tapered blades that
  // fan gently outward. Reads as a real potted plant rather than crossed sticks.
  const leaves = useMemo(() => {
    const arr = [];
    const count = 15;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + (i % 2) * 0.2;
      const ring = 0.05 + (i % 3) * 0.03;
      arr.push({
        x: Math.cos(a) * ring,
        z: Math.sin(a) * ring,
        h: 0.34 + (i % 4) * 0.07,
        tilt: 0.08 + (i % 3) * 0.06,
        rot: a,
        shade: i % 2,
      });
    }
    return arr;
  }, []);
  return (
    <group position={fixture.position}>
      {/* Tapered pot + soil */}
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.13, 0.34, 24]} />
        <meshStandardMaterial color="#7a5238" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.335, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.03, 24]} />
        <meshStandardMaterial color="#2c1c12" roughness={1} />
      </mesh>
      {leaves.map((l, i) => (
        <mesh
          key={i}
          position={[l.x, 0.34 + l.h / 2, l.z]}
          rotation={[l.tilt * Math.cos(l.rot), l.rot, l.tilt * Math.sin(l.rot)]}
          castShadow
        >
          <boxGeometry args={[0.05, l.h, 0.014]} />
          <meshStandardMaterial color={l.shade ? "#3b5738" : "#4c6b48"} roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
}

export default function RoomFurniture({ room, atmosphere, quality, chair = null }) {
  const s = atmosphere.surfaces;
  const nook = room.fixtures.nook;

  const upholstery = useTexturedMaterial(
    () => makeUpholsteryTexture(s.upholstery, `chair:${s.upholstery}`),
    { roughness: 0.95 },
    [s.upholstery]
  );
  const rugMaterial = useTexturedMaterial(
    () => makeRugTexture(s.rug.base, s.rug.accent, `rug:${s.rug.base}`),
    { roughness: 0.98 },
    [s.rug.base, s.rug.accent]
  );
  const wood = s.wood;

  return (
    <group>
      {/* Rug — kept here with the nook it grounds. */}
      <mesh position={[nook.rug.position[0], 0.012, nook.rug.position[2]]} rotation={[-Math.PI / 2, 0, nook.rug.rotation]} receiveShadow>
        <planeGeometry args={nook.rug.size} />
        <primitive attach="material" object={rugMaterial} />
      </mesh>

      {chair ? <group position={nook.armchair.position} rotation={[0, nook.armchair.rotation, 0]}>{chair}</group> : <Armchair fixture={nook.armchair} upholstery={upholstery} wood={wood} />}
      <SideTable fixture={nook.sideTable} wood={wood} />
      <StackedBooks fixture={nook.stackedBooks} />
      <Mug fixture={nook.mug} glowColor={atmosphere.lights.lamp.color} />
      <FloorLamp fixture={nook.lamp} light={atmosphere.lights.lamp} shadowMapSize={quality.lampShadowMapSize} />
      <Plant fixture={nook.plant} />

      {/* Soft grounded contact shadow under the whole nook — reads far more
          natural than hard cast shadows on the floor. */}
      <ContactShadows
        position={[nook.rug.position[0], 0.02, nook.rug.position[2]]}
        scale={5.5}
        resolution={quality.contactShadows.resolution}
        frames={quality.contactShadows.frames}
        blur={2.6}
        opacity={0.5}
        far={3}
        color="#160f08"
      />
    </group>
  );
}
