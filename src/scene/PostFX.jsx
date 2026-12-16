import { Bloom, DepthOfField, EffectComposer } from "@react-three/postprocessing";
import React, { useMemo } from "react";

// GPU post-processing pass. Bloom gives the lamp, window daylight, and emissive
// details real light spill; a gentle depth-of-field focused on each view's look
// point separates foreground/background the way a lens does — the two cues the
// raw render couldn't provide. All parameters come from the atmosphere preset so
// the mood stays art-directable.
export default function PostFX({ postfx, focusPoint, quality }) {
  const target = useMemo(() => (focusPoint ? [...focusPoint] : undefined), [focusPoint?.[0], focusPoint?.[1], focusPoint?.[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!postfx || !quality.postprocessing.enabled) return null;
  const bloom = postfx.bloom;
  const dof = postfx.dof;

  return (
    <EffectComposer multisampling={quality.postprocessing.multisampling} disableNormalPass>
      {dof ? (
        <DepthOfField
          target={target}
          worldFocusRange={dof.worldFocusRange ?? 2.5}
          bokehScale={dof.bokehScale ?? 2.5}
        />
      ) : (
        <></>
      )}
      {bloom ? (
        <Bloom
          intensity={bloom.intensity ?? 0.5}
          luminanceThreshold={bloom.threshold ?? 0.6}
          luminanceSmoothing={bloom.smoothing ?? 0.2}
          radius={bloom.radius ?? 0.6}
          mipmapBlur
        />
      ) : (
        <></>
      )}
    </EffectComposer>
  );
}
