// paint.js — the three painted scenes. Everything is drawn in code on a
// 960x540 canvas: layered gradients, silhouettes, seeded brush texture and
// lamplight glow. No image files. Each painter reads the story flags so the
// world visibly changes: the sky darkens, the mail boat creeps closer, the
// drawer stands open, the great lamp finally turns its beam.

export const STAGE_W = 960;
export const STAGE_H = 540;

// Deterministic random source so texture never flickers between frames.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(colorA, colorB, t) {
  const a = hexToRgb(colorA);
  const b = hexToRgb(colorB);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r},${g},${bl})`;
}

export function withAlpha(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function vGradient(ctx, y0, y1, stops) {
  const grad = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  return grad;
}

export function glow(ctx, x, y, radius, color, alpha) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, withAlpha(color, alpha));
  grad.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A shared grain tile, painted once, laid over every scene at low alpha so
// flat gradients read as pigment on paper.
let grainPattern = null;
function grain(ctx) {
  if (!grainPattern) {
    const tile = document.createElement("canvas");
    tile.width = 180;
    tile.height = 180;
    const tctx = tile.getContext("2d");
    const rand = seededRandom(20261206);
    const img = tctx.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.floor(rand() * 90);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    tctx.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(tile, "repeat");
  }
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.restore();
}

function vignette(ctx, strength = 0.34) {
  const grad = ctx.createRadialGradient(480, 262, 300, 480, 270, 680);
  grad.addColorStop(0, "rgba(6,8,18,0)");
  grad.addColorStop(1, `rgba(6,8,18,${strength})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
}

