export const DEFAULT_RENDER_QUALITY = Object.freeze({
  dpr: [1, 1.5],
  antialias: true,
  keyShadowMapSize: 2048,
  lampShadowMapSize: 512,
  contactShadows: { resolution: 512, frames: 1 },
  precipitationDensity: 0.75,
  postprocessing: { enabled: true, multisampling: 2 },
});

export function resolveAtmosphere(atmosphereSystem, presetId) {
  return (
    atmosphereSystem.presets.find((preset) => preset.id === presetId) ??
    atmosphereSystem.presets.find((preset) => preset.id === atmosphereSystem.defaultPresetId) ??
    atmosphereSystem.presets[0]
  );
}

export function resolveRenderQuality(config = {}) {
  return {
    ...DEFAULT_RENDER_QUALITY,
    ...config,
    contactShadows: {
      ...DEFAULT_RENDER_QUALITY.contactShadows,
      ...config.contactShadows,
    },
    postprocessing: {
      ...DEFAULT_RENDER_QUALITY.postprocessing,
      ...config.postprocessing,
    },
  };
}
