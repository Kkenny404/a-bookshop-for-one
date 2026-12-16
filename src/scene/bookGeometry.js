const BINDING_PROFILES = {
  paperback: {
    boardWidthRatio: 0.08,
    maxBoardThickness: 0.026,
    overhangWidthRatio: 0.025,
    overhangBoardRatio: 0.22,
    depthLipRatio: 0.2,
    heightLipRatio: 0.8,
    radiusBoardRatio: 0.28,
    radiusOverhangRatio: 1,
  },
  hardcover: {
    boardWidthRatio: 0.12,
    maxBoardThickness: 0.045,
    overhangWidthRatio: 0.045,
    overhangBoardRatio: 0.36,
    depthLipRatio: 0.4,
    heightLipRatio: 1.2,
    radiusBoardRatio: 0.48,
    radiusOverhangRatio: 1.35,
  },
};

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function positiveOr(value, fallback) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function bindingProfile(bindingStyle) {
  return bindingStyle === "paperback" ? BINDING_PROFILES.paperback : BINDING_PROFILES.hardcover;
}

/**
 * Converts catalog dimensions and binding metadata into render-ready geometry.
 * Optional overrides belong in data, so the renderer never branches on book ids.
 */
export function deriveBookGeometry(object) {
  const width = positiveOr(object.dimensions?.width, 0.32);
  const height = positiveOr(object.dimensions?.height, 1.18);
  const depth = positiveOr(object.dimensions?.depth, 0.5);
  const profile = bindingProfile(object.bindingStyle);
  const overrides = object.visualOverrides?.geometry || {};

  const derivedBoardThickness = Math.min(profile.maxBoardThickness, width * profile.boardWidthRatio);
  const boardThickness = positiveOr(overrides.boardThickness, derivedBoardThickness);
  const derivedOverhang = Math.min(
    width * profile.overhangWidthRatio,
    boardThickness * profile.overhangBoardRatio
  );
  const coverOverhang = Math.max(0, finiteOr(overrides.coverOverhang, derivedOverhang));
  const coverDepth = positiveOr(
    overrides.coverDepth,
    depth + coverOverhang * profile.depthLipRatio
  );
  const coverHeight = positiveOr(
    overrides.coverHeight,
    height + coverOverhang * profile.heightLipRatio
  );
  const derivedRadius = Math.min(
    boardThickness * profile.radiusBoardRatio,
    coverOverhang * profile.radiusOverhangRatio
  );
  const coverRadius = Math.max(0.001, positiveOr(overrides.coverRadius, derivedRadius));

  return {
    width,
    height,
    depth,
    isPaperback: object.bindingStyle === "paperback",
    boardThickness,
    coverOverhang,
    coverDepth,
    coverHeight,
    coverRadius,
    pageWidth: Math.max(0.035, width - boardThickness * 1.55),
    pageHeight: Math.max(0.2, height - coverOverhang * 2.4),
    pageDepth: Math.max(0.08, depth - Math.min(0.08, depth * 0.16)),
    frontBoardPosition: [0, 0, depth / 2 - boardThickness / 2],
    frontCoverPosition: [width / 2 - boardThickness / 2, 0, 0],
    backCoverPosition: [-width / 2 + boardThickness / 2, 0, -0.01],
    coverArtPosition: [width / 2 + 0.003, 0, 0.012],
    pageBlockPosition: [0, 0, -0.012],
    bottomShadowPosition: [0, -height / 2 + 0.015, 0.02],
    bottomShadowSize: [Math.max(0.02, width - 0.03), 0.028, depth * 0.96],
    hitZone: {
      width: Math.max(24, width * 72),
      height: Math.max(84, height * 72),
      position: [0, 0, depth / 2 + 0.035],
    },
  };
}

