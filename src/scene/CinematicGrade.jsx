import React from "react";

// A screen-space grade layer that sits above the 3D canvas. Postprocessing
// (bloom/DoF/vignette as GPU passes) isn't a dependency here, and doing the
// grade in the DOM keeps art direction fully decoupled from the WebGL book
// pipeline: this component never touches the scene graph.
//
// It contributes the three cheap-but-decisive cinematic cues the raw render
// lacks: a vignette to hold the eye, a subtle top/bottom colour wash for tonal
// depth, and fine film grain to break up flat gradients.
export default function CinematicGrade({ grade }) {
  if (!grade) return null;

  const vignette = `radial-gradient(120% 100% at 50% 42%, rgba(${grade.vignetteColor}, 0) 45%, rgba(${grade.vignetteColor}, ${grade.vignette}) 100%)`;
  const wash = `linear-gradient(180deg, rgba(${grade.tintTop}) 0%, rgba(0,0,0,0) 42%, rgba(0,0,0,0) 62%, rgba(${grade.tintBottom}) 100%)`;

  return (
    <div className="cinematic-grade" aria-hidden="true">
      <div className="grade-wash" style={{ backgroundImage: wash }} />
      <div className="grade-vignette" style={{ backgroundImage: vignette }} />
      <div className="grade-grain" style={{ opacity: grade.grain }} />
    </div>
  );
}
