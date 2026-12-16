import { Html, PerspectiveCamera } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import React, { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { room, space } from "../data/space";
import AnchoredCameraRig from "./camera/AnchoredCameraRig";
import PostFX from "./PostFX";
import { packObjects } from "./layout";
import { rendererFor } from "./renderers/registry";
import RoomFurniture from "./room/RoomFurniture";
import RoomAtmosphere from "./room/RoomAtmosphere";
import { resolveAtmosphere, resolveRenderQuality } from "./room/roomConfig";
import RoomShell from "./room/RoomShell";
import RoomWindowWorld from "./room/RoomWindowWorld";
import { makeWoodTexture } from "./textures";

const RENDER_QUALITY = resolveRenderQuality(room.renderQuality);

function RoomAnchor({ children }) {
  const roomSpace = room.spaces.find((entry) => entry.spaceId === space.id);
  return (
    <group position={roomSpace.position} rotation={[0, roomSpace.rotation, 0]} scale={roomSpace.scale ?? 1}>
      {children}
    </group>
  );
}

function ShelfGeometry({ shelf }) {
  const wood = useMemo(() => makeWoodTexture(), []);
  const woodMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: wood,
        color: "#5b3a28",
        roughness: 0.78,
        metalness: 0.02,
        bumpMap: wood,
        bumpScale: 0.035,
      }),
    [wood]
  );

  const totalHeight = shelf.tierHeight * shelf.tiers + shelf.plank;
  const plankY = (tier) => tier * shelf.tierHeight;
  const verticalHeight = totalHeight + shelf.plank;

  return (
    <group position={[0, 0, -0.18]}>
      {Array.from({ length: shelf.tiers + 1 }, (_, index) => (
        <mesh key={index} position={[0, plankY(index), 0]} castShadow receiveShadow>
          <boxGeometry args={[shelf.width, shelf.plank, shelf.depth]} />
          <primitive attach="material" object={woodMaterial} />
        </mesh>
      ))}
      <mesh position={[-shelf.width / 2 + shelf.side / 2, verticalHeight / 2 - shelf.plank / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[shelf.side, verticalHeight, shelf.depth]} />
        <primitive attach="material" object={woodMaterial} />
      </mesh>
      <mesh position={[shelf.width / 2 - shelf.side / 2, verticalHeight / 2 - shelf.plank / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[shelf.side, verticalHeight, shelf.depth]} />
        <primitive attach="material" object={woodMaterial} />
      </mesh>
      <mesh position={[0, verticalHeight / 2 - shelf.plank / 2, -shelf.depth / 2 + shelf.back / 2]} receiveShadow>
        <boxGeometry args={[shelf.width - shelf.side * 1.2, verticalHeight, shelf.back]} />
        <meshStandardMaterial color="#2b1a13" roughness={0.88} metalness={0.01} />
      </mesh>
      <mesh position={[0, -0.16, 0.5]} castShadow receiveShadow>
        <boxGeometry args={[shelf.width + 0.32, 0.24, 0.22]} />
        <primitive attach="material" object={woodMaterial} />
      </mesh>
    </group>
  );
}

function ShelfObject({ object, hoveredId, selectedId, onHover, onSelect }) {
  const group = useRef();
  const active = hoveredId === object.id || selectedId === object.id;
  const Renderer = rendererFor(object);
  const { width, height, depth } = object.dimensions;

  useFrame((_, delta) => {
    if (!group.current) return;
    const targetZ = active ? Math.min(0.62, 0.34 + depth * 0.4) : 0;
    const targetRotation = active ? -Math.min(0.48, 0.3 + width * 0.25) : 0;
    group.current.position.z = THREE.MathUtils.damp(group.current.position.z, object.z + targetZ, 8, delta);
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetRotation, 8, delta);
  });

  return (
    <group ref={group} position={[object.x, object.y, object.z]} userData={{ id: object.id }}>
      <Renderer object={object} active={active} />
      <Html
        position={[0, 0, depth / 2 + 0.035]}
        center
        transform={false}
        zIndexRange={[20, 5]}
        style={{ pointerEvents: "auto" }}
      >
        <button
          className="object-hit-zone"
          style={{
            width: `${Math.max(24, width * 72)}px`,
            height: `${Math.max(84, height * 72)}px`,
          }}
          aria-label={`Inspect ${object.title}`}
          onPointerEnter={() => onHover(object.id)}
          onPointerLeave={() => onHover(null)}
          onFocus={() => onHover(object.id)}
          onBlur={() => onHover(null)}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(object);
          }}
        />
      </Html>
    </group>
  );
}

