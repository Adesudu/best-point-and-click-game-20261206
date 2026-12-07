// actors.js — the people (and cat) of Gullrock, drawn as readable
// silhouettes: Wren in her teal coat and mustard scarf, old Bram with his
// beard and pipe, Miso the cottage cat. Plus the little inventory icons,
// painted on the same principles so the satchel matches the scenes.

import { glow, mix, withAlpha } from "./paint.js";

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx, x0, y0, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(x1, y1, x2, y2);
  ctx.stroke();
}

// Wren, drawn feet-at-origin, about 118px tall before scaling. `walkPhase`
// advances while she moves; `talking` bobs her head; `reach` raises an arm
// toward whatever she is using.
export function drawWren(ctx, t, pose) {
  const { walkPhase = 0, walking = false, talking = false, reach = 0 } = pose;
  const bob = walking ? Math.abs(Math.sin(walkPhase)) * 3.2 : Math.sin(t * 1.8) * 0.9;
  const swing = walking ? Math.sin(walkPhase) : 0;
  const headBob = talking ? Math.sin(t * 9) * 1.1 : 0;

  ctx.save();
  ellipse(ctx, 0, 2, 26, 6.5, "rgba(8,10,22,0.42)");
  ctx.translate(0, -bob);

  // Legs and boots, scissoring as she walks.
  const legSwing = swing * 15;
  limb(ctx, -5, -52, -6 + legSwing * 0.5, -28, -7 + legSwing, -3, 10, "#3a3550");
  limb(ctx, 6, -52, 7 - legSwing * 0.5, -28, 8 - legSwing, -3, 10, "#443e5c");
  ellipse(ctx, -6 + legSwing, -3, 9, 4.6, "#2c2016");
  ellipse(ctx, 9 - legSwing, -3, 9, 4.6, "#382a1c");

  // Coat: teal, flaring at the hem, swinging against her stride.
  const hemSway = walking ? Math.sin(walkPhase - 0.7) * 4 : Math.sin(t * 1.8) * 1.2;
  const coatGrad = ctx.createLinearGradient(-20, -104, 22, -40);
  coatGrad.addColorStop(0, "#35909a");
  coatGrad.addColorStop(0.55, "#2e7d86");
  coatGrad.addColorStop(1, "#1f5a63");
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-13, -102);
  ctx.quadraticCurveTo(-21, -70, -19 + hemSway, -42);
  ctx.quadraticCurveTo(0, -36, 19 + hemSway, -42);
  ctx.quadraticCurveTo(21, -70, 13, -102);
  ctx.quadraticCurveTo(0, -108, -13, -102);
  ctx.closePath();
  ctx.fill();
  // Coat opening, buttons, pocket.
  ctx.strokeStyle = "rgba(16,44,50,0.7)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(1, -100);
  ctx.quadraticCurveTo(2, -70, 1 + hemSway * 0.6, -42);
  ctx.stroke();
  for (let i = 0; i < 3; i++) ellipse(ctx, 6, -88 + i * 17, 2.2, 2.2, "#f0cd7e");
  ctx.strokeRect(-16, -62, 11, 10);

  // Far arm, swinging; near arm swings or reaches for the hotspot.
  const armSwing = swing * 11;
  limb(ctx, -12, -96, -19 - armSwing * 0.5, -74, -17 - armSwing, -54, 9, "#256670");
  ellipse(ctx, -17 - armSwing, -52, 4.6, 5.2, "#e8b48e");
  if (reach > 0.02) {
    const rx = 16 + reach * 20;
    const ry = -66 - reach * 22;
    limb(ctx, 12, -96, 20, -80, rx, ry, 9.5, "#2e7d86");
    ellipse(ctx, rx + 2, ry - 1, 4.8, 5.4, "#f0c096");
  } else {
    limb(ctx, 12, -96, 19 + armSwing * 0.5, -74, 17 + armSwing, -54, 9.5, "#2e7d86");
    ellipse(ctx, 17 + armSwing, -52, 4.8, 5.4, "#f0c096");
  }

  // Satchel at her hip — where the inventory lives.
  ctx.fillStyle = "#7a4a38";
  ctx.beginPath();
  ctx.moveTo(-24, -66);
  ctx.lineTo(-6, -66);
  ctx.lineTo(-8, -44);
  ctx.quadraticCurveTo(-15, -40, -22, -44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#8f5a44";
  ctx.fillRect(-24, -66, 18, 7);
  ellipse(ctx, -15, -59, 2.6, 2.6, "#f0cd7e");
  ctx.strokeStyle = "#5e3828";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-15, -66);
  ctx.quadraticCurveTo(-2, -88, 10, -100);
  ctx.stroke();

  // Head: bob haircut, determined chin, scarf flying behind.
  ctx.save();
  ctx.translate(0, headBob);
  const scarfFlutter = Math.sin(t * 5.2) * 3 + (walking ? 4 : 0);
  ctx.fillStyle = "#d9a13c";
  ctx.beginPath();
  ctx.moveTo(-8, -104);
  ctx.quadraticCurveTo(-30, -100 + scarfFlutter, -38, -84 + scarfFlutter * 1.6);
  ctx.quadraticCurveTo(-24, -82, -12, -92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c28f2e";
  ctx.beginPath();
  ctx.moveTo(-8, -100);
  ctx.quadraticCurveTo(-26, -92 + scarfFlutter, -32, -78 + scarfFlutter * 1.6);
  ctx.quadraticCurveTo(-20, -78, -10, -88);
  ctx.closePath();
  ctx.fill();
  // Face.
  ellipse(ctx, 1, -114, 13.5, 15, "#f0c096");
  // Hair: dark bob with a fringe, swinging at the ends.
  ctx.fillStyle = "#3a2a34";
  ctx.beginPath();
  ctx.moveTo(-14, -116);
  ctx.quadraticCurveTo(-15, -134, 1, -135);
  ctx.quadraticCurveTo(16, -134, 15, -114);
  ctx.quadraticCurveTo(16, -100, 11, -98);
  ctx.quadraticCurveTo(13, -112, 9, -120);
  ctx.quadraticCurveTo(0, -126, -9, -120);
  ctx.quadraticCurveTo(-13, -110, -11, -98);
  ctx.quadraticCurveTo(-15, -102, -14, -116);
  ctx.closePath();
  ctx.fill();
  // Eye, brow, mouth: small but alive.
  ellipse(ctx, 7.5, -114, 1.7, 2.3, "#2c2016");
  ctx.strokeStyle = "#3a2a34";
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(4.4, -119.5);
  ctx.quadraticCurveTo(7.5, -121, 10.4, -119.8);
  ctx.stroke();
  ctx.strokeStyle = "#a85f4a";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (talking) {
    ctx.ellipse(7, -105.5, 2.6, 1.8 + Math.abs(Math.sin(t * 9)) * 1.6, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(4.6, -105);
    ctx.quadraticCurveTo(7.2, -103.8, 9.8, -105.2);
  }
  ctx.stroke();
  ellipse(ctx, 11, -108, 3.6, 2.6, "rgba(217,106,106,0.4)");
  // Scarf wrap at the throat.
  ctx.fillStyle = "#d9a13c";
  ctx.beginPath();
  ctx.moveTo(-11, -104);
  ctx.quadraticCurveTo(0, -97, 12, -104);
  ctx.quadraticCurveTo(12, -95, 0, -91);
  ctx.quadraticCurveTo(-12, -95, -11, -104);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#b4832a";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-9, -99);
  ctx.quadraticCurveTo(0, -94, 10, -99);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// Old Bram, keeper of Gullrock for fifty years, drawn feet-at-origin and a
// head taller than Wren. His pipe smokes; his beard moves when he talks;
// his spectacles appear once Wren returns them.
export function drawBram(ctx, t, pose) {
  const { talking = false, hasSpectacles = false, lampLit = false } = pose;
  const breathe = Math.sin(t * 1.3) * 0.8;
  const beardSway = talking ? Math.sin(t * 8) * 1.4 : Math.sin(t * 1.3) * 0.5;

  ctx.save();
  ellipse(ctx, 0, 2, 30, 7, "rgba(8,10,22,0.42)");
  ctx.translate(0, -breathe);

  // Boots and oilskin trousers.
  limb(ctx, -8, -58, -10, -30, -11, -4, 12, "#2e2a38");
  limb(ctx, 9, -58, 11, -30, 12, -4, 12, "#38334a");
  ellipse(ctx, -10, -3, 11, 5, "#1e1812");
  ellipse(ctx, 13, -3, 11, 5, "#261e16");

  // Long keeper's coat, navy gone grey at the seams.
  const coatGrad = ctx.createLinearGradient(-24, -122, 26, -44);
  coatGrad.addColorStop(0, "#3d4a6e");
  coatGrad.addColorStop(0.6, "#2f3a58");
  coatGrad.addColorStop(1, "#232c47");
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-17, -120);
  ctx.quadraticCurveTo(-26, -82, -23, -46);
  ctx.quadraticCurveTo(0, -40, 23, -46);
  ctx.quadraticCurveTo(26, -82, 17, -120);
  ctx.quadraticCurveTo(0, -127, -17, -120);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(14,18,36,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.lineTo(0, -46);
  ctx.stroke();
  for (let i = 0; i < 4; i++) ellipse(ctx, 5.5, -106 + i * 18, 2.4, 2.4, "#c9a24b");
  // Brass keeper's badge.
  ellipse(ctx, -11, -104, 4.6, 4.6, "#f0cd7e");
  ellipse(ctx, -11, -104, 2.4, 2.4, "#b96a12");

  // Arms: one on his cane, one holding the pipe up.
  limb(ctx, -16, -114, -27, -88, -26, -62, 11, "#2a3452");
  ellipse(ctx, -26, -60, 5.4, 6, "#d9a67e");
  // Cane.
  ctx.strokeStyle = "#5e4230";
  ctx.lineWidth = 4.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-26, -66);
  ctx.quadraticCurveTo(-30, -34, -29, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-22, -68, 6, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  // Pipe arm, bent up to his mouth.
  limb(ctx, 16, -114, 27, -92, 17, -118, 11, "#33415e");
  ellipse(ctx, 16, -119, 5.4, 6, "#e0ae84");

  // Head: weathered face, great grey beard, flat cap.
  ellipse(ctx, 0, -134, 14.5, 16, "#e0ae84");
  // Beard, flowing over his chest.
  ctx.fillStyle = "#b8bcc9";
  ctx.beginPath();
  ctx.moveTo(-13, -130);
  ctx.quadraticCurveTo(-16, -104, -7 + beardSway, -84);
  ctx.quadraticCurveTo(0, -78 + beardSway, 7 + beardSway, -84);
  ctx.quadraticCurveTo(16, -104, 13, -130);
  ctx.quadraticCurveTo(6, -120, 0, -121);
  ctx.quadraticCurveTo(-6, -120, -13, -130);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(120,128,150,0.7)";
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, -122);
    ctx.quadraticCurveTo(i * 5.6 + beardSway * 0.6, -102, i * 3.4 + beardSway, -86);
    ctx.stroke();
  }
  // Moustache and mouth.
  ellipse(ctx, 0, -123, 8.5, 3.6, "#c9cdd9");
  if (talking) ellipse(ctx, 0, -119.5, 3, 2 + Math.abs(Math.sin(t * 8)) * 1.6, "#6e4234");
  // Nose, eyes under bushy brows.
  ellipse(ctx, 1, -129, 3.4, 4.6, "#d09a70");
  ellipse(ctx, -6.4, -136, 1.8, 2.2, "#241c14");
  ellipse(ctx, 7.4, -136, 1.8, 2.2, "#241c14");
  ctx.strokeStyle = "#aab0c2";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, -141);
  ctx.quadraticCurveTo(-6, -143.4, -2.4, -141.4);
  ctx.moveTo(3.6, -141.4);
  ctx.quadraticCurveTo(7.4, -143.4, 11, -141);
  ctx.stroke();
  if (hasSpectacles) {
    ctx.strokeStyle = "#f0cd7e";
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(-6.4, -136, 5.6, 0, Math.PI * 2);
    ctx.arc(7.4, -136, 5.6, 0, Math.PI * 2);
    ctx.moveTo(-0.8, -136);
    ctx.lineTo(1.8, -136);
    ctx.stroke();
  }
  // Flat cap.
  ctx.fillStyle = "#4a4238";
  ctx.beginPath();
  ctx.moveTo(-15, -146);
  ctx.quadraticCurveTo(-13, -160, 1, -161);
  ctx.quadraticCurveTo(15, -160, 15, -147);
  ctx.quadraticCurveTo(0, -142, -15, -146);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 8, -145, 13, 3.4, "#3c362c");
  ellipse(ctx, 0, -160, 3, 2.4, "#5e5446");

  // The pipe, bowl glowing, smoke curling into the wind.
  ctx.save();
  ctx.translate(13, -121);
  ctx.rotate(0.5);
  ctx.fillStyle = "#4a2f22";
  ctx.fillRect(-2, -14, 4.4, 16);
  ctx.beginPath();
  ctx.moveTo(-5.4, -22);
  ctx.lineTo(5.4, -22);
  ctx.lineTo(3.6, -12);
  ctx.lineTo(-3.6, -12);
  ctx.closePath();
  ctx.fill();
  const ember = 0.65 + 0.35 * Math.sin(t * 2.4);
  glow(ctx, 0, -22, 11, "#ff8a3c", 0.55 * ember);
  ellipse(ctx, 0, -22, 3.6, 1.8, mix("#7a3b1e", "#ff9a3c", ember));
  ctx.restore();
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const puff = (t * 0.3 + i * 0.25) % 1;
    ctx.globalAlpha = 0.3 * (1 - puff);
    ellipse(
      ctx,
      20 + puff * 30,
      -146 - puff * 34,
      4 + puff * 9,
      3 + puff * 6.5,
      "#c8d4ee",
    );
  }
  ctx.restore();
  if (lampLit) glow(ctx, 0, -96, 66, "#ffb84d", 0.16);
  ctx.restore();
}