// Short horizontal brush strokes in a band, seeded so they sit still.
function brushBand(ctx, seed, y0, y1, count, colors, alpha) {
  const rand = seededRandom(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const x = rand() * STAGE_W;
    const y = y0 + rand() * (y1 - y0);
    const len = 18 + rand() * 70;
    ctx.strokeStyle = colors[Math.floor(rand() * colors.length)];
    ctx.lineWidth = 2 + rand() * 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

function stars(ctx, t, amount) {
  if (amount <= 0.02) return;
  const rand = seededRandom(777);
  ctx.save();
  for (let i = 0; i < 130; i++) {
    const x = rand() * STAGE_W;
    const y = rand() * 240;
    const twinkle = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 1.93);
    ctx.globalAlpha = amount * twinkle * (0.35 + rand() * 0.65);
    ctx.fillStyle = "#eef2ff";
    const r = rand() < 0.12 ? 1.8 : 1.05;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function gull(ctx, x, y, scale, flap, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  const lift = Math.sin(flap) * 5;
  ctx.beginPath();
  ctx.moveTo(-13, lift);
  ctx.quadraticCurveTo(-5, -4 - lift * 0.4, 0, 0);
  ctx.quadraticCurveTo(5, -4 - lift * 0.4, 13, lift);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- shore ---

export function paintShore(ctx, t, view) {
  const night = view.night;
  // Sky: amber dusk sinking into indigo as the evening wears on.
  ctx.fillStyle = vGradient(ctx, 0, 310, [
    [0, mix("#2c3a6e", "#0d1430", night)],
    [0.45, mix("#6a5a8e", "#232c55", night)],
    [0.78, mix("#d98a5e", "#5e4a63", night)],
    [1, mix("#f7c873", "#8a5f52", night)],
  ]);
  ctx.fillRect(0, 0, STAGE_W, 312);
  stars(ctx, t, night * 0.9);

  // The setting sun, sinking and reddening.
  const sunX = 268;
  const sunY = lerp(252, 306, night);
  glow(ctx, sunX, sunY, 150, "#ffb84d", 0.5 - night * 0.32);
  ellipse(ctx, sunX, sunY, 34, 34, mix("#ffe3a3", "#e88a4e", night));

  // Cloud banks, drifting slowly, darkening with the storm.
  const rand = seededRandom(41);
  for (let i = 0; i < 9; i++) {
    const baseX = rand() * 1100 - 70;
    const y = 36 + rand() * 150;
    const w = 130 + rand() * 220;
    const drift = ((t * (2.2 + i * 0.35) + baseX) % 1180) - 110;
    const shade = mix("#8d7bb0", "#2a3358", night);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ellipse(ctx, drift, y, w / 2, 13 + rand() * 8, shade);
    ellipse(ctx, drift + w * 0.22, y - 9, w / 3.2, 11, shade);
    ctx.globalAlpha = 0.35;
    ellipse(ctx, drift, y + 9, w / 2.1, 7, mix("#f2b183", "#4a3f5e", night));
    ctx.restore();
  }

  // Distant headland, left.
  ctx.fillStyle = mix("#4a4a72", "#1c2342", night);
  ctx.beginPath();
  ctx.moveTo(0, 312);
  ctx.quadraticCurveTo(70, 262, 168, 282);
  ctx.quadraticCurveTo(240, 296, 300, 312);
  ctx.closePath();
  ctx.fill();

  // The sea.
  ctx.fillStyle = vGradient(ctx, 308, 420, [
    [0, mix("#7d6a8e", "#2c3560", night)],
    [0.25, mix("#4d5f8e", "#1e2a4e", night)],
    [1, mix("#2e4470", "#16223f", night)],
  ]);
  ctx.fillRect(0, 308, STAGE_W, 118);

  // Sun glitter path on the water.
  const glitter = seededRandom(99);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const y = 312 + glitter() * 96;
    const spread = 14 + (y - 312) * 0.85;
    const x = sunX + (glitter() - 0.5) * 2 * spread + Math.sin(t * 1.4 + i) * 4;
    const len = 8 + glitter() * 30;
    ctx.globalAlpha = (0.5 - night * 0.36) * (0.35 + glitter() * 0.65);
    ctx.strokeStyle = "#ffd98f";
    ctx.lineWidth = 1.6 + glitter() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
  ctx.restore();

  // Wave lines rolling in.
  ctx.save();
  ctx.lineCap = "round";
  for (let row = 0; row < 5; row++) {
    const y = 330 + row * 19;
    ctx.globalAlpha = 0.16 + row * 0.05;
    ctx.strokeStyle = "#cfe0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= STAGE_W; x += 24) {
      const yy = y + Math.sin(x * 0.02 + t * (1.1 + row * 0.16) + row * 2.1) * 2.6;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();

  paintMailBoat(ctx, t, view);
  paintShoreGround(ctx, t, view);
  paintLighthouse(ctx, t, view);
  paintRowboat(ctx, t, view);

  // Gulls wheeling home before the storm.
  for (let i = 0; i < 5; i++) {
    const gx = ((t * (14 + i * 3) + i * 230) % 1120) - 80;
    const gy = 96 + i * 26 + Math.sin(t * 0.7 + i * 2) * 12;
    gull(ctx, gx, gy, 0.8 + i * 0.12, t * 6 + i * 1.7, mix("#2c3358", "#0e1430", night));
  }

  brushBand(ctx, 12, 0, 300, 60, ["#ffffff", "#1c2447"], 0.05);
  grain(ctx);
  vignette(ctx, 0.3 + night * 0.12);
}

function paintMailBoat(ctx, t, view) {
  // Far off at dusk; each solved thread brings her closer to the rocks.
  const closeness = view.lampLit ? 1 : view.night;
  const x = lerp(700, 545, closeness);
  const y = 300 + Math.sin(t * 0.9) * 1.6;
  const s = lerp(0.62, 1.15, closeness);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#1a2138";
  // Hull and superstructure silhouette.
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.lineTo(46, 0);
  ctx.lineTo(36, 11);
  ctx.lineTo(-34, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-26, -13, 44, 13);
  ctx.fillRect(22, -26, 7, 26); // funnel
  ctx.fillRect(-40, -30, 3, 30); // mast
  // Smoke leaning with the wind.
  ctx.globalAlpha = 0.4;
  for (let i = 0; i < 4; i++) {
    const puff = (t * 0.35 + i * 0.25) % 1;
    ellipse(ctx, 25 + puff * 34, -30 - puff * 16, 4 + puff * 8, 3 + puff * 5, "#3a4266");
  }
  ctx.globalAlpha = 1;
  // Porthole lights — hope, in a row.
  for (let i = 0; i < 5; i++) {
    glow(ctx, -20 + i * 10, -6, 7, "#ffca7a", 0.75);
    ellipse(ctx, -20 + i * 10, -6, 1.7, 1.7, "#ffe9bb");
  }
  glow(ctx, -38, -32, 9, "#fff3cf", 0.9);
  ellipse(ctx, -38, -32, 2, 2, "#ffffff");
  ctx.restore();
}

function paintShoreGround(ctx, t, view) {
  const night = view.night;
  // Rocky foreshore.
  ctx.fillStyle = vGradient(ctx, 398, 540, [
    [0, mix("#5c5570", "#2c3050", night)],
    [0.4, mix("#49425e", "#232742", night)],
    [1, mix("#332e47", "#171c30", night)],
  ]);
  ctx.beginPath();
  ctx.moveTo(0, 412);
  ctx.quadraticCurveTo(240, 392, 480, 406);
  ctx.quadraticCurveTo(720, 418, 960, 404);
  ctx.lineTo(960, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();

  // Foam edge where the sea gives up.
  ctx.save();
  ctx.strokeStyle = "#e8efff";
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.35 - i * 0.1;
    ctx.lineWidth = 3 - i * 0.7;
    ctx.beginPath();
    for (let x = 0; x <= STAGE_W; x += 20) {
      const y = 410 + i * 7 + Math.sin(x * 0.016 + t * 1.3 + i * 1.8) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Scattered rocks with lit tops.
  const rand = seededRandom(7);
  for (let i = 0; i < 26; i++) {
    const x = rand() * STAGE_W;
    const y = 428 + rand() * 100;
    const w = 16 + rand() * 52;
    const h = 7 + rand() * 16;
    ctx.fillStyle = mix("#3d3852", "#1d2138", night);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x - w / 4, y - h, x + w * 0.1, y - h * 0.85);
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.4, x + w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha("#f7c873", 0.28 - night * 0.18);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - w / 4, y - h + 1);
    ctx.quadraticCurveTo(x + w * 0.1, y - h * 0.85, x + w / 2 - 3, y - h * 0.4);
    ctx.stroke();
  }

  // The worn path from the cottage door down to the boat.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = mix("#8a7a63", "#4a4258", night);
  ctx.beginPath();
  ctx.moveTo(648, 470);
  ctx.quadraticCurveTo(520, 486, 398, 478);
  ctx.quadraticCurveTo(520, 500, 656, 492);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tide pools catching the last sky.
  for (const [x, y, rx] of [[118, 500, 74], [238, 522, 52], [540, 516, 44]]) {
    ellipse(ctx, x, y, rx, rx * 0.24, mix("#7d86b8", "#33406e", night));
    ellipse(ctx, x - rx * 0.25, y - 2, rx * 0.4, rx * 0.1, withAlpha("#ffd98f", 0.5 - night * 0.3));
    ctx.save();
    ctx.strokeStyle = withAlpha("#e8efff", 0.35);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.24, 0, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
    ctx.restore();
  }

  // Marram grass tufts shivering in the rising wind.
  const grass = seededRandom(23);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = grass() * STAGE_W;
    const y = 446 + grass() * 88;
    if (x > 590 && x < 920 && y < 486) continue; // keep the cottage plot clear
    const sway = Math.sin(t * 2.2 + i * 1.3) * (2 + night * 4);
    ctx.strokeStyle = mix("#6d7a4e", "#2e3a34", night);
    ctx.lineWidth = 1.8;
    for (let blade = -2; blade <= 2; blade++) {
      ctx.beginPath();
      ctx.moveTo(x + blade * 2.4, y);
      ctx.quadraticCurveTo(
        x + blade * 4 + sway * 0.5, y - 12,
        x + blade * 6 + sway, y - 19 - Math.abs(blade) * -2,
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

function paintLighthouse(ctx, t, view) {
  const night = view.night;
  const towerX = 806;
  // Cottage at the tower's foot, warm window, slate roof.
  ctx.fillStyle = mix("#6e5a52", "#38304a", night);
  ctx.fillRect(596, 356, 196, 118);
  ctx.fillStyle = mix("#7d685c", "#423856", night);
  for (let row = 0; row < 5; row++) ctx.fillRect(596, 356 + row * 24, 196, 3);
  // Roof.
  ctx.fillStyle = mix("#3c3a55", "#1e2138", night);
  ctx.beginPath();
  ctx.moveTo(584, 360);
  ctx.lineTo(694, 306);
  ctx.lineTo(804, 360);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha("#f7c873", 0.3 - night * 0.16);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(584, 360);
  ctx.lineTo(694, 306);
  ctx.stroke();
  // Chimney with a thread of woodsmoke.
  ctx.fillStyle = mix("#5c4a44", "#2e2840", night);
  ctx.fillRect(738, 300, 20, 40);
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const puff = (t * 0.22 + i * 0.2) % 1;
    ctx.globalAlpha = 0.34 * (1 - puff);
    ellipse(ctx, 748 + puff * 46, 294 - puff * 52, 6 + puff * 15, 5 + puff * 10, "#aab4d4");
  }
  ctx.restore();
  // Cottage window, lamplit, curtains.
  glow(ctx, 636, 402, 58, "#ffb84d", 0.34);
  ctx.fillStyle = "#ffd98f";
  roundRectPath(ctx, 618, 380, 38, 46, 4);
  ctx.fill();
  ctx.fillStyle = "#b96a3a";
  ctx.fillRect(618, 380, 9, 46);
  ctx.fillRect(647, 380, 9, 46);
  ctx.strokeStyle = "#2c2440";
  ctx.lineWidth = 3;
  ctx.strokeRect(618, 380, 38, 46);
  ctx.beginPath();
  ctx.moveTo(637, 380);
  ctx.lineTo(637, 426);
  ctx.moveTo(618, 403);
  ctx.lineTo(656, 403);
  ctx.stroke();
  // Cottage door with a brass knob and a step.
  ctx.fillStyle = mix("#2e6b6e", "#1d3d47", night);
  roundRectPath(ctx, 684, 392, 44, 82, 5);
  ctx.fill();
  ctx.strokeStyle = "#1c2438";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(690, 400, 32, 30);
  ctx.strokeRect(690, 438, 32, 30);
  ellipse(ctx, 720, 436, 3.4, 3.4, "#f0cd7e");
  ctx.fillStyle = mix("#57506e", "#2a2e48", night);
  ctx.fillRect(676, 472, 60, 8);
  // A lantern by the door.
  glow(ctx, 742, 398, 30, "#ffb84d", 0.55);
  ctx.fillStyle = "#ffe9bb";
  roundRectPath(ctx, 737, 390, 10, 15, 3);
  ctx.fill();
  ctx.strokeStyle = "#1c2438";
  ctx.lineWidth = 2;
  ctx.strokeRect(737, 390, 10, 15);

  // The tower: faded red and white bands, tapering.
  const baseY = 474;
  const topY = 128;
  const halfBase = 47;
  const halfTop = 33;
  for (let band = 0; band < 6; band++) {
    const y0 = lerp(baseY, topY, band / 6);
    const y1 = lerp(baseY, topY, (band + 1) / 6);
    const h0 = lerp(halfBase, halfTop, band / 6);
    const h1 = lerp(halfBase, halfTop, (band + 1) / 6);
    ctx.fillStyle = band % 2 === 0
      ? mix("#e8ddc8", "#8d8aa8", night)
      : mix("#b4503f", "#5e3049", night);
    ctx.beginPath();
    ctx.moveTo(towerX - h0, y0);
    ctx.lineTo(towerX + h0, y0);
    ctx.lineTo(towerX + h1, y1);
    ctx.lineTo(towerX - h1, y1);
    ctx.closePath();
    ctx.fill();
    // Shaded eastern side.
    ctx.fillStyle = "rgba(18,22,44,0.28)";
    ctx.beginPath();
    ctx.moveTo(towerX + h0 * 0.35, y0);
    ctx.lineTo(towerX + h0, y0);
    ctx.lineTo(towerX + h1, y1);
    ctx.lineTo(towerX + h1 * 0.35, y1);
    ctx.closePath();
    ctx.fill();
  }
  // Two small tower windows.
  for (const wy of [300, 196]) {
    glow(ctx, towerX, wy, 22, "#ffb84d", 0.3);
    ctx.fillStyle = "#ffd98f";
    roundRectPath(ctx, towerX - 7, wy - 11, 14, 22, 6);
    ctx.fill();
    ctx.strokeStyle = "#2c2440";
    ctx.lineWidth = 2;
    ctx.strokeRect(towerX - 7, wy - 11, 14, 22);
  }
  // Gallery rail and the lamp room.
  ctx.fillStyle = mix("#2c3358", "#141a30", night);
  ctx.fillRect(towerX - 46, 118, 92, 10);
  ctx.strokeStyle = mix("#454f7d", "#232c4e", night);
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const x = towerX - 44 + i * 11;
    ctx.beginPath();
    ctx.moveTo(x, 118);
    ctx.lineTo(x, 102);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(towerX - 46, 102);
  ctx.lineTo(towerX + 46, 102);
  ctx.stroke();

  if (view.lampLit) {
    // The beam, turning over the water.
    const angle = t * 0.55;
    for (const dir of [0, Math.PI]) {
      const a = angle + dir;
      const reach = 620;
      const spread = 0.16;
      const grad = ctx.createRadialGradient(towerX, 84, 10, towerX, 84, reach);
      grad.addColorStop(0, "rgba(255,233,187,0.5)");
      grad.addColorStop(1, "rgba(255,233,187,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(towerX, 84);
      ctx.lineTo(towerX + Math.cos(a - spread) * reach, 84 + Math.sin(a - spread) * reach * 0.55);
      ctx.lineTo(towerX + Math.cos(a + spread) * reach, 84 + Math.sin(a + spread) * reach * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    glow(ctx, towerX, 84, 120, "#ffca7a", 0.75);
  }
  // Lamp room glass: dark and accusing, or blazing.
  ctx.fillStyle = view.lampLit ? "#ffe9bb" : mix("#33406e", "#10162c", night);
  ctx.fillRect(towerX - 30, 62, 60, 42);
  ctx.strokeStyle = "#1c2438";
  ctx.lineWidth = 3;
  ctx.strokeRect(towerX - 30, 62, 60, 42);
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    ctx.moveTo(towerX - 30 + i * 15, 62);
    ctx.lineTo(towerX - 30 + i * 15, 104);
  }
  ctx.stroke();
  if (!view.lampLit) {
    // The dead lens, a grey glint.
    ellipse(ctx, towerX, 83, 13, 17, withAlpha("#9fb0d8", 0.35));
  }
  // Roof cone and weathervane.
  ctx.fillStyle = mix("#8a3b30", "#3d2138", night);
  ctx.beginPath();
  ctx.moveTo(towerX - 38, 64);
  ctx.lineTo(towerX, 30);
  ctx.lineTo(towerX + 38, 64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#f0cd7e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(towerX, 30);
  ctx.lineTo(towerX, 16);
  ctx.moveTo(towerX - 9, 20);
  ctx.lineTo(towerX + 11, 20);
  ctx.stroke();
  ellipse(ctx, towerX + 13, 20, 3, 3, "#f0cd7e");
}

function paintRowboat(ctx, t, view) {
  const night = view.night;
  // The beached rowboat, Bram's old pride, spectacles glinting inside.
  ctx.save();
  ctx.translate(248, 450);
  ellipse(ctx, 0, 16, 118, 13, "rgba(10,12,26,0.4)");
  ctx.fillStyle = mix("#7a4a38", "#3c2c3a", night);
  ctx.beginPath();
  ctx.moveTo(-112, -16);
  ctx.quadraticCurveTo(-96, 14, -40, 20);
  ctx.lineTo(72, 20);
  ctx.quadraticCurveTo(104, 12, 114, -20);
  ctx.quadraticCurveTo(40, -6, -30, -8);
  ctx.quadraticCurveTo(-80, -10, -112, -16);
  ctx.closePath();
  ctx.fill();
  // Planking.
  ctx.strokeStyle = withAlpha("#2c1c16", 0.55);
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-100 + i * 8, -4 + i * 8);
    ctx.quadraticCurveTo(0, 6 + i * 7, 102 - i * 10, -8 + i * 8);
    ctx.stroke();
  }
  // Painted stripe and name board.
  ctx.strokeStyle = mix("#2e7d86", "#1d4450", night);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-108, -12);
  ctx.quadraticCurveTo(0, 0, 110, -16);
  ctx.stroke();
  // Bench seats and an oar.
  ctx.fillStyle = mix("#9a6a48", "#4a3644", night);
  ctx.fillRect(-58, -13, 40, 7);
  ctx.fillRect(22, -14, 40, 7);
  ctx.save();
  ctx.rotate(0.32);
  ctx.fillStyle = mix("#a87a52", "#523c46", night);
  ctx.fillRect(-6, -34, 7, 62);
  ellipse(ctx, -2, 34, 7, 13, mix("#a87a52", "#523c46", night));
  ctx.restore();
  if (!view.flags.spectaclesTaken) {
    // A glint where the spectacles fell.
    const glint = 0.55 + 0.45 * Math.sin(t * 2.6);
    glow(ctx, 38, -12, 15, "#cfe0ff", 0.5 * glint);
    ctx.strokeStyle = withAlpha("#eef2ff", 0.9 * glint);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(33, -12, 5, 0, Math.PI * 2);
    ctx.arc(45, -12, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Bram's toolbox beside the boat, wrench inside until taken.
  ctx.save();
  ctx.translate(408, 464);
  ellipse(ctx, 0, 12, 40, 7, "rgba(10,12,26,0.4)");
  ctx.fillStyle = mix("#8a3b30", "#46263a", night);
  roundRectPath(ctx, -34, -12, 68, 26, 4);
  ctx.fill();
  ctx.fillStyle = mix("#a34a3c", "#55304a", night);
  roundRectPath(ctx, -34, -20, 68, 12, 4);
  ctx.fill();
  ctx.strokeStyle = "#2c1c16";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -20, 13, Math.PI, 0);
  ctx.stroke();
  ellipse(ctx, 0, -6, 4, 5, "#f0cd7e");
  ctx.restore();
}

// -------------------------------------------------------------- cottage ---

export function paintCottage(ctx, t, view) {
  const flags = view.flags;
  // Plaster walls, warm from the hanging lamp, cool at the edges.
  ctx.fillStyle = vGradient(ctx, 0, 440, [
    [0, "#5e4a3e"],
    [0.55, "#7a5c46"],
    [1, "#6b5040"],
  ]);
  ctx.fillRect(0, 0, STAGE_W, 446);
  // Faded wallpaper stripes, older than Bram.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = "#f3e9d2";
  for (let x = 24; x < STAGE_W; x += 56) ctx.fillRect(x, 26, 15, 420);
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = "#2c2016";
  for (let x = 52; x < STAGE_W; x += 56) ctx.fillRect(x, 26, 4, 420);
  ctx.restore();
  brushBand(ctx, 31, 0, 430, 90, ["#8a6a50", "#4a382c", "#97765a"], 0.16);
  // Ceiling beams.
  ctx.fillStyle = "#3c2c20";
  ctx.fillRect(0, 0, STAGE_W, 26);
  for (let i = 0; i < 5; i++) ctx.fillRect(70 + i * 205, 0, 26, 44);
  // Wainscot line.
  ctx.fillStyle = "#4a382a";
  ctx.fillRect(0, 398, STAGE_W, 10);

  paintCottageWindow(ctx, t, view);
  paintCottageDoor(ctx, t, view);
  paintStove(ctx, t, view);
  paintTable(ctx, t, view);
  paintCoatAndCabinet(ctx, t, view);
  paintOilBarrel(ctx, t, view);
  paintStairDoor(ctx, t, view);

  // Floorboards running away from the viewer.
  ctx.fillStyle = vGradient(ctx, 446, 540, [
    [0, "#6b4c34"],
    [1, "#4a3324"],
  ]);
  ctx.fillRect(0, 446, STAGE_W, 94);
  ctx.strokeStyle = "rgba(30,20,12,0.6)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 92 - 40, 446);
    ctx.lineTo(i * 118 - 90, 540);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 482);
  ctx.lineTo(STAGE_W, 482);
  ctx.moveTo(0, 514);
  ctx.lineTo(STAGE_W, 514);
  ctx.stroke();

  // The braided rug Miso claims as her own country.
  ellipse(ctx, 472, 502, 168, 30, "#7a3b34");
  ellipse(ctx, 472, 502, 138, 24, "#96604a");
  ellipse(ctx, 472, 502, 104, 18, "#5e6e5a");
  ellipse(ctx, 472, 502, 66, 12, "#c9a24b");

  // Hanging oil lamp: the cottage's small sun.
  const sway = Math.sin(t * 0.8) * 3;
  ctx.strokeStyle = "#2c2016";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(480, 26);
  ctx.lineTo(480 + sway, 96);
  ctx.stroke();
  glow(ctx, 480 + sway, 118, 210, "#ffb84d", 0.34 + Math.sin(t * 7.3) * 0.02);
  ctx.fillStyle = "#8a6420";
  ctx.beginPath();
  ctx.moveTo(462 + sway, 132);
  ctx.lineTo(498 + sway, 132);
  ctx.lineTo(490 + sway, 104);
  ctx.lineTo(470 + sway, 104);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 480 + sway, 112, 9, 13, "#ffe9bb");
  ellipse(ctx, 480 + sway, 116, 4.5, 7, "#fff8e6");

  // Framed photographs of keepers past, watching.
  for (const [x, y, w, h] of [[268, 120, 54, 68], [338, 132, 44, 54]]) {
    ctx.fillStyle = "#3c2c20";
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    ctx.fillStyle = "#cbbfa3";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#6e6252";
    ellipse(ctx, x + w / 2, y + h * 0.38, w * 0.2, h * 0.2, "#6e6252");
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + h);
    ctx.quadraticCurveTo(x + w / 2, y + h * 0.52, x + w * 0.82, y + h);
    ctx.closePath();
    ctx.fill();
  }
  // A shelf of jars and tins.
  ctx.fillStyle = "#4a382a";
  ctx.fillRect(246, 238, 150, 8);
  const jarColors = ["#7a9a8e", "#b4835a", "#8e7ab4", "#c9a24b", "#6e8ea8"];
  jarColors.forEach((color, i) => {
    const x = 258 + i * 29;
    ctx.fillStyle = color;
    roundRectPath(ctx, x, 208 - (i % 2) * 7, 20, 30 + (i % 2) * 7, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(255,243,214,0.35)";
    ctx.fillRect(x + 3, 212 - (i % 2) * 7, 4, 20);
  });

  if (!flags.canTaken) paintOilCanOnFloor(ctx, t);
  grain(ctx);
  vignette(ctx, 0.36);
}

function paintCottageWindow(ctx, t, view) {
  const night = view.night;
  const x = 436;
  const y = 104;
  const w = 132;
  const h = 146;
  // The dusk sea through glass.
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = vGradient(ctx, y, y + h, [
    [0, mix("#6a5a8e", "#1c2447", night)],
    [0.62, mix("#d98a5e", "#4a3f5e", night)],
    [0.66, mix("#4d5f8e", "#1e2a4e", night)],
    [1, mix("#2e4470", "#16223f", night)],
  ]);
  ctx.fillRect(x, y, w, h);
  ellipse(ctx, x + 34, y + 88, 15, 15, mix("#ffe3a3", "#c97a4e", night));
  ctx.strokeStyle = withAlpha("#cfe0ff", 0.5);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 12) {
      const py = y + 104 + i * 11 + Math.sin(px * 0.06 + t * 1.5 + i) * 1.8;
      if (px === x) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Rain finding the glass as the storm arrives.
  if (night > 0.45) {
    const rand = seededRandom(55);
    ctx.strokeStyle = withAlpha("#dfe9ff", 0.55);
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 26; i++) {
      const rx = x + rand() * w;
      const ry = y + ((rand() * h + t * (26 + rand() * 30)) % h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + 9);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Frame, muntins, sill, curtains.
  ctx.strokeStyle = "#3c2c20";
  ctx.lineWidth = 7;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.fillStyle = "#8a4a3c";
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 6);
  ctx.quadraticCurveTo(x + 22, y + 60, x + 12, y + 118);
  ctx.lineTo(x - 4, y + 118);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w + 4, y - 6);
  ctx.quadraticCurveTo(x + w - 22, y + 60, x + w - 12, y + 118);
  ctx.lineTo(x + w + 4, y + 118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#4a382a";
  ctx.fillRect(x - 10, y + h, w + 20, 9);
  // A geranium keeping watch on the sill.
  ctx.fillStyle = "#a34a3c";
  ctx.beginPath();
  ctx.moveTo(x + 96, y + h - 2);
  ctx.lineTo(x + 124, y + h - 2);
  ctx.lineTo(x + 118, y + h - 24);
  ctx.lineTo(x + 102, y + h - 24);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    ellipse(ctx, x + 110 + Math.cos(a) * 13, y + h - 34 + Math.sin(a) * 8, 8, 6, "#4e7a4a");
  }
  for (let i = 0; i < 5; i++) {
    ellipse(ctx, x + 100 + i * 6, y + h - 44 + (i % 2) * 7, 4.4, 4.4, "#d96a6a");
  }
}

function paintCottageDoor(ctx, t, view) {
  // The shore door, left wall, with Bram's sou'wester hanging beside it.
  ctx.fillStyle = "#2e5e60";
  roundRectPath(ctx, 18, 196, 72, 252, 6);
  ctx.fill();
  ctx.strokeStyle = "#1e3d3a";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 212, 52, 96);
  ctx.strokeRect(28, 324, 52, 104);
  // Little round window with the evening in it.
  ellipse(ctx, 54, 252, 17, 17, mix("#d98a5e", "#2c3560", view.night));
  ctx.strokeStyle = "#c9a24b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(54, 252, 17, 0, Math.PI * 2);
  ctx.stroke();
  ellipse(ctx, 80, 330, 4, 4, "#f0cd7e");
  // Sou'wester on a peg.
  ctx.fillStyle = "#c9a24b";
  ellipse(ctx, 116, 232, 26, 8, "#c9a24b");
  ctx.beginPath();
  ctx.arc(116, 232, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#8a6420";
  ctx.fillRect(101, 228, 30, 5);
}

function paintStove(ctx, t, view) {
  // The iron stove, cold tonight, kettle waiting. Mantel above with the
  // damp matches and a photograph of a younger Bram.
  ctx.fillStyle = "#4a382a";
  ctx.fillRect(96, 282, 150, 9);
  // Matches box on the mantel.
  ctx.save();
  ctx.translate(132, 272);
  ctx.rotate(-0.06);
  ctx.fillStyle = "#b4503f";
  roundRectPath(ctx, -17, -9, 34, 18, 2);
  ctx.fill();
  ctx.fillStyle = "#f3e9d2";
  ctx.fillRect(-17, -3, 34, 6);
  ctx.fillStyle = "#7a3b34";
  ctx.font = "bold 8px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("MATCHES", 0, 2.5);
  ctx.restore();
  // Candlestick, unlit.
  ctx.fillStyle = "#8a6420";
  ctx.fillRect(196, 262, 5, 20);
  ellipse(ctx, 198, 284, 11, 3.4, "#8a6420");
  ctx.fillStyle = "#f3e9d2";
  ctx.fillRect(194, 240, 8, 24);
  // Photograph.
  ctx.fillStyle = "#3c2c20";
  ctx.fillRect(216, 238, 30, 44);
  ctx.fillStyle = "#cbbfa3";
  ctx.fillRect(219, 241, 24, 38);
  ellipse(ctx, 231, 256, 6, 7, "#6e6252");

  // Stove body.
  ctx.fillStyle = "#26222c";
  roundRectPath(ctx, 108, 330, 104, 104, 12);
  ctx.fill();
  ctx.fillStyle = "#332f3c";
  roundRectPath(ctx, 108, 330, 104, 20, 10);
  ctx.fill();
  // Fire door, dark.
  ctx.fillStyle = "#17141e";
  roundRectPath(ctx, 132, 368, 56, 48, 8);
  ctx.fill();
  ctx.strokeStyle = "#4a4458";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(132, 368, 56, 48);
  ellipse(ctx, 180, 392, 3.4, 3.4, "#c9a24b");
  // Legs and flue.
  ctx.fillStyle = "#1c1924";
  ctx.fillRect(118, 434, 10, 16);
  ctx.fillRect(192, 434, 10, 16);
  ctx.fillRect(152, 214, 18, 120);
  ctx.fillStyle = "#454052";
  ctx.fillRect(152, 214, 5, 120);
  ctx.fillStyle = "#1c1924";
  ctx.fillRect(148, 282, 26, 7);
  // Kettle on top.
  ctx.fillStyle = "#4a4458";
  ctx.beginPath();
  ctx.moveTo(126, 330);
  ctx.quadraticCurveTo(122, 302, 146, 298);
  ctx.quadraticCurveTo(172, 302, 168, 330);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#4a4458";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(166, 318);
  ctx.quadraticCurveTo(186, 312, 188, 298);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(147, 300, 17, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // Firewood basket.
  ctx.fillStyle = "#6b4c34";
  ctx.beginPath();
  ctx.moveTo(216, 448);
  ctx.lineTo(262, 448);
  ctx.lineTo(254, 414);
  ctx.lineTo(224, 414);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(230 + i * 8, 414);
    ctx.rotate(-0.24 + i * 0.15);
    ctx.fillStyle = "#7d5a3c";
    roundRectPath(ctx, -5, -30, 10, 34, 4);
    ctx.fill();
    ellipse(ctx, 0, -30, 5, 3.4, "#cbbfa3");
    ctx.restore();
  }
}

function paintTable(ctx, t, view) {
  // The keeper's table: Bram's note, a mug, the log of small hours.
  ctx.fillStyle = "#5e4230";
  roundRectPath(ctx, 296, 392, 196, 14, 4);
  ctx.fill();
  ctx.fillStyle = "#4a3324";
  ctx.fillRect(308, 406, 12, 52);
  ctx.fillRect(468, 406, 12, 52);
  ctx.fillRect(308, 440, 172, 8);
  // Tablecloth runner.
  ctx.fillStyle = "#8a4a3c";
  ctx.fillRect(330, 392, 128, 5);
  // The note, weighted by the mug.
  ctx.save();
  ctx.translate(372, 388);
  ctx.rotate(-0.05);
  ctx.fillStyle = "#f3e9d2";
  ctx.fillRect(-34, -12, 68, 24);
  ctx.strokeStyle = "#9a8a6e";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-27, -5 + i * 6);
    ctx.lineTo(24 - i * 7, -5 + i * 6);
    ctx.stroke();
  }
  ctx.restore();
  // Mug with a curl of steam long gone.
  ctx.fillStyle = "#2e7d86";
  roundRectPath(ctx, 424, 366, 24, 28, 4);
  ctx.fill();
  ctx.strokeStyle = "#2e7d86";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(451, 380, 8, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ellipse(ctx, 436, 368, 11, 3.4, "#3c2c20");
  // A plate of oatcakes under a cloth.
  ellipse(ctx, 322, 390, 24, 6, "#cbbfa3");
  ctx.fillStyle = "#e8ddc8";
  ctx.beginPath();
  ctx.moveTo(300, 390);
  ctx.quadraticCurveTo(322, 368, 344, 390);
  ctx.closePath();
  ctx.fill();
  // Chair, pushed back as if Bram left in a hurry.
  ctx.fillStyle = "#4a3324";
  ctx.fillRect(502, 356, 9, 102);
  ctx.fillRect(502, 356, 44, 9);
  ctx.fillRect(502, 392, 44, 8);
  ctx.fillRect(538, 400, 8, 58);
  ctx.fillRect(496, 400, 56, 9);
}

function paintCoatAndCabinet(ctx, t, view) {
  const flags = view.flags;
  // Bram's coat on its hook — the key sleeps in the pocket.
  ctx.fillStyle = "#3c2c20";
  ellipse(ctx, 606, 196, 5, 5, "#3c2c20");
  ctx.fillStyle = "#33415e";
  ctx.beginPath();
  ctx.moveTo(606, 196);
  ctx.quadraticCurveTo(578, 206, 576, 252);
  ctx.lineTo(582, 372);
  ctx.quadraticCurveTo(606, 384, 632, 372);
  ctx.lineTo(638, 252);
  ctx.quadraticCurveTo(634, 206, 606, 196);
  ctx.closePath();
  ctx.fill();
  // Sleeves, collar, buttons, pocket.
  ctx.fillStyle = "#2a3650";
  ctx.beginPath();
  ctx.moveTo(580, 226);
  ctx.quadraticCurveTo(562, 300, 570, 356);
  ctx.lineTo(588, 358);
  ctx.quadraticCurveTo(586, 292, 592, 238);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(632, 226);
  ctx.quadraticCurveTo(650, 300, 642, 356);
  ctx.lineTo(624, 358);
  ctx.quadraticCurveTo(626, 292, 620, 238);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#232e47";
  ctx.beginPath();
  ctx.moveTo(588, 200);
  ctx.lineTo(606, 232);
  ctx.lineTo(624, 200);
  ctx.lineTo(612, 196);
  ctx.lineTo(606, 212);
  ctx.lineTo(600, 196);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 3; i++) ellipse(ctx, 606, 262 + i * 34, 3, 3, "#c9a24b");
  ctx.strokeStyle = "#232e47";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(616, 322, 20, 18);
  if (!flags.coatSearched) {
    // The pocket bulges, just a little.
    ellipse(ctx, 626, 334, 8, 6, "rgba(240,205,126,0.22)");
  }

  // The wick cabinet with its locked drawer.
  ctx.fillStyle = "#5e4230";
  roundRectPath(ctx, 656, 318, 118, 140, 5);
  ctx.fill();
  ctx.fillStyle = "#6e5040";
  ctx.fillRect(656, 318, 118, 12);
  // Upper cupboard doors.
  ctx.strokeStyle = "#42301f";
  ctx.lineWidth = 2.6;
  ctx.strokeRect(666, 340, 46, 52);
  ctx.strokeRect(718, 340, 46, 52);
  ellipse(ctx, 706, 368, 3, 3, "#c9a24b");
  ellipse(ctx, 724, 368, 3, 3, "#c9a24b");
  // The drawer itself.
  if (flags.drawerOpen) {
    ctx.fillStyle = "#2c2016";
    ctx.fillRect(664, 402, 102, 42);
    // Drawer box pulled toward the viewer, wicks folded inside.
    ctx.fillStyle = "#7d5a3c";
    ctx.beginPath();
    ctx.moveTo(664, 444);
    ctx.lineTo(766, 444);
    ctx.lineTo(782, 478);
    ctx.lineTo(648, 478);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#8a684a";
    ctx.fillRect(648, 472, 134, 16);
    if (!flags.wickTaken) {
      ctx.fillStyle = "#e8ddc8";
      roundRectPath(ctx, 688, 446, 54, 20, 4);
      ctx.fill();
      ctx.strokeStyle = "#b4a482";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(694, 456);
      ctx.lineTo(736, 456);
      ctx.stroke();
    }
    ellipse(ctx, 715, 480, 5, 5, "#c9a24b");
  } else {
    ctx.fillStyle = "#6e5040";
    roundRectPath(ctx, 664, 402, 102, 48, 4);
    ctx.fill();
    ctx.strokeStyle = "#42301f";
    ctx.strokeRect(672, 410, 86, 32);
    // Keyhole plate.
    ellipse(ctx, 715, 424, 6, 8, "#c9a24b");
    ellipse(ctx, 715, 422, 2.2, 2.2, "#2c2016");
    ctx.fillRect(713.8, 422, 2.4, 6);
  }
  // A clock on the cabinet, hands at twenty to the storm.
  ctx.fillStyle = "#3c2c20";
  ellipse(ctx, 715, 292, 24, 24, "#3c2c20");
  ellipse(ctx, 715, 292, 19, 19, "#f3e9d2");
  ctx.strokeStyle = "#2c2016";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(715, 292);
  ctx.lineTo(715 + Math.cos(-1.1) * 11, 292 + Math.sin(-1.1) * 11);
  ctx.moveTo(715, 292);
  ctx.lineTo(715 + Math.cos(2.4) * 15, 292 + Math.sin(2.4) * 15);
  ctx.stroke();
}

function paintOilBarrel(ctx, t, view) {
  const flags = view.flags;
  // The oil barrel in the corner, tap at its foot.
  ctx.save();
  ctx.translate(828, 458);
  ellipse(ctx, 0, 4, 46, 9, "rgba(20,14,8,0.45)");
  ctx.fillStyle = "#5e4a34";
  ctx.beginPath();
  ctx.moveTo(-38, -118);
  ctx.quadraticCurveTo(-46, -58, -38, 0);
  ctx.lineTo(38, 0);
  ctx.quadraticCurveTo(46, -58, 38, -118);
  ctx.closePath();
  ctx.fill();
  // Staves and iron hoops.
  ctx.strokeStyle = "rgba(40,28,16,0.65)";
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 11, -118);
    ctx.quadraticCurveTo(i * 13.5, -58, i * 11, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "#332f3c";
  ctx.fillRect(-42, -104, 84, 8);
  ctx.fillRect(-45, -58, 90, 8);
  ctx.fillRect(-42, -16, 84, 8);
  ellipse(ctx, 0, -118, 38, 9, "#6e5840");
  ellipse(ctx, 0, -118, 30, 6.4, "#7d684c");
  // Stencilled label.
  ctx.fillStyle = "rgba(243,233,210,0.85)";
  ctx.font = "bold 13px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("LAMP OIL", 0, -72);
  ctx.font = "10px Georgia, serif";
  ctx.fillText("GULLROCK", 0, -58);
  // The tap: rusted shut until the wrench argues, then bright.
  ctx.fillStyle = flags.tapFixed ? "#c9a24b" : "#7a5a48";
  ctx.fillRect(-6, -34, 12, 18);
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.lineTo(6, -16);
  ctx.lineTo(3, -6);
  ctx.lineTo(-3, -6);
  ctx.closePath();
  ctx.fill();
  // Tap wheel.
  ctx.strokeStyle = flags.tapFixed ? "#f0cd7e" : "#8a6a52";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(0, -42, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11, -42);
  ctx.lineTo(11, -42);
  ctx.moveTo(0, -53);
  ctx.lineTo(0, -31);
  ctx.stroke();
  if (flags.tapFixed && !flags.canFilled) {
    // A patient drip, waiting for the can.
    const drip = (t * 0.7) % 1;
    ellipse(ctx, 0, -4 + drip * 8, 2.2, 3.2, withAlpha("#f0cd7e", 0.9 - drip * 0.5));
  }
  ctx.restore();
}

function paintOilCanOnFloor(ctx, t) {
  // The empty oil can waiting by the barrel.
  ctx.save();
  ctx.translate(762, 470);
  ellipse(ctx, 0, 3, 24, 5, "rgba(20,14,8,0.4)");
  ctx.fillStyle = "#8a6420";
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-13, -34);
  ctx.quadraticCurveTo(0, -42, 13, -34);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a37a28";
  ctx.fillRect(-13, -22, 26, 5);
  // Spout and handle.
  ctx.strokeStyle = "#8a6420";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -36);
  ctx.quadraticCurveTo(24, -48, 30, -56);
  ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(-14, -26, 11, Math.PI * 0.6, Math.PI * 1.7);
  ctx.stroke();
  ellipse(ctx, 0, -38, 6, 3, "#6e4f16");
  ctx.restore();
}

function paintStairDoor(ctx, t, view) {
  // The stair door up to the lamp room, light under it when the lamp burns.
  ctx.fillStyle = "#4a3a52";
  roundRectPath(ctx, 894, 210, 58, 238, 6);
  ctx.fill();
  ctx.strokeStyle = "#2e2438";
  ctx.lineWidth = 3;
  ctx.strokeRect(902, 226, 42, 92);
  ctx.strokeRect(902, 332, 42, 100);
  ellipse(ctx, 904, 338, 4, 4, "#f0cd7e");
  if (view.lampLit) {
    glow(ctx, 923, 448, 60, "#ffb84d", 0.5);
    ctx.fillStyle = withAlpha("#ffca7a", 0.85);
    ctx.fillRect(896, 444, 54, 4);
  }
  // Painted sign.
  ctx.fillStyle = "#f3e9d2";
  roundRectPath(ctx, 900, 182, 46, 20, 3);
  ctx.fill();
  ctx.fillStyle = "#4a3a52";
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("LAMP ↑", 923, 196);
}

// ------------------------------------------------------------ lamp room ---

export function paintLampRoom(ctx, t, view) {
  const night = view.night;
  const lit = view.lampLit;
  // Night sky and sea beyond the glass, all around.
  ctx.fillStyle = vGradient(ctx, 0, 430, [
    [0, mix("#232c55", "#0a1026", night)],
    [0.62, mix("#5e4a63", "#1c2447", night)],
    [0.68, mix("#2c3a5e", "#141e3c", night)],
    [1, mix("#1e2a4e", "#0e1730", night)],
  ]);
  ctx.fillRect(0, 0, STAGE_W, 446);
  stars(ctx, t, 0.35 + night * 0.65);
  // A thin moon.
  glow(ctx, 140, 84, 60, "#dfe9ff", 0.35);
  ellipse(ctx, 140, 84, 17, 17, "#eef2ff");
  ellipse(ctx, 149, 79, 14, 14, mix("#2c3560", "#10162c", night));
  // Sea glitter far below.
  const rand = seededRandom(64);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const y = 318 + rand() * 118;
    const x = rand() * STAGE_W;
    ctx.globalAlpha = 0.12 + rand() * 0.3;
    ctx.strokeStyle = lit ? "#ffd98f" : "#9fb0d8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12 + rand() * 26, y);
    ctx.stroke();
  }
  ctx.restore();
  // The mail boat below, answering the light.
  paintMailBoatFromAbove(ctx, t, view);
  // Rain streaking the glass.
  if (night > 0.3) {
    const rain = seededRandom(88);
    ctx.save();
    ctx.strokeStyle = withAlpha("#dfe9ff", 0.4);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 60; i++) {
      const x = rain() * STAGE_W;
      const y = (rain() * 430 + t * (120 + rain() * 140)) % 446;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  paintLampRoomFrame(ctx, t, view);
  paintGreatLens(ctx, t, view);
  paintLogbookDesk(ctx, t, view);
  paintOilShelf(ctx, t, view);

  // Iron floor plates.
  ctx.fillStyle = vGradient(ctx, 446, 540, [
    [0, lit ? "#4a4038" : "#33364c"],
    [1, lit ? "#332a24" : "#22253c"],
  ]);
  ctx.fillRect(0, 446, STAGE_W, 94);
  ctx.strokeStyle = "rgba(10,12,24,0.65)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 120, 446);
    ctx.lineTo(i * 120 - 30, 540);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 492);
  ctx.lineTo(STAGE_W, 492);
  ctx.stroke();
  // Rivets.
  ctx.fillStyle = "rgba(200,212,238,0.35)";
  for (let i = 0; i < 16; i++) {
    ellipse(ctx, 30 + i * 60, 458, 2.4, 2.4, "rgba(200,212,238,0.35)");
    ellipse(ctx, 14 + i * 60, 528, 2.4, 2.4, "rgba(200,212,238,0.3)");
  }
  if (lit) {
    // Warm light pooling on the plates.
    glow(ctx, 480, 478, 300, "#ffb84d", 0.3);
  }
  // The stair hatch, down to the cottage.
  ctx.fillStyle = "#1c1f30";
  ctx.beginPath();
  ctx.moveTo(796, 540);
  ctx.lineTo(826, 470);
  ctx.lineTo(924, 470);
  ctx.lineTo(954, 540);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#454f7d";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(159,176,216,0.5)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(820 + i * 4, 492 + i * 17);
    ctx.lineTo(932 - i * 2, 492 + i * 17);
    ctx.stroke();
  }
  ctx.fillStyle = "#cbbfa3";
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("STAIRS ↓", 875, 464);

  grain(ctx);
  vignette(ctx, lit ? 0.26 : 0.42);
}

