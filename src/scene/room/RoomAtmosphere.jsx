import { Environment } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import React, { useEffect } from "react";

export default function RoomAtmosphere({ preset, quality, localOnly = false }) {
  const { gl } = useThree();
  const lights = preset.lights;

  useEffect(() => {
    gl.toneMappingExposure = preset.exposure;
  }, [gl, preset.exposure]);

  return (
    <>
      <color attach="background" args={[preset.background]} />
      <fog attach="fog" args={[preset.fog.color, preset.fog.near, preset.fog.far]} />

      {/* Soft, directionless base fill — sky above, warm floor bounce below.
          Removes the black-void ceiling and the dead-flat matte look without
          washing out the motivated light. */}
      <hemisphereLight
        args={[lights.hemisphere.sky, lights.hemisphere.ground, lights.hemisphere.intensity]}
      />

      {/* The motivated key: daylight through the window. Wide, soft shadow
          frustum so furniture casts gentle grounded shadows. */}
      <directionalLight
        position={lights.key.position}
        intensity={lights.key.intensity}
        color={lights.key.color}
        castShadow
        shadow-mapSize={[quality.keyShadowMapSize, quality.keyShadowMapSize]}
        shadow-radius={7}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-3}
      />

      {/* Cool/warm counter-fill from the open side of the room so shadow sides
          of objects don't go dead black. Deliberately not a shadow caster. */}
      <pointLight
        position={lights.fill.position}
        intensity={lights.fill.intensity}
        color={lights.fill.color}
        distance={12}
        decay={2}
      />

      {!localOnly ? <Environment preset={preset.environment.preset} environmentIntensity={preset.environment.intensity} /> : null}
    </>
  );
}