// Miso, the cottage cat, sovereign of the rug. Blinks, tail flicks, and
// purrs when petted (`purr` 0..1 closes her eyes).
export function drawCat(ctx, t, pose) {
  const { purr = 0 } = pose;
  const blink = (t % 4.7) > 4.45 || purr > 0.4;
  const tailFlick = Math.sin(t * 1.9) * 7 + (purr > 0.4 ? Math.sin(t * 7) * 3 : 0);
  const breathe = Math.sin(t * (purr > 0.4 ? 5.2 : 1.7)) * 0.7;

  ctx.save();
  ellipse(ctx, 0, 2, 30, 6.5, "rgba(20,14,8,0.4)");
  // Tail curled around her, tip flicking.
  ctx.strokeStyle = "#c97a3c";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.quadraticCurveTo(38, -2, 34, -16);
  ctx.quadraticCurveTo(31, -26, 24 + tailFlick * 0.4, -30 - Math.abs(tailFlick) * 0.3);
  ctx.stroke();
  ctx.strokeStyle = "#a85f2a";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(27 + tailFlick * 0.3, -27 - Math.abs(tailFlick) * 0.25);
  ctx.lineTo(24 + tailFlick * 0.4, -30 - Math.abs(tailFlick) * 0.3);
  ctx.stroke();
  // Body, loaf-shaped and content.
  ctx.fillStyle = "#d98a44";
  ctx.beginPath();
  ctx.moveTo(-27, -4);
  ctx.quadraticCurveTo(-30, -30 - breathe, -8, -36 - breathe);
  ctx.quadraticCurveTo(18, -40 - breathe, 26, -22);
  ctx.quadraticCurveTo(30, -8, 24, -4);
  ctx.closePath();
  ctx.fill();
  // Tabby stripes.
  ctx.strokeStyle = "rgba(150,84,36,0.75)";
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-12 + i * 10, -37 - breathe + Math.abs(i - 1.5) * 2);
    ctx.quadraticCurveTo(-10 + i * 10, -26, -12 + i * 10, -16);
    ctx.stroke();
  }
  // Cream chest and front paws.
  ellipse(ctx, -16, -16, 10, 13, "#f3e0c2");
  ellipse(ctx, -20, -3.4, 8, 3.6, "#f3e0c2");
  ellipse(ctx, -5, -3.4, 8, 3.6, "#eedaB8".toLowerCase());
  // Head.
  ellipse(ctx, -17, -42 - breathe, 14.5, 12.5, "#e0964e");
  // Ears.
  ctx.fillStyle = "#d98a44";
  ctx.beginPath();
  ctx.moveTo(-29, -50 - breathe);
  ctx.lineTo(-27, -64 - breathe);
  ctx.lineTo(-18, -53 - breathe);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-14, -53 - breathe);
  ctx.lineTo(-6, -64 - breathe);
  ctx.lineTo(-3, -49 - breathe);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8a8a0";
  ctx.beginPath();
  ctx.moveTo(-26.4, -52 - breathe);
  ctx.lineTo(-25.4, -60 - breathe);
  ctx.lineTo(-20, -53 - breathe);
  ctx.closePath();
  ctx.fill();
  // Muzzle, nose, whiskers.
  ellipse(ctx, -24, -36 - breathe, 7.5, 5.6, "#f3e0c2");
  ellipse(ctx, -29.5, -39 - breathe, 2.2, 1.7, "#c96a72");
  ctx.strokeStyle = "rgba(243,233,210,0.85)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-28, -37 - breathe + i * 2);
    ctx.lineTo(-42, -40 - breathe + i * 3.4);
    ctx.stroke();
  }
  // Eyes: amber slits, or closed in bliss.
  if (blink) {
    ctx.strokeStyle = "#5e3820";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-27, -45 - breathe);
    ctx.quadraticCurveTo(-23.6, -43.4 - breathe, -20.4, -45 - breathe);
    ctx.moveTo(-14, -45 - breathe);
    ctx.quadraticCurveTo(-10.6, -43.4 - breathe, -7.4, -45 - breathe);
    ctx.stroke();
  } else {
    ellipse(ctx, -23.6, -45 - breathe, 3.1, 3.8, "#7a9a3c");
    ellipse(ctx, -10.6, -45 - breathe, 3.1, 3.8, "#7a9a3c");
    ellipse(ctx, -23.6, -45 - breathe, 1.1, 3, "#241c14");
    ellipse(ctx, -10.6, -45 - breathe, 1.1, 3, "#241c14");
    ellipse(ctx, -24.6, -46.6 - breathe, 0.9, 0.9, "#ffffff");
    ellipse(ctx, -11.6, -46.6 - breathe, 0.9, 0.9, "#ffffff");
  }
  // Forehead M.
  ctx.strokeStyle = "rgba(150,84,36,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -54 - breathe);
  ctx.lineTo(-20, -50 - breathe);
  ctx.lineTo(-16.6, -54 - breathe);
  ctx.lineTo(-13, -50 - breathe);
  ctx.lineTo(-9.6, -54 - breathe);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------- inventory icons ---