function paintMailBoatFromAbove(ctx, t, view) {
  const closeness = view.lampLit ? 1 : view.night;
  const x = lerp(820, 668, closeness);
  const y = 352 + Math.sin(t * 0.8) * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.85, 0.85);
  ctx.fillStyle = "#141a30";
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(52, 0);
  ctx.lineTo(40, 13);
  ctx.lineTo(-38, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-28, -15, 48, 15);
  ctx.fillRect(24, -30, 8, 30);
  ctx.fillRect(-44, -34, 3, 34);
  for (let i = 0; i < 5; i++) {
    glow(ctx, -22 + i * 11, -7, 8, "#ffca7a", 0.8);
    ellipse(ctx, -22 + i * 11, -7, 1.9, 1.9, "#ffe9bb");
  }
  // Wake.
  ctx.strokeStyle = withAlpha("#cfe0ff", 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-52, 8);
  ctx.quadraticCurveTo(-96, 16, -140, 12);
  ctx.stroke();
  ctx.restore();
}

function paintLampRoomFrame(ctx, t, view) {
  // The iron cage of the lamp room: mullions, roof ring, condensation.
  ctx.fillStyle = "#1e2438";
  ctx.fillRect(0, 0, STAGE_W, 34);
  ctx.fillStyle = "#2c3358";
  ctx.fillRect(0, 34, STAGE_W, 8);
  // Roof struts converging.
  ctx.strokeStyle = "#232c4e";
  ctx.lineWidth = 9;
  for (const x of [60, 300, 480, 660, 900]) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(480 + (x - 480) * 0.24, -6);
    ctx.stroke();
  }
  // Vertical mullions with arched tops.
  ctx.fillStyle = "#232c4e";
  for (let i = 0; i <= 6; i++) {
    const x = 26 + i * 151;
    ctx.fillRect(x - 7, 42, 14, 404);
    ctx.fillStyle = "#2c3358";
    ctx.fillRect(x - 7, 42, 4, 404);
    ctx.fillStyle = "#232c4e";
  }
  ctx.fillRect(0, 438, STAGE_W, 10);
  // Condensation creeping up the glass when the lamp is cold.
  if (!view.lampLit) {
    const rand = seededRandom(17);
    ctx.save();
    for (let i = 0; i < 40; i++) {
      const x = rand() * STAGE_W;
      const y = 330 + rand() * 110;
      ctx.globalAlpha = 0.05 + rand() * 0.09;
      ellipse(ctx, x, y, 22 + rand() * 46, 12 + rand() * 22, "#cfe0ff");
    }
    ctx.restore();
  }
}

