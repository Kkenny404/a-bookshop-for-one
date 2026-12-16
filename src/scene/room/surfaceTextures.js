import * as THREE from "three";

// Procedural surface textures for the room *shell and furniture* only.
// These are deliberately separate from the book Book-Factory textures in
// scene/textures.js: art direction for the space must be swappable without
// touching how books are drawn.

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seedText) {
  let seed = hashString(seedText) || 1;
  return () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toTexture(canvas, repeat = [1, 1]) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  return texture;
}

// Soft blotchy value noise — the key to killing the flat-fill "primitive" look.
// Large low-frequency stains + a fine speckle give plaster/paint its life.
function paintNoise(ctx, w, h, rng, { blotches = 26, blotchAlpha = 0.05, speckle = 2600, speckleAlpha = 0.03 }) {
  for (let i = 0; i < blotches; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    const r = (0.12 + rng() * 0.28) * w;
    const dark = rng() > 0.5;
    const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, dark ? `rgba(0,0,0,${blotchAlpha})` : `rgba(255,255,255,${blotchAlpha})`);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalAlpha = speckleAlpha;
  for (let i = 0; i < speckle; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? "#ffffff" : "#000000";
    ctx.fillRect(rng() * w, rng() * h, 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function makePlasterTexture(baseColor, seed = "plaster") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rng = createRng(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);
  // Only soft, seamless blotches + fine speckle. No directional wash — that
  // tiles into visible horizontal bands across a large wall.
  paintNoise(ctx, 512, 512, rng, { blotches: 34, blotchAlpha: 0.035, speckle: 3400, speckleAlpha: 0.02 });
  return toTexture(canvas, [2.4, 1.4]);
}

export function makePlankFloorTexture(baseColor, seed = "floor") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const rng = createRng(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 1024, 1024);

  const plankH = 150;
  for (let y = 0; y < 1024; y += plankH) {
    // Per-plank tone variation.
    const shade = 0.9 + rng() * 0.2;
    ctx.fillStyle = `rgba(0,0,0,${(1 - shade) * 0.5})`;
    ctx.fillRect(0, y, 1024, plankH);

    // Long grain streaks.
    ctx.globalAlpha = 0.16;
    for (let g = 0; g < 22; g += 1) {
      ctx.strokeStyle = rng() > 0.5 ? "#000000" : "#ffffff";
      ctx.lineWidth = 0.6 + rng() * 1.2;
      const gy = y + rng() * plankH;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 1024; x += 64) {
        ctx.lineTo(x, gy + Math.sin(x * 0.01 + rng() * 6) * 3);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Board seam (dark gap between planks) + a subtle highlight lip.
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, y, 1024, 2);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(0, y + 2, 1024, 1);

    // Stagger vertical butt-joints so it doesn't tile obviously.
    const joints = 2 + Math.floor(rng() * 2);
    for (let j = 0; j < joints; j += 1) {
      const jx = rng() * 1024;
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.fillRect(jx, y, 1.5, plankH);
    }
  }
  paintNoise(ctx, 1024, 1024, rng, { blotches: 18, blotchAlpha: 0.05, speckle: 5200, speckleAlpha: 0.02 });
  return toTexture(canvas, [3, 3]);
}

export function makeRugTexture(base, accent, seed = "rug") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rng = createRng(seed);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Nested borders — reads as a woven/kilim rug rather than a colored plane.
  const borders = [
    [18, accent, 10],
    [40, base, 6],
    [58, accent, 3],
  ];
  for (const [inset, color, lw] of borders) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.globalAlpha = 0.85;
    ctx.strokeRect(inset, inset, 512 - inset * 2, 512 - inset * 2);
  }
  ctx.globalAlpha = 1;

  // Faint central medallion diamonds.
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const s = 120 + i * 46;
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Woven pile speckle + gentle wear.
  paintNoise(ctx, 512, 512, rng, { blotches: 22, blotchAlpha: 0.06, speckle: 8000, speckleAlpha: 0.05 });
  return toTexture(canvas, [1, 1]);
}

export function makeUpholsteryTexture(baseColor, seed = "upholstery") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const rng = createRng(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  // Fine woven weft/warp so fabric catches light softly.
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 256; i += 3) {
    ctx.fillStyle = i % 6 === 0 ? "#ffffff" : "#000000";
    ctx.fillRect(i, 0, 1, 256);
    ctx.fillRect(0, i, 256, 1);
  }
  ctx.globalAlpha = 1;
  paintNoise(ctx, 256, 256, rng, { blotches: 12, blotchAlpha: 0.05, speckle: 2200, speckleAlpha: 0.04 });
  return toTexture(canvas, [3, 3]);
}
