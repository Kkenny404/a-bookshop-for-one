import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

export const walkStops = [
  { id: 'entry', label: 'Entrance', position: [-0.35, 1.85, 4.35], target: [0, 1.23, -1.6], fov: 60 },
  { id: 'table', label: 'Central table', position: [0.35, 1.55, 2.0], target: [0, 0.91, 0.25], fov: 55 },
  { id: 'fiction', label: 'Fiction', position: [-2.25, 1.76, -1.55], target: [-2.7, 1.70, -3.55], fov: 54 },
  { id: 'history', label: 'History', position: [-0.92, 1.76, -1.45], target: [-0.9, 1.70, -3.55], fov: 54 },
  { id: 'nature', label: 'Nature', position: [0.85, 1.76, -1.55], target: [0.9, 1.43, -3.75], fov: 54 },
  { id: 'art', label: 'Art', position: [2.82, 1.76, -1.45], target: [2.7, 1.81, -3.55], fov: 54 },
  { id: 'window', label: 'Window', position: [2.95, 1.63, 1.15], target: [5.15, 1.65, 0], fov: 56 },
  { id: 'owner', label: 'Personal shelf', position: [-2.35, 1.76, -1.84], target: [-4.45, 1.51, -1.88], fov: 54 },
];

export default function BookshopWalkRig({ viewId, visit }) {
  const { camera } = useThree();
  const currentTarget = useRef(new THREE.Vector3(...walkStops[0].target));
  const lastVisit = useRef(visit);
  const destination = walkStops.find((stop) => stop.id === viewId) || walkStops[0];
  useFrame((_, delta) => {
    const step = lastVisit.current === visit ? 1 - Math.exp(-2.5 * delta) : 1;
    lastVisit.current = visit;
    camera.position.lerp(new THREE.Vector3(...destination.position), step);
    currentTarget.current.lerp(new THREE.Vector3(...destination.target), step);
    camera.lookAt(currentTarget.current);
    if (Math.abs(camera.fov - destination.fov) > 0.01) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, destination.fov, step);
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