function paintGreatLens(ctx, t, view) {
  const flags = view.flags;
  const lit = view.lampLit;
  const cx = 480;
  // Pedestal and rotating table.
  ctx.fillStyle = "#2c2f42";
  ctx.beginPath();
  ctx.moveTo(cx - 74, 478);
  ctx.lineTo(cx - 46, 392);
  ctx.lineTo(cx + 46, 392);
  ctx.lineTo(cx + 74, 478);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3a3e58";
  ctx.fillRect(cx - 84, 474, 168, 12);
  ellipse(ctx, cx, 392, 88, 13, "#454a68");
  ellipse(ctx, cx, 388, 88, 13, "#565e82");
  // Clockwork weight and gears at the pedestal's heart.
  ctx.strokeStyle = "#c9a24b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx - 26, 436, 15, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (lit ? t * 0.55 : 0);
    ctx.beginPath();
    ctx.moveTo(cx - 26 + Math.cos(a) * 12, 436 + Math.sin(a) * 12);
    ctx.lineTo(cx - 26 + Math.cos(a) * 18, 436 + Math.sin(a) * 18);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a6420";
  roundRectPath(ctx, cx + 22, 420, 18, 34, 4);
  ctx.fill();
  ctx.strokeStyle = "#8a6420";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx + 31, 420);
  ctx.lineTo(cx + 31, 396);
  ctx.stroke();

  if (lit) {
    // Twin beams sweeping the room and out to sea.
    const angle = t * 0.55;
    for (const dir of [0, Math.PI]) {
      const a = angle + dir;
      const reach = 700;
      const grad = ctx.createRadialGradient(cx, 262, 16, cx, 262, reach);
      grad.addColorStop(0, "rgba(255,233,187,0.55)");
      grad.addColorStop(1, "rgba(255,233,187,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, 262);
      ctx.lineTo(cx + Math.cos(a - 0.14) * reach, 262 + Math.sin(a - 0.14) * reach * 0.5);
      ctx.lineTo(cx + Math.cos(a + 0.14) * reach, 262 + Math.sin(a + 0.14) * reach * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    glow(ctx, cx, 262, 260, "#ffca7a", 0.55);
  }

  // The Fresnel lens drum: stacked prism rings around the lamp.
  const lensTop = 148;
  const lensBottom = 382;
  const lensHalf = 86;
  // Brass frame posts.
  ctx.fillStyle = "#8a6420";
  ctx.fillRect(cx - lensHalf - 8, lensTop - 8, 12, lensBottom - lensTop + 16);
  ctx.fillRect(cx + lensHalf - 4, lensTop - 8, 12, lensBottom - lensTop + 16);
  ctx.fillRect(cx - lensHalf - 12, lensTop - 16, (lensHalf + 12) * 2, 12);
  ctx.fillRect(cx - lensHalf - 12, lensBottom + 4, (lensHalf + 12) * 2, 12);
  // Glass body.
  const glassGrad = ctx.createLinearGradient(cx - lensHalf, 0, cx + lensHalf, 0);
  if (lit) {
    glassGrad.addColorStop(0, "#e8a34e");
    glassGrad.addColorStop(0.5, "#fff3cf");
    glassGrad.addColorStop(1, "#e8a34e");
  } else {
    glassGrad.addColorStop(0, "#2c3a5e");
    glassGrad.addColorStop(0.5, "#4a5a8e");
    glassGrad.addColorStop(1, "#232c4e");
  }
  // The drum swells at its middle like a barrel of glass.
  const drumPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - lensHalf + 12, lensTop);
    ctx.quadraticCurveTo(cx, lensTop - 13, cx + lensHalf - 12, lensTop);
    ctx.quadraticCurveTo(cx + lensHalf + 9, (lensTop + lensBottom) / 2, cx + lensHalf - 12, lensBottom);
    ctx.quadraticCurveTo(cx, lensBottom + 13, cx - lensHalf + 12, lensBottom);
    ctx.quadraticCurveTo(cx - lensHalf - 9, (lensTop + lensBottom) / 2, cx - lensHalf + 12, lensTop);
    ctx.closePath();
  };
  ctx.fillStyle = glassGrad;
  drumPath();
  ctx.fill();
  // Prism rings, denser toward the middle where the light bends hardest.
  ctx.save();
  drumPath();
  ctx.clip();
  for (let i = 0; i < 15; i++) {
    const f = i / 14;
    const y = lensTop + f * (lensBottom - lensTop);
    const bulge = Math.sin(f * Math.PI);
    ctx.strokeStyle = lit
      ? withAlpha("#b96a12", 0.55)
      : withAlpha("#cfe0ff", 0.4);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - lensHalf, y);
    ctx.quadraticCurveTo(cx, y + 7 + bulge * 9, cx + lensHalf, y);
    ctx.stroke();
    ctx.strokeStyle = lit
      ? withAlpha("#ffffff", 0.5)
      : withAlpha("#eef2ff", 0.22);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - lensHalf, y + 3);
    ctx.quadraticCurveTo(cx, y + 10 + bulge * 9, cx + lensHalf, y + 3);
    ctx.stroke();
  }
  // Vertical prism facets.
  for (let i = 1; i < 6; i++) {
    const x = cx - lensHalf + (i * lensHalf * 2) / 6;
    ctx.strokeStyle = lit ? withAlpha("#b96a12", 0.35) : withAlpha("#cfe0ff", 0.25);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, lensTop);
    ctx.lineTo(x, lensBottom);
    ctx.stroke();
  }
  ctx.restore();

  // The lamp itself at the lens's heart: font, burner, chimney.
  const lampY = 300;
  ctx.fillStyle = "#6e4f16";
  ctx.beginPath();
  ctx.moveTo(cx - 30, lampY + 44);
  ctx.quadraticCurveTo(cx - 34, lampY + 12, cx - 14, lampY + 4);
  ctx.lineTo(cx + 14, lampY + 4);
  ctx.quadraticCurveTo(cx + 34, lampY + 12, cx + 30, lampY + 44);
  ctx.closePath();
  ctx.fill();
  if (flags.oilPoured || lit) {
    // Oil glinting in the font.
    ellipse(ctx, cx, lampY + 30, 20, 6, withAlpha("#f0cd7e", 0.8));
  }
  // Burner collar; the wick shows once fitted.
  ctx.fillStyle = "#8a6420";
  ctx.fillRect(cx - 11, lampY - 8, 22, 14);
  if (flags.wickFitted || lit) {
    ctx.fillStyle = lit ? "#3c2c20" : "#e8ddc8";
    ctx.fillRect(cx - 6, lampY - 16, 12, 9);
  }
  // Glass chimney.
  ctx.save();
  ctx.globalAlpha = lit ? 0.25 : 0.4;
  ctx.fillStyle = "#dfe9ff";
  ctx.beginPath();
  ctx.moveTo(cx - 13, lampY - 8);
  ctx.quadraticCurveTo(cx - 17, lampY - 52, cx - 9, lampY - 78);
  ctx.lineTo(cx + 9, lampY - 78);
  ctx.quadraticCurveTo(cx + 17, lampY - 52, cx + 13, lampY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (lit) {
    // The flame, tall and steady in its glass.
    const flicker = Math.sin(t * 11) * 2 + Math.sin(t * 23.7) * 1.1;
    glow(ctx, cx, lampY - 40, 92, "#ffb84d", 0.85);
    ctx.fillStyle = "#ff9a3c";
    ctx.beginPath();
    ctx.moveTo(cx - 11, lampY - 12);
    ctx.quadraticCurveTo(cx - 13, lampY - 52, cx + flicker, lampY - 82);
    ctx.quadraticCurveTo(cx + 13, lampY - 52, cx + 11, lampY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe9bb";
    ctx.beginPath();
    ctx.moveTo(cx - 6, lampY - 12);
    ctx.quadraticCurveTo(cx - 6.4, lampY - 42, cx + flicker * 0.6, lampY - 62);
    ctx.quadraticCurveTo(cx + 6.4, lampY - 42, cx + 6, lampY - 12);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, cx, lampY - 15, 3.4, 4.6, "#7ab4e8");
  }
}

