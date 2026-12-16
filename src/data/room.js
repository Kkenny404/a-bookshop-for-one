// Room definition.
//
// Two concerns live here and are intentionally kept apart:
//   1. STRUCTURE  — dimensions, where the shelf/window/nook physically are,
//                   and the semantic camera anchors (spatial roles).
//   2. ATMOSPHERE — how the same structure is lit, coloured, graded, and what
//                   the world outside looks like. Every atmosphere preset is a
//                   complete art-direction description of the space.
//
// The split lets a future "make this feel like an old bookstore at 4pm in
// winter" instruction rewrite only `atmosphereSystem` while books, memories,
// and the room's bones stay put.

export const room = {
  id: "quiet-room-v1",
  name: "Quiet Reading Room",
  // Intimate study proportions. A low ceiling is doing a lot of the work of
  // making the space feel personal rather than like a hall.
  dimensions: { width: 8.2, depth: 7.0, height: 3.2 },
  // Renderer capability budget. This is deliberately separate from atmosphere:
  // mood presets describe art direction; quality describes GPU cost.
  renderQuality: {
    dpr: [1, 1.5],
    antialias: true,
    keyShadowMapSize: 2048,
    lampShadowMapSize: 512,
    contactShadows: { resolution: 512, frames: 1 },
    precipitationDensity: 0.75,
    postprocessing: { enabled: true, multisampling: 2 },
  },
  spaces: [
    {
      spaceId: "main-shelf",
      // Against the back wall, weighted left so the reading nook and window
      // can own the right of every composition.
      position: [-0.9, 0, -3.05],
      rotation: 0,
      // The shelf + book system was authored at a large scale (books ~1.3m
      // tall) that suited the original tall room. One uniform scale fits it
      // to the intimate 3.2m-ceiling study without touching the packing or
      // book geometry — everything downstream is relative units.
      scale: 0.42,
    },
  ],
  fixtures: {
    // Window on the right wall, low enough to sit behind the reading nook and
    // rake afternoon light across it.
    window: { wall: "right", center: [4.02, 1.5, 0.55], size: [0.14, 1.95, 2.0] },
    // A curated reading nook rather than a desk + sofa. Everything here has a
    // reason to be where it is: chair faces into the room, lamp lights the
    // chair, table sits at the reading hand.
    nook: {
      // Tucked into the back-right corner (right wall × back wall): the chair
      // sits into the corner and faces out toward the room, the lamp beside it
      // toward the window. Reads as a settled reading corner, not floating
      // furniture. The plant stays by the window where it gets its light.
      rug: { position: [2.35, 0.02, -1.55], size: [3.2, 3.4], rotation: 0 },
      armchair: { position: [3.0, 0, -2.35], rotation: -0.78 },
      lamp: { position: [3.66, 0, -1.4] },
      sideTable: { position: [2.05, 0, -1.9], rotation: 0 },
      stackedBooks: { position: [2.02, 0.56, -1.9] },
      mug: { position: [2.24, 0.58, -1.68] },
      plant: { position: [3.5, 0, 0.75] },
    },
  },
  cameraSystem: {
    defaultAnchorId: "room",
    anchors: [
      {
        id: "room",
        label: "Room",
        purpose: "atmosphere",
        // Seated, inside the room, near the front-left corner looking across
        // the rug toward the lamp-lit reading corner with cold window light
        // beyond. A tighter fov (was 80) stops the space reading as a small box.
        position: [-1.55, 1.5, 2.8],
        target: [2.55, 1.05, -1.4],
        fov: 52,
        transition: { damping: 1.7 },
      },
      {
        id: "bookshelf",
        label: "Bookshelf",
        purpose: "book-interaction",
        position: [-0.9, 1.05, -0.35],
        target: [-0.9, 1.0, -2.85],
        fov: 46,
        transition: { damping: 2.15 },
      },
      {
        id: "window",
        label: "Window",
        purpose: "environment",
        // Low and close so the glass fills the frame and the eye goes outside.
        position: [1.75, 1.35, 0.9],
        target: [4.1, 1.55, 0.55],
        fov: 50,
        transition: { damping: 1.8 },
      },
    ],
    selectionFocus: {
      offset: [0.05, 0.12, 1.25],
      fov: 32,
      damping: 3.4,
    },
  },
  atmosphereSystem: {
    defaultPresetId: "winter-afternoon",
    presets: [
      {
        id: "winter-afternoon",
        label: "Winter afternoon",
        background: "#12100c",
        exposure: 1.0,
        fog: { color: "#1c1a15", near: 6.5, far: 20 },
        environment: { preset: "apartment", intensity: 0.16 },
        surfaces: {
          floor: "#6b4d38",
          wall: "#b9ab93",
          wallShaded: "#94886f",
          ceiling: "#4a4438",
          trim: "#5a4234",
          rug: { base: "#7a4b3c", accent: "#caa279" },
          upholstery: "#8f7a63",
          wood: "#5a3c2a",
        },
        lights: {
          hemisphere: { sky: "#cdd7dc", ground: "#4a3a2c", intensity: 0.55 },
          // The motivated key: cold daylight through the window.
          key: { position: [5.4, 3.2, 1.2], intensity: 2.6, color: "#dbe7ea" },
          fill: { position: [-3.0, 2.6, 2.4], intensity: 0.32, color: "#c08a58" },
          lamp: { intensity: 6.0, distance: 5.2, color: "#ffc074" },
        },
        window: { pane: "#c6d6d8", glow: "#b7cfd2", glowIntensity: 0.5 },
        postfx: {
          bloom: { intensity: 0.5, threshold: 0.62, smoothing: 0.2, radius: 0.62 },
          dof: { bokehScale: 2.6, worldFocusRange: 2.4 },
        },
        outside: {
          skyTop: "#a9b7c0",
          skyBottom: "#e4e7e3",
          haze: "#dfe3e0",
          hills: "#8e979d",
          hillsFar: "#a9b1b5",
          precip: "snow",
          precipColor: "#f3f6f7",
          glow: 0.9,
        },
        grade: {
          vignette: 0.55,
          vignetteColor: "10, 8, 5",
          tintTop: "42, 46, 44, 0.10",
          tintBottom: "20, 12, 6, 0.30",
          grain: 0.05,
        },
      },
      {
        id: "late-evening",
        label: "Late evening",
        background: "#08090d",
        exposure: 0.98,
        fog: { color: "#0d0f15", near: 5.5, far: 18 },
        environment: { preset: "night", intensity: 0.08 },
        surfaces: {
          floor: "#4a3628",
          wall: "#6f6656",
          wallShaded: "#524b3f",
          ceiling: "#2b2820",
          trim: "#40301f",
          rug: { base: "#5c3730", accent: "#9c7a55" },
          upholstery: "#6d5b49",
          wood: "#432c1e",
        },
        lights: {
          hemisphere: { sky: "#4a5978", ground: "#2a2016", intensity: 0.3 },
          key: { position: [5.4, 3.2, 1.2], intensity: 0.9, color: "#7d94c0" },
          fill: { position: [-3.0, 2.6, 2.4], intensity: 0.22, color: "#a5673a" },
          lamp: { intensity: 8.5, distance: 6.0, color: "#ffb257" },
        },
        window: { pane: "#1e2c42", glow: "#3d5578", glowIntensity: 0.42 },
        postfx: {
          bloom: { intensity: 0.95, threshold: 0.48, smoothing: 0.26, radius: 0.72 },
          dof: { bokehScale: 3.0, worldFocusRange: 2.2 },
        },
        outside: {
          skyTop: "#0e1526",
          skyBottom: "#2b3350",
          haze: "#39415e",
          hills: "#121826",
          hillsFar: "#1c2438",
          precip: "snow-light",
          precipColor: "#c9d3e6",
          glow: 0.5,
        },
        grade: {
          vignette: 0.68,
          vignetteColor: "4, 5, 9",
          tintTop: "30, 40, 66, 0.12",
          tintBottom: "8, 6, 10, 0.38",
          grain: 0.06,
        },
      },
    ],
  },
};
