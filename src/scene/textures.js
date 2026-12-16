import * as THREE from "three";
import { materialPalettes } from "../data/palettes";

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

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function textureFromCanvas(canvas, repeat = [1, 1]) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  return texture;
}

function drawGrain(ctx, width, height, rng, alpha = 0.1, count = 1800) {
  ctx.globalAlpha = alpha;
  for (let index = 0; index < count; index += 1) {
    const value = rng() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgb(${value}, ${value}, ${value})`;
    ctx.fillRect(rng() * width, rng() * height, rng() > 0.88 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
}

function drawEmblem(ctx, emblem, x, y, size, color) {
  const mark = emblem || "crest-spine";
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.045);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (mark === "seal-spine" || mark === "spark") {
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2;
      const radius = i % 2 ? size * 0.34 : size * 0.43;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.19, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mark === "double-rule" || mark === "leaf") {
    ctx.beginPath();
    ctx.moveTo(-size * 0.36, -size * 0.2);
    ctx.bezierCurveTo(-size * 0.08, -size * 0.45, size * 0.34, -size * 0.28, size * 0.3, size * 0.18);
    ctx.bezierCurveTo(size * 0.03, size * 0.32, -size * 0.2, size * 0.28, -size * 0.36, -size * 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.26, size * 0.08);
    ctx.lineTo(size * 0.22, -size * 0.16);
    ctx.stroke();
  } else if (mark === "paw") {
    for (const [px, py, r] of [
      [0, 0.13, 0.2],
      [-0.22, -0.08, 0.11],
      [-0.07, -0.2, 0.1],
      [0.1, -0.2, 0.1],
      [0.25, -0.08, 0.1],
    ]) {
      ctx.beginPath();
      ctx.ellipse(px * size, py * size, r * size, r * size * 1.24, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mark === "flame") {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.43);
    ctx.bezierCurveTo(size * 0.28, -size * 0.08, size * 0.18, size * 0.28, 0, size * 0.42);
    ctx.bezierCurveTo(-size * 0.34, size * 0.12, -size * 0.15, -size * 0.12, 0, -size * 0.43);
    ctx.fill();
  } else if (mark === "key") {
    ctx.beginPath();
    ctx.arc(-size * 0.2, -size * 0.04, size * 0.17, 0, Math.PI * 2);
    ctx.moveTo(-size * 0.02, -size * 0.04);
    ctx.lineTo(size * 0.36, -size * 0.04);
    ctx.moveTo(size * 0.18, -size * 0.04);
    ctx.lineTo(size * 0.18, size * 0.14);
    ctx.moveTo(size * 0.3, -size * 0.04);
    ctx.lineTo(size * 0.3, size * 0.08);
    ctx.stroke();
  } else if (mark === "moon") {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.34, Math.PI * 0.22, Math.PI * 1.64);
    ctx.bezierCurveTo(-size * 0.04, size * 0.12, size * 0.08, -size * 0.22, size * 0.24, -size * 0.28);
    ctx.stroke();
  } else if (mark === "wave") {
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const y = (i - 1) * size * 0.13;
      ctx.moveTo(-size * 0.42, y);
      ctx.bezierCurveTo(-size * 0.18, y - size * 0.18, size * 0.04, y + size * 0.18, size * 0.42, y);
    }
    ctx.stroke();
  } else if (mark === "wallpaper") {
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc((i - 2) * size * 0.16, Math.sin(i) * size * 0.08, size * 0.14, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (mark === "figure") {
    ctx.beginPath();
    ctx.arc(0, -size * 0.24, size * 0.11, 0, Math.PI * 2);
    ctx.moveTo(0, -size * 0.1);
    ctx.lineTo(0, size * 0.24);
    ctx.moveTo(-size * 0.23, size * 0.02);
    ctx.lineTo(size * 0.23, size * 0.02);
    ctx.stroke();
  } else if (mark === "index") {
    ctx.strokeRect(-size * 0.34, -size * 0.28, size * 0.68, size * 0.56);
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.2, -size * 0.12 + i * size * 0.12);
      ctx.lineTo(size * 0.2, -size * 0.12 + i * size * 0.12);
      ctx.stroke();
    }
  } else if (mark === "room") {
    ctx.strokeRect(-size * 0.32, -size * 0.26, size * 0.64, size * 0.48);
    ctx.beginPath();
    ctx.moveTo(-size * 0.32, -size * 0.26);
    ctx.lineTo(0, -size * 0.43);
    ctx.lineTo(size * 0.32, -size * 0.26);
    ctx.stroke();
  } else if (mark === "slender-tool") {
    ctx.fillRect(-size * 0.3, -size * 0.36, size * 0.6, size * 0.09);
    ctx.fillRect(-size * 0.22, size * 0.27, size * 0.44, size * 0.09);
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(i * size * 0.15 - size * 0.025, -size * 0.23, size * 0.05, size * 0.44);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.43);
    ctx.lineTo(size * 0.34, -size * 0.12);
    ctx.lineTo(size * 0.22, size * 0.38);
    ctx.lineTo(0, size * 0.22);
    ctx.lineTo(-size * 0.22, size * 0.38);
    ctx.lineTo(-size * 0.34, -size * 0.12);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

function fitTitle(ctx, title, maxWidth, startSize) {
  const words = title.toUpperCase().split(" ");
  for (let size = startSize; size >= 30; size -= 3) {
    ctx.font = `700 ${size}px Georgia, Times New Roman, serif`;
    const lines = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    if (lines.length <= 5) return { lines, size };
  }
  return { lines: [title.toUpperCase()], size: 30 };
}

export function makeClothTexture(baseColor, seed = "cloth") {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  const rng = createRng(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 160; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? "#ffffff" : "#000000";
    ctx.fillRect(i, 0, 1, 160);
    ctx.fillRect(0, i, 160, 1);
  }
  drawGrain(ctx, 160, 160, rng, 0.08, 520);
  return textureFromCanvas(canvas, [2.2, 3.2]);
}

export function makePaperTexture(seed = "paper") {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  const rng = createRng(seed);

  ctx.fillStyle = "#e9dec8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 0.16;
  for (let y = 8; y < canvas.height; y += 9) {
    ctx.fillStyle = y % 18 === 0 ? "#bda982" : "#fff5df";
    ctx.fillRect(0, y, canvas.width, 1);
  }
  drawGrain(ctx, 192, 192, rng, 0.08, 600);
  return textureFromCanvas(canvas, [1, 2.5]);
}

export function makeWoodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const rng = createRng("dark walnut shelf");
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#4b2f22");
  gradient.addColorStop(0.5, "#2e1c15");
  gradient.addColorStop(1, "#5b3a28");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.globalAlpha = 0.24;
  for (let y = 0; y < canvas.height; y += 7) {
    ctx.strokeStyle = rng() > 0.45 ? "#1d120d" : "#7a5135";
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y + rng() * 8);
    for (let x = 0; x < canvas.width; x += 52) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + rng() * 4) * 6);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return textureFromCanvas(canvas, [2.2, 1]);
}

export function makeSpineTexture(object) {
  const palette = materialPalettes[object.materialPalette] || materialPalettes.charcoal;
  const style = object.typographyStyle || object.visualTemplate;
  const isPaper = object.bindingStyle === "paperback";
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 1792;
  const ctx = canvas.getContext("2d");
  const rng = createRng(object.id);
  const w = canvas.width;
  const h = canvas.height;
  const foil = palette.foil;

  const base = ctx.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, "#100c09");
  base.addColorStop(0.09, palette.cloth);
  base.addColorStop(0.5, palette.cloth);
  base.addColorStop(0.91, palette.cloth);
  base.addColorStop(1, "#0c0907");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  if (isPaper) {
    ctx.fillStyle = palette.paper;
    ctx.fillRect(w * 0.08, 0, w * 0.84, h);
    ctx.fillStyle = palette.cloth;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(0, 0, w * 0.12, h);
    ctx.fillRect(w * 0.88, 0, w * 0.12, h);
    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = 0.13;
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? "#ffffff" : "#000000";
    ctx.fillRect(x, 0, 1, h);
  }
  for (let y = 0; y < h; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? "#ffffff" : "#000000";
    ctx.fillRect(0, y, w, 1);
  }
  drawGrain(ctx, w, h, rng, 0.08, 5200);

  const inset = object.type === "tool" || object.type === "stationery" ? 84 : style === "paperback-minimal" ? 98 : 70;
  ctx.strokeStyle = foil;
  ctx.fillStyle = foil;
  ctx.lineWidth = object.visualTemplate === "notebook-band" ? 0 : 7;
  if (object.visualTemplate === "framed-title" || object.visualTemplate === "crest-spine") {
    roundedRect(ctx, inset, 86, w - inset * 2, h - 172, 18);
    ctx.stroke();
  }
  if (object.visualTemplate === "double-rule" || object.visualTemplate === "seal-spine") {
    ctx.lineWidth = 5;
    ctx.strokeRect(inset, 98, w - inset * 2, h - 196);
    ctx.globalAlpha = 0.72;
    ctx.strokeRect(inset + 30, 142, w - (inset + 30) * 2, h - 284);
    ctx.globalAlpha = 1;
  }
  if (object.visualTemplate === "notebook-band") {
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, h * 0.18, w, h * 0.075);
    ctx.fillRect(0, h * 0.75, w, h * 0.055);
    ctx.globalAlpha = 1;
  }
  if (style === "publisher-strip" || style === "reference-block") {
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = foil;
    ctx.fillRect(w * 0.1, h * 0.08, w * 0.08, h * 0.84);
    ctx.fillRect(w * 0.82, h * 0.08, w * 0.08, h * 0.84);
    ctx.globalAlpha = 1;
  }
  if (style === "hero-cover" || style === "large-title") {
    ctx.globalAlpha = 0.16;
    drawEmblem(ctx, object.emblem || object.visualTemplate, w / 2, h * 0.2, 245, foil);
    ctx.globalAlpha = 1;
  }

  drawEmblem(ctx, object.emblem || object.visualTemplate, w / 2, 250, 122, foil);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 226, 160, 0.2)";
  ctx.shadowBlur = 8;
  const { lines, size } = fitTitle(ctx, object.title, w * (style === "narrow-vertical" ? 0.52 : 0.7), object.type === "tool" ? 48 : style === "large-title" ? 92 : 74);
  ctx.font = `700 ${size}px Georgia, Times New Roman, serif`;
  ctx.fillStyle = foil;
  const lineHeight = size * 1.04;
  const titleStart = h * 0.43 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    ctx.fillText(line, w / 2, titleStart + index * lineHeight);
  });
  ctx.shadowBlur = 0;
  ctx.font = "500 34px Georgia, Times New Roman, serif";
  ctx.globalAlpha = 0.86;
  ctx.fillText(object.maker.toUpperCase(), w / 2, h * 0.66);
  if (style === "vertical-serif" || style === "narrow-vertical") {
    ctx.save();
    ctx.translate(w * 0.18, h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.globalAlpha = 0.74;
    ctx.font = "600 31px Georgia, Times New Roman, serif";
    ctx.fillText(object.maker.toUpperCase(), 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 0.76;
  ctx.font = "700 26px Georgia, Times New Roman, serif";
  ctx.fillText(object.type.toUpperCase(), w / 2, h - 168);

  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(inset + 42, h * 0.285);
  ctx.lineTo(w - inset - 42, h * 0.285);
  ctx.moveTo(inset + 42, h * 0.735);
  ctx.lineTo(w - inset - 42, h * 0.735);
  ctx.stroke();
  ctx.globalAlpha = 1;

  return textureFromCanvas(canvas);
}

export function makeCoverTexture(object) {
  const palette = materialPalettes[object.materialPalette] || materialPalettes.charcoal;
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1400;
  const ctx = canvas.getContext("2d");
  const rng = createRng(`${object.id}:cover`);
  const w = canvas.width;
  const h = canvas.height;
  const foil = palette.foil;
  const style = object.typographyStyle || object.visualTemplate;
  const isPaper = object.bindingStyle === "paperback" || style === "paperback-minimal";

  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, isPaper ? palette.paper : palette.cloth);
  base.addColorStop(0.55, isPaper ? "#f0e4cc" : palette.cloth);
  base.addColorStop(1, isPaper ? "#c9b993" : "#10100d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = isPaper ? 0.06 : 0.1;
  for (let x = 0; x < w; x += 5) {
    ctx.fillStyle = x % 10 === 0 ? "#ffffff" : "#000000";
    ctx.fillRect(x, 0, 1, h);
  }
  for (let y = 0; y < h; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? "#ffffff" : "#000000";
    ctx.fillRect(0, y, w, 1);
  }
  drawGrain(ctx, w, h, rng, isPaper ? 0.05 : 0.08, 5200);

  if (style === "hero-cover") {
    ctx.fillStyle = "#18110d";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palette.cloth;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(42, 42, w - 84, h - 84);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#f1e8d2";
    drawEmblem(ctx, object.emblem, w / 2, h * 0.34, 260, "#f1e8d2");
  }

  if (style === "essay-modern" || style === "paperback-minimal") {
    ctx.fillStyle = "rgba(246, 238, 222, 0.88)";
    ctx.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.5);
    ctx.fillStyle = palette.cloth;
    ctx.globalAlpha = 0.94;
    ctx.fillRect(w * 0.12, h * 0.62, w * 0.76, h * 0.18);
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = style === "hero-cover" ? "#f1e8d2" : foil;
  ctx.lineWidth = 10;
  roundedRect(ctx, 70, 78, w - 140, h - 156, 26);
  ctx.stroke();
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  roundedRect(ctx, 112, 122, w - 224, h - 244, 18);
  ctx.stroke();
  ctx.globalAlpha = 1;

  drawEmblem(ctx, object.emblem || object.visualTemplate, w / 2, style === "hero-cover" ? h * 0.36 : 360, style === "hero-cover" ? 250 : 150, style === "hero-cover" ? "#f1e8d2" : foil);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = style === "hero-cover" ? "#f1e8d2" : foil;
  ctx.shadowColor = "rgba(255, 226, 160, 0.2)";
  ctx.shadowBlur = 10;
  const { lines, size } = fitTitle(ctx, object.title, w * 0.68, style === "large-title" ? 106 : style === "hero-cover" ? 88 : 78);
  ctx.font = `700 ${size}px Georgia, Times New Roman, serif`;
  const lineHeight = size * 1.02;
  const titleY = style === "hero-cover" ? h * 0.66 : h * 0.55;
  lines.forEach((line, index) => {
    ctx.fillText(line, w / 2, titleY + (index - (lines.length - 1) / 2) * lineHeight);
  });
  ctx.shadowBlur = 0;
  ctx.font = "500 40px Georgia, Times New Roman, serif";
  ctx.fillText(object.maker.toUpperCase(), w / 2, h * 0.78);

  ctx.globalAlpha = 0.35;
  const edge = ctx.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, "#000000");
  edge.addColorStop(0.14, "rgba(0,0,0,0)");
  edge.addColorStop(0.84, "rgba(255,255,255,0.1)");
  edge.addColorStop(1, "#000000");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  return textureFromCanvas(canvas);
}