function paintLogbookDesk(ctx, t, view) {
  // The keeper's desk: logbook open at tonight's page, pencil, spectacles case.
  ctx.fillStyle = "#3c2f26";
  roundRectPath(ctx, 78, 396, 176, 14, 4);
  ctx.fill();
  ctx.fillRect(90, 410, 12, 64);
  ctx.fillRect(230, 410, 12, 64);
  ctx.fillRect(90, 452, 152, 8);
  // Open logbook.
  ctx.save();
  ctx.translate(150, 392);
  ctx.fillStyle = "#5e3a34";
  ctx.beginPath();
  ctx.moveTo(-52, 4);
  ctx.quadraticCurveTo(-26, -4, 0, 2);
  ctx.quadraticCurveTo(26, -4, 52, 4);
  ctx.lineTo(52, 10);
  ctx.quadraticCurveTo(0, 2, -52, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f3e9d2";
  ctx.beginPath();
  ctx.moveTo(-48, 2);
  ctx.quadraticCurveTo(-24, -6, 0, 0);
  ctx.lineTo(0, 6);
  ctx.quadraticCurveTo(-24, 0, -48, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(48, 2);
  ctx.quadraticCurveTo(24, -6, 0, 0);
  ctx.lineTo(0, 6);
  ctx.quadraticCurveTo(24, 0, 48, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#9a8a6e";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-42, -1 + i * 3.4);
    ctx.quadraticCurveTo(-22, -5 + i * 3.4, -5, -1 + i * 3.4);
    ctx.stroke();
  }
  ctx.restore();
  // Pencil and a brass divider.
  ctx.save();
  ctx.translate(226, 392);
  ctx.rotate(0.4);
  ctx.fillStyle = "#c9a24b";
  ctx.fillRect(-16, -2, 32, 4);
  ctx.fillStyle = "#2c2016";
  ctx.beginPath();
  ctx.moveTo(16, -2);
  ctx.lineTo(22, 0);
  ctx.lineTo(16, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Barometer on the wall, needle falling.
  const baroY = 268;
  ctx.fillStyle = "#3c2c20";
  ellipse(ctx, 150, baroY, 30, 30, "#3c2c20");
  ellipse(ctx, 150, baroY, 24, 24, "#f3e9d2");
  ctx.strokeStyle = "#9a8a6e";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.75 + i * (Math.PI * 1.5) / 8;
    ctx.beginPath();
    ctx.moveTo(150 + Math.cos(a) * 18, baroY + Math.sin(a) * 18);
    ctx.lineTo(150 + Math.cos(a) * 22, baroY + Math.sin(a) * 22);
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + (0.82 - view.night * 0.1) * Math.PI * 1.5;
  ctx.strokeStyle = "#b4503f";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(150, baroY);
  ctx.lineTo(150 + Math.cos(needle) * 19, baroY + Math.sin(needle) * 19);
  ctx.stroke();
  ellipse(ctx, 150, baroY, 3.4, 3.4, "#2c2016");
  ctx.fillStyle = "#6e6252";
  ctx.font = "bold 8px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("STORM", 150, baroY + 16);
}

function paintOilShelf(ctx, t, view) {
  // Shelf of spare cans, funnels and the keeper's tools, right wall.
  ctx.fillStyle = "#3c2f26";
  ctx.fillRect(700, 352, 188, 10);
  ctx.beginPath();
  ctx.moveTo(716, 362);
  ctx.lineTo(716, 386);
  ctx.lineTo(740, 362);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(872, 362);
  ctx.lineTo(872, 386);
  ctx.lineTo(848, 362);
  ctx.closePath();
  ctx.fill();
  // Small oil cans in a row.
  for (let i = 0; i < 3; i++) {
    const x = 726 + i * 44;
    ctx.fillStyle = i === 1 ? "#7a5a34" : "#8a6420";
    ctx.beginPath();
    ctx.moveTo(x - 13, 352);
    ctx.lineTo(x - 10, 322);
    ctx.quadraticCurveTo(x, 316, x + 10, 322);
    ctx.lineTo(x + 13, 352);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#6e4f16";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + 8, 324);
    ctx.quadraticCurveTo(x + 18, 314, x + 22, 306);
    ctx.stroke();
  }
  // Funnel and trimming scissors.
  ctx.fillStyle = "#9aa4bc";
  ctx.beginPath();
  ctx.moveTo(848, 318);
  ctx.lineTo(884, 318);
  ctx.lineTo(870, 340);
  ctx.lineTo(870, 352);
  ctx.lineTo(862, 352);
  ctx.lineTo(862, 340);
  ctx.closePath();
  ctx.fill();
  // A coiled spare rope and a bucket below.
  ctx.strokeStyle = "#a8875e";
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(742, 452 - i * 7, 34 - i * 4, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#4a5468";
  ctx.beginPath();
  ctx.moveTo(820, 428);
  ctx.lineTo(868, 428);
  ctx.lineTo(860, 474);
  ctx.lineTo(828, 474);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#6e7a94";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(844, 428, 22, Math.PI, 0);
  ctx.stroke();
}