// One painter per satchel object, drawn into a 58x58 slot.
export function drawItemIcon(ctx, itemId, t) {
  ctx.save();
  ctx.translate(29, 31);
  switch (itemId) {
    case "brassKey": {
      ctx.rotate(-0.5);
      ctx.strokeStyle = "#f0cd7e";
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.arc(-11, 0, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(19, 0);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(12, 8);
      ctx.moveTo(19, 0);
      ctx.lineTo(19, 10);
      ctx.stroke();
      ellipse(ctx, -13, -3, 2.4, 2.4, "#fff3cf");
      break;
    }
    case "spareWick": {
      ctx.fillStyle = "#cbbfa3";
      ctx.beginPath();
      ctx.moveTo(-19, 12);
      ctx.lineTo(-14, -14);
      ctx.lineTo(14, -14);
      ctx.lineTo(19, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f3e9d2";
      ctx.fillRect(-15, -8, 30, 13);
      ctx.strokeStyle = "#b4a482";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-12, -4 + i * 4.4);
        ctx.lineTo(12, -4 + i * 4.4);
        ctx.stroke();
      }
      ctx.fillStyle = "#8a4a3c";
      ctx.font = "bold 7.5px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("WICK", 0, 11);
      break;
    }
    case "oilCanEmpty":
    case "oilCanFull": {
      const full = itemId === "oilCanFull";
      ctx.fillStyle = "#8a6420";
      ctx.beginPath();
      ctx.moveTo(-14, 18);
      ctx.lineTo(-11, -12);
      ctx.quadraticCurveTo(0, -19, 11, -12);
      ctx.lineTo(14, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#a37a28";
      ctx.fillRect(-12, -2, 24, 5);
      ctx.strokeStyle = "#8a6420";
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(8, -14);
      ctx.quadraticCurveTo(19, -22, 23, -28);
      ctx.stroke();
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(-13, -8, 9, Math.PI * 0.6, Math.PI * 1.7);
      ctx.stroke();
      if (full) {
        glow(ctx, 0, 2, 20, "#f0cd7e", 0.4 + Math.sin(t * 3) * 0.08);
        ellipse(ctx, 0, -15, 6.4, 3, "#f0cd7e");
        const drip = (t * 0.8) % 1;
        ellipse(ctx, 23, -26 + drip * 12, 2, 2.8, withAlpha("#f0cd7e", 0.9 - drip * 0.6));
      } else {
        ellipse(ctx, 0, -15, 6.4, 3, "#4a3a17");
      }
      break;
    }
    case "wrench": {
      ctx.rotate(0.65);
      ctx.fillStyle = "#9aa4bc";
      ctx.beginPath();
      ctx.arc(0, -14, 10.5, Math.PI * 0.72, Math.PI * 2.28);
      ctx.lineTo(3.4, -6);
      ctx.lineTo(3.4, 20);
      ctx.quadraticCurveTo(0, 24, -3.4, 20);
      ctx.lineTo(-3.4, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c8d4ee";
      ctx.fillRect(-3.4, -2, 2.6, 20);
      ellipse(ctx, 0, 15, 2.2, 2.2, "#4a5468");
      break;
    }
    case "dampMatches": {
      ctx.rotate(-0.08);
      ctx.fillStyle = "#8a4a42";
      ctx.beginPath();
      ctx.moveTo(-20, -11);
      ctx.lineTo(20, -13);
      ctx.lineTo(19, 13);
      ctx.lineTo(-19, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d9cbb0";
      ctx.fillRect(-20, -4, 40, 8);
      ctx.fillStyle = "#6e3a34";
      ctx.font = "bold 8px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("MATCHES", 0, 2.6);
      // A soggy match leaning out, head crumbled.
      ctx.strokeStyle = "#c9b18a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -12);
      ctx.quadraticCurveTo(14, -20, 19, -21);
      ctx.stroke();
      ellipse(ctx, 20, -21, 3.4, 2.8, "#5e4a3e");
      ellipse(ctx, -12, 8, 5, 3, "rgba(70,90,130,0.55)");
      break;
    }
    case "spectacles": {
      ctx.strokeStyle = "#f0cd7e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-11, 0, 9.5, 0, Math.PI * 2);
      ctx.arc(11, 0, 9.5, 0, Math.PI * 2);
      ctx.moveTo(-1.5, -2);
      ctx.quadraticCurveTo(0, -5, 1.5, -2);
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-20.5, -2);
      ctx.quadraticCurveTo(-26, -8, -24, -15);
      ctx.moveTo(20.5, -2);
      ctx.quadraticCurveTo(26, -8, 24, -15);
      ctx.stroke();
      ctx.strokeStyle = "rgba(207,224,255,0.75)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(-8, -5);
      ctx.moveTo(6, 4);
      ctx.lineTo(14, -5);
      ctx.stroke();
      // Twine mending on one arm.
      ctx.strokeStyle = "#a8875e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, -6);
      ctx.lineTo(25, -9);
      ctx.moveTo(23, -4);
      ctx.lineTo(26, -7);
      ctx.stroke();
      break;
    }
    case "stormLighter": {
      ctx.fillStyle = "#a37a28";
      ctx.beginPath();
      ctx.moveTo(-10, 18);
      ctx.lineTo(-10, -6);
      ctx.quadraticCurveTo(-10, -12, -4, -12);
      ctx.lineTo(6, -12);
      ctx.quadraticCurveTo(11, -12, 11, -6);
      ctx.lineTo(11, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c9a24b";
      ctx.fillRect(-10, 2, 21, 4);
      ctx.fillStyle = "#6e4f16";
      ctx.fillRect(-6, -18, 13, 7);
      // The flame it is famous for.
      const flicker = Math.sin(t * 12) * 1.4;
      glow(ctx, 0, -26, 20, "#ffb84d", 0.65);
      ctx.fillStyle = "#ff9a3c";
      ctx.beginPath();
      ctx.moveTo(-4.6, -17);
      ctx.quadraticCurveTo(-5, -28, flicker, -37);
      ctx.quadraticCurveTo(5, -28, 4.6, -17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffe9bb";
      ctx.beginPath();
      ctx.moveTo(-2.4, -17);
      ctx.quadraticCurveTo(-2.6, -25, flicker * 0.6, -30);
      ctx.quadraticCurveTo(2.6, -25, 2.4, -17);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}
