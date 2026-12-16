import { useFrame, useThree } from "@react-three/fiber";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

const UP = new THREE.Vector3(0, 1, 0);

function findAnchor(cameraSystem, anchorId) {
  return (
    cameraSystem.anchors.find((anchor) => anchor.id === anchorId) ??
    cameraSystem.anchors.find((anchor) => anchor.id === cameraSystem.defaultAnchorId) ??
    cameraSystem.anchors[0]
  );
}

function localToWorld(point, placement) {
  const scale = placement.scale ?? 1;
  return new THREE.Vector3(point[0] * scale, point[1] * scale, point[2] * scale)
    .applyAxisAngle(UP, placement.rotation)
    .add(new THREE.Vector3(...placement.position));
}

export default function AnchoredCameraRig({
  cameraSystem,
  activeAnchorId,
  selectedObject,
  packedObjects,
  spacePlacement,
  reducedMotion,
}) {
  const { camera } = useThree();
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const anchor = findAnchor(cameraSystem, activeAnchorId);

  useEffect(() => {
    const initialAnchor = findAnchor(cameraSystem, activeAnchorId);
    camera.position.fromArray(initialAnchor.position);
    lookTarget.fromArray(initialAnchor.target);
    camera.fov = initialAnchor.fov;
    camera.lookAt(lookTarget);
    camera.updateProjectionMatrix();
  }, [camera, cameraSystem, lookTarget]);

  useFrame((_, delta) => {
    const selected = packedObjects.find((object) => object.id === selectedObject?.id);
    const selection = cameraSystem.selectionFocus;
    const target = selected
      ? localToWorld([selected.x, selected.y, selected.z + 0.2], spacePlacement)
      : new THREE.Vector3(...anchor.target);
    const position = selected
      ? target.clone().add(new THREE.Vector3(...selection.offset))
      : new THREE.Vector3(...anchor.position);
    const fov = selected ? selection.fov : anchor.fov;
    const damping = reducedMotion ? 100 : selected ? selection.damping : anchor.transition.damping;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, position.x, damping, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, position.y, damping, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, position.z, damping, delta);
    lookTarget.x = THREE.MathUtils.damp(lookTarget.x, target.x, damping, delta);
    lookTarget.y = THREE.MathUtils.damp(lookTarget.y, target.y, damping, delta);
    lookTarget.z = THREE.MathUtils.damp(lookTarget.z, target.z, damping, delta);
    camera.fov = THREE.MathUtils.damp(camera.fov, fov, damping, delta);
    camera.lookAt(lookTarget);
    camera.updateProjectionMatrix();
  });

  return null;
}