function CategoryLabels({ labels }) {
  return labels.map((label) => (
    <Html key={label.id} position={[label.x + Math.min(label.width / 2, 0.72), label.y, 0.47]} center zIndexRange={[5, 1]}>
      <div className="shelf-label">{label.category}</div>
    </Html>
  ));
}

function SceneContent({ objects, selectedObject, hoveredId, onHover, onSelect, reducedMotion, activeAnchorId, atmosphereId }) {
  const packed = useMemo(() => packObjects(objects), [objects]);
  const group = useRef();
  const spacePlacement = room.spaces.find((entry) => entry.spaceId === space.id);
  const activeAnchor = room.cameraSystem.anchors.find((anchor) => anchor.id === activeAnchorId);
  const showsShelfLabels = activeAnchor?.purpose === "book-interaction";
  const atmosphere = resolveAtmosphere(room.atmosphereSystem, atmosphereId);
  const quality = RENDER_QUALITY;

  // Where the lens focuses: the inspected book if one is selected, otherwise the
  // active view's look point. Mirrors the shelf group's scale so the focus lands
  // on the book in world space.
  const focusPoint = useMemo(() => {
    const selected = packed.objects.find((object) => object.id === selectedObject?.id);
    if (selected) {
      const scale = spacePlacement.scale ?? 1;
      const point = new THREE.Vector3(selected.x * scale, selected.y * scale, selected.z * scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), spacePlacement.rotation)
        .add(new THREE.Vector3(...spacePlacement.position));
      return [point.x, point.y, point.z];
    }
    return activeAnchor?.target;
  }, [packed.objects, selectedObject?.id, spacePlacement, activeAnchor]);

  useFrame((state, delta) => {
    if (!group.current || reducedMotion) return;
    const target = Math.sin(state.clock.elapsedTime * 0.16) * 0.004;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, target, 1.2, delta);
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={room.cameraSystem.anchors[0].position} fov={room.cameraSystem.anchors[0].fov} />
      <AnchoredCameraRig
        cameraSystem={room.cameraSystem}
        activeAnchorId={activeAnchorId}
        selectedObject={selectedObject}
        packedObjects={packed.objects}
        spacePlacement={spacePlacement}
        reducedMotion={reducedMotion}
      />
      <Suspense fallback={null}>
        <RoomAtmosphere preset={atmosphere} quality={quality} />
        <RoomShell room={room} atmosphere={atmosphere} />
        <RoomWindowWorld room={room} atmosphere={atmosphere} quality={quality} reducedMotion={reducedMotion} />
        <RoomFurniture room={room} atmosphere={atmosphere} quality={quality} />
        <group ref={group}>
          <RoomAnchor>
            <ShelfGeometry shelf={packed.shelf} />
            {packed.objects.map((object) => (
              <ShelfObject
                key={object.id}
                object={object}
                hoveredId={hoveredId}
                selectedId={selectedObject?.id}
                onHover={onHover}
                onSelect={onSelect}
              />
            ))}
            {showsShelfLabels ? <CategoryLabels labels={packed.labels} /> : null}
          </RoomAnchor>
        </group>
      </Suspense>
      <PostFX postfx={atmosphere.postfx} focusPoint={focusPoint} quality={quality} />
    </>
  );
}

export default function ShelfScene({ objects, selectedObject, hoveredId, onHover, onSelect, reducedMotion, activeAnchorId, atmosphereId }) {
  return (
    <Canvas
      shadows="soft"
      dpr={RENDER_QUALITY.dpr}
      gl={{ antialias: RENDER_QUALITY.antialias, toneMapping: THREE.ACESFilmicToneMapping }}
      onPointerMissed={() => onSelect(null)}
    >
      <SceneContent
        objects={objects}
        selectedObject={selectedObject}
        hoveredId={hoveredId}
        onHover={onHover}
        onSelect={onSelect}
        reducedMotion={reducedMotion}
        activeAnchorId={activeAnchorId}
        atmosphereId={atmosphereId}
      />
    </Canvas>
  );
}
