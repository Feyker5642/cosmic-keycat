// 宇宙貓貓（Cosmic KeyCat）雙層「銳利純白刀模貼紙描邊」＋雙層物理接觸柔影 Canvas 2D 著色器。
// 秘訣：3 層離屏畫布（2 階賽璐珞融合剪影 → 實心純白刀模層 → 單次乾淨外陰影），支援自訂配色、
// 耳型、配件（土星環／領結／眼鏡）、呆萌 •‿• 豆豆眼模式、雙層物理柔影、星塵蝴蝶與前後分層紙箱。

import { CLIP_MAP } from "./cosmicClips.js";
import { BUILTIN_COATS, resolveCoat } from "./keycatConfig.js";
import { projectPose } from "./cosmicRig.js";

export const COATS = BUILTIN_COATS;

let silCanvas = null;
let silCtx = null;
let maskCanvas = null;
let maskCtx = null;
let stickerCanvas = null;
let stickerCtx = null;

function ensureOffscreen(size = 320) {
  if (typeof document === "undefined") return null;
  if (!silCanvas || silCanvas.width !== size) {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      return [c, c.getContext("2d")];
    };
    [silCanvas, silCtx] = mk();
    [maskCanvas, maskCtx] = mk();
    [stickerCanvas, stickerCtx] = mk();
  }
  return { silCanvas, silCtx, maskCanvas, maskCtx, stickerCanvas, stickerCtx, size };
}

function capsule(ctx, a, b, rA, rB, color) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  ctx.fillStyle = color;
  if (d < 0.5) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, Math.max(rA, rB), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const ang = Math.atan2(dy, dx);
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  ctx.beginPath();
  ctx.moveTo(a.x + nx * rA, a.y + ny * rA);
  ctx.lineTo(b.x + nx * rB, b.y + ny * rB);
  ctx.arc(b.x, b.y, rB, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
  ctx.lineTo(a.x - nx * rA, a.y - ny * rA);
  ctx.arc(a.x, a.y, rA, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();
}

// 飽滿幼貓三角形尖耳：支援經典 / 圓潤 / 尖長三種耳型，並於正面朝向繪製柔和內耳細節。
function drawPlushCatEar(ctx, head, earTip, scale, color, earStyle = "classic", innerColor = null) {
  const dx = earTip.x - head.x;
  const dy = earTip.y - head.y;
  const rawLen = Math.hypot(dx, dy) || 1;
  const lenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
  const len = rawLen * lenScale;
  const ux = dx / rawLen;
  const uy = dy / rawLen;
  const px = -uy;
  const py = ux;
  const tipX = head.x + ux * len;
  const tipY = head.y + uy * len;
  const baseDist = 5.5 * scale;
  const halfW = (earStyle === "plump" ? 11.8 : earStyle === "tall" ? 9.6 : 10.8) * scale;
  const tipR = (earStyle === "plump" ? 4.4 : earStyle === "tall" ? 1.8 : 2.5) * scale;
  const bx = head.x + ux * baseDist;
  const by = head.y + uy * baseDist;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bx + px * halfW, by + py * halfW);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 + px * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    by + uy * len * 0.58 + py * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    tipX + px * tipR,
    tipY + py * tipR,
  );
  ctx.quadraticCurveTo(tipX + ux * 1.9 * scale, tipY + uy * 1.9 * scale, tipX - px * tipR, tipY - py * tipR);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 - px * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    by + uy * len * 0.58 - py * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    bx - px * halfW,
    by - py * halfW,
  );
  ctx.closePath();
  ctx.fill();

  if (innerColor) {
    const iStart = baseDist + len * 0.2;
    const iTip = baseDist + len * 0.68;
    const iW = halfW * 0.44;
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(head.x + ux * iStart + px * iW, head.y + uy * iStart + py * iW);
    ctx.quadraticCurveTo(head.x + ux * iTip, head.y + uy * iTip, head.x + ux * iStart - px * iW, head.y + uy * iStart - py * iW);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTailRibbon(ctx, pts, scale, puff, color) {
  const baseR = (5.0 + puff * 3.8) * scale;
  const tipR = (2.5 + puff * 2.6) * scale;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const t0 = i / (pts.length - 1);
    const t1 = (i + 1) / (pts.length - 1);
    capsule(ctx, pts[i], pts[i + 1], baseR * (1 - t0) + tipR * t0, baseR * (1 - t1) + tipR * t1, color);
  }
}

function drawFourPointStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function drawHaloArc(ctx, hx, hy, rollAngle, s, time, coat, isFront) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(rollAngle - 0.12 + Math.sin(time * 2.1) * 0.045);
  ctx.strokeStyle = isFront ? coat.halo : coat.haloBack;
  ctx.lineWidth = (isFront ? 1.8 : 1.45) * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (isFront) {
    ctx.ellipse(0, 0, 14 * s, 3.3 * s, 0, 0.08 * Math.PI, 0.92 * Math.PI);
  } else {
    ctx.ellipse(0, 0, 14 * s, 3.3 * s, 0, 1.05 * Math.PI, 1.95 * Math.PI);
  }
  ctx.stroke();

  const satAngle = time * 2.2;
  const sinA = Math.sin(satAngle);
  if ((isFront && sinA >= 0) || (!isFront && sinA < 0)) {
    drawFourPointStar(ctx, Math.cos(satAngle) * 14 * s, sinA * 3.3 * s, 3.8 * s, coat.haloStar);
  }
  ctx.restore();
}

// 依頭部實際「頭心 → 兩耳中點」向量推算真實頭頂法線與歪頭角，確保任何翻滾／歪頭光環與眼神都完美貼合
function computeHeadFrame(proj) {
  const earMidX = (proj.earL.x + proj.earR.x) * 0.5;
  const earMidY = (proj.earL.y + proj.earR.y) * 0.5;
  const dx = earMidX - proj.head.x;
  const dy = earMidY - proj.head.y;
  const len = Math.hypot(dx, dy) || 1;
  const upX = dx / len;
  const upY = dy / len;
  const rollAngle = Math.atan2(upX, -upY);
  return { upX, upY, earDist: len, rollAngle };
}

// 側面小精靈式「小巧圓潤去背貓嘴」（destination-out）：
// 嚴格壓低縮小在臉部前下緣（y ∈ [+6.4, +13.0]，切入深度僅 x >= 12.0），
// 眼睛底緣在 y <= 0.0，中間保有超過 6 單位（約 10px）完整黑毛皮，眼睛絕不懸空、絕不碰裂口！
function carveSideMouth(sctx, headPt, rollAngle, facingDir, openAmt, s) {
  const op = Math.max(0.15, Math.min(1, openAmt));
  sctx.save();
  sctx.translate(headPt.x, headPt.y);
  sctx.rotate(rollAngle);
  sctx.scale(facingDir, 1);
  sctx.globalCompositeOperation = "destination-out";

  const ux = 19.6 * s;
  const uy = (6.8 - op * 0.4) * s; // 嚴格低於臉頰中線（+6.4*s），離眼睛底緣(0.0)留出超大完整毛皮！
  const cornerInX = 12.2 * s; // 淺巧可愛小嘴，不深切進臉心
  const cornerMidY = (8.6 + op * 0.6) * s;
  const lx = 18.4 * s;
  const ly = (9.6 + op * 3.5) * s; // 最張開時只在 +13.1*s，緊貼圓下巴

  sctx.fillStyle = "#000";
  sctx.beginPath();
  sctx.moveTo(ux + 4 * s, uy - 0.3 * s);
  sctx.lineTo(ux, uy);
  sctx.quadraticCurveTo(15.6 * s, 7.0 * s, 13.4 * s, 7.5 * s);
  sctx.quadraticCurveTo(cornerInX, cornerMidY, 13.4 * s, (9.8 + op * 1.4) * s);
  sctx.quadraticCurveTo(15.6 * s, (10.2 + op * 2.4) * s, lx, ly);
  sctx.lineTo(lx + 4 * s, ly + 2.0 * s);
  sctx.closePath();
  sctx.fill();
  sctx.restore();
}

// 繪製俐落連續的貓咪「w」小嘴（兩段二次貝茲曲線共用中峰，零頂部誤連線！）
function drawCatW(ctx, width, height, strokeColor, lineW) {
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineW;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-width, -height * 0.25);
  ctx.quadraticCurveTo(-width * 0.5, height, 0, -height * 0.2);
  ctx.quadraticCurveTo(width * 0.5, height, width, -height * 0.25);
  ctx.stroke();
}

// 雙層物理接觸柔影：依實際投影寬度自動隨橫走／端坐變形，貼地深核＋外緣羽化漸層，離地自然變淡擴散。
function drawGroundShadow(ctx, proj, ox, oy) {
  const s = proj.scale;
  const groundY = oy + proj.lift * s;
  const xs = [proj.pelvis.x, proj.chest.x, proj.pawFL.x, proj.pawFR.x, proj.pawBL.x, proj.pawBR.x];
  const spanX = Math.max(...xs) - Math.min(...xs);
  const footCenterX = (Math.min(...xs) + Math.max(...xs)) * 0.5;
  const liftNorm = Math.min(1, Math.max(0, proj.lift / 68));
  const airFactor = Math.max(0.32, 1 - liftNorm * 0.62);
  const contactFactor = Math.max(0, 1 - proj.lift / 22);
  const baseRx = Math.max(25 * s, spanX * 0.58 + 14 * s);
  const rx = baseRx * (0.94 + liftNorm * 0.22);
  const ry = (7.6 + (proj.pose.sitPlump || 0) * 1.5) * s * (0.95 + liftNorm * 0.14);
  const sx = footCenterX + 2.4 * s;
  const sy = groundY + 1.4 * s;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, ry / rx);
  const penumbra = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx * 1.18);
  penumbra.addColorStop(0, `rgba(12, 24, 56, ${(0.22 * airFactor).toFixed(3)})`);
  penumbra.addColorStop(0.55, `rgba(15, 27, 56, ${(0.1 * airFactor).toFixed(3)})`);
  penumbra.addColorStop(1, "rgba(15, 27, 56, 0)");
  ctx.fillStyle = penumbra;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 1.18, 0, Math.PI * 2);
  ctx.fill();

  if (contactFactor > 0.04) {
    const umbra = ctx.createRadialGradient(-1.5 * s, 0, 0, -1.5 * s, 0, rx * 0.66);
    umbra.addColorStop(0, `rgba(10, 20, 48, ${(0.26 * contactFactor).toFixed(3)})`);
    umbra.addColorStop(1, "rgba(10, 20, 48, 0)");
    ctx.fillStyle = umbra;
    ctx.beginPath();
    ctx.arc(-1.5 * s, 0, rx * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBowTie(ctx, proj, coat) {
  const s = proj.scale;
  const frontAmt = Math.sin(proj.yaw);
  if (frontAmt < 0.08) return;
  const bx = proj.chest.x * 0.55 + proj.neck.x * 0.45;
  const by = proj.chest.y * 0.52 + proj.neck.y * 0.48 + 4.5 * s;
  const w = 8.5 * s * Math.min(1, frontAmt * 1.2 + 0.35);
  const h = 4.6 * s;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = coat.halo === "#FFF038" ? "#FFF038" : "#0B4DFF";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w, -h);
  ctx.lineTo(-w, h);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, -h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFF038";
  ctx.beginPath();
  ctx.arc(0, 0, 2.4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCosmicCat(ctx, proj, { coatName = "cosmic", appearance = null, showBones = false, hideShadow = false, time = 0, lookAngle = null } = {}) {
  const coat = appearance ? resolveCoat(appearance) : resolveCoat(coatName);
  const effectiveCoatId = appearance?.coat ?? coatName;
  const faceStyle = appearance?.faceStyle ?? "star";
  const accessory = appearance?.accessory ?? "halo";
  const earStyle = appearance?.earStyle ?? "classic";
  const s = proj.scale;
  const off = ensureOffscreen(320);
  if (!off) return;

  const { silCanvas: sc, silCtx: sctx, maskCanvas: mc, maskCtx: mctx, stickerCanvas: stc, stickerCtx: stctx, size } = off;
  const cx = size * 0.5;
  const cy = size * 0.78;
  const ox = proj.pelvis.x * 0.35 + proj.chest.x * 0.65;
  // 翻滾時四爪朝天，以軀幹與四爪最低點取參考基準避免離屏畫布偏位
  const oy = Math.max(proj.pelvis.y + 12 * s, proj.pawFL.y, proj.pawFR.y, proj.pawBL.y, proj.pawBR.y) + 4 * s;
  const shift = (pt) => ({ x: cx + (pt.x - ox), y: cy + (pt.y - oy), depth: pt.depth });

  const L = {
    pelvis: shift(proj.pelvis),
    spine: shift(proj.spine),
    chest: shift(proj.chest),
    neck: shift(proj.neck),
    head: shift(proj.head),
    earL: shift(proj.earL),
    earR: shift(proj.earR),
    shoulderFL: shift(proj.shoulderFL),
    shoulderFR: shift(proj.shoulderFR),
    pawFL: shift(proj.pawFL),
    pawFR: shift(proj.pawFR),
    hipBL: shift(proj.hipBL),
    hipBR: shift(proj.hipBR),
    pawBL: shift(proj.pawBL),
    pawBR: shift(proj.pawBR),
    tail: proj.tail.map(shift),
  };

  const plump = proj.pose.sitPlump || 0;
  const headFrame = computeHeadFrame(proj);
  const sideAmt = Math.abs(Math.cos(proj.yaw));
  const facingDir = Math.cos(proj.yaw) >= 0 ? 1 : -1;
  const jawOpen = proj.pose.jawOpen || 0;
  // 側面且張嘴動作（飛撲／咬碎／側面喵叫）啟動「小精靈式去背咬嘴」剪影挖空！
  const useSideCarvedMouth = sideAmt > 0.55 && jawOpen > 0.14;

  // --- Pass 1：離屏融合成無縫有機剪影（腹下留空、短萌四肢、端坐圓潤梨形） ---
  sctx.clearRect(0, 0, size, size);
  const parts = [
    { z: L.tail[2].depth - 2, draw: () => drawTailRibbon(sctx, L.tail, s, proj.pose.tailPuff, coat.fur) },
    { z: L.pawBL.depth, draw: () => capsule(sctx, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s, 4.3 * s, coat.fur) },
    { z: L.pawBR.depth, draw: () => capsule(sctx, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s, 4.3 * s, coat.fur) },
    { z: L.pelvis.depth, draw: () => capsule(sctx, L.pelvis, L.spine, (12.2 + plump * 3.0) * s, (11.5 + plump * 1.4) * s, coat.fur) },
    { z: L.chest.depth, draw: () => capsule(sctx, L.spine, L.chest, (11.5 + plump * 1.2) * s, (11.8 + plump * 0.6) * s, coat.fur) },
    { z: L.neck.depth, draw: () => capsule(sctx, L.chest, L.head, 9.8 * s, 9.6 * s, coat.fur) },
    { z: L.pawFL.depth, draw: () => capsule(sctx, L.shoulderFL, L.pawFL, 5.2 * s, 4.1 * s, coat.fur) },
    { z: L.pawFR.depth, draw: () => capsule(sctx, L.shoulderFR, L.pawFR, 5.2 * s, 4.1 * s, coat.fur) },
    {
      z: L.head.depth + 2,
      draw: () => {
        const showInnerEar = Math.sin(proj.yaw) > -0.1;
        drawPlushCatEar(sctx, L.head, L.earL, s, coat.fur, earStyle, showInnerEar ? coat.earInner : null);
        drawPlushCatEar(sctx, L.head, L.earR, s, coat.fur, earStyle, showInnerEar ? coat.earInner : null);
        sctx.fillStyle = coat.fur;
        sctx.save();
        sctx.translate(L.head.x, L.head.y);
        sctx.rotate(headFrame.rollAngle);
        sctx.beginPath();
        sctx.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();
      },
    },
  ];
  parts.sort((a, b) => a.z - b.z);
  for (const part of parts) part.draw();

  if (useSideCarvedMouth) {
    carveSideMouth(sctx, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
  }

  // 2 階賽璐珞體積光影（左上柔亮面＋下腹立體壓暗＋星塵點綴）
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";
  const rimGrad = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 13 * s, 3, L.chest.x, L.chest.y, 58 * s);
  rimGrad.addColorStop(0, coat.furRim);
  rimGrad.addColorStop(1, coat.furRimEnd);
  sctx.fillStyle = rimGrad;
  sctx.fillRect(0, 0, size, size);

  if (coat.furShade) {
    const shadeGrad = sctx.createLinearGradient(0, L.spine.y - 2 * s, 0, cy + 8 * s);
    shadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(0.62, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(1, coat.furShade);
    sctx.fillStyle = shadeGrad;
    sctx.fillRect(0, 0, size, size);
  }

  const stars = [
    [L.pelvis.x - 3 * s, L.pelvis.y - 2 * s, 2.8, 0.4, coat.starMain],
    [L.spine.x + 2 * s, L.spine.y - 3 * s, 2.0, 2.1, coat.starAlt],
    [L.tail[2].x, L.tail[2].y, 2.2, 3.8, coat.starMain],
  ];
  for (const [sx, sy, sr, ph, col] of stars) {
    sctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(time * 2.2 + ph));
    drawFourPointStar(sctx, sx, sy, sr * s, col);
  }
  sctx.restore();

  // --- Pass 2：零陰影合成 100% 銳利實心純白刀模貼紙圖層 ---
  mctx.clearRect(0, 0, size, size);
  mctx.drawImage(sc, 0, 0);
  mctx.globalCompositeOperation = "source-in";
  mctx.fillStyle = "#FFFFFF";
  mctx.fillRect(0, 0, size, size);
  mctx.globalCompositeOperation = "source-over";

  const stickerBorder = Math.max(3.4, 4.1 * s);
  stctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 16; i += 1) {
    const ang = (Math.PI * 2 * i) / 16;
    stctx.drawImage(mc, Math.cos(ang) * stickerBorder, Math.sin(ang) * stickerBorder);
  }
  stctx.drawImage(mc, 0, 0);

  const drawX = ox - cx;
  const drawY = oy - cy;

  if (!hideShadow) drawGroundShadow(ctx, proj, ox, oy);

  // 沿著真實「頭頂法線」浮於雙耳之上的土星環（可依配件設定開關）
  const haloOffset = headFrame.earDist + 8.5 * s + Math.sin(time * 3.1) * 1.3 * s;
  const haloX = proj.head.x + headFrame.upX * haloOffset;
  const haloY = proj.head.y + headFrame.upY * haloOffset;
  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, false);
  }

  // --- Pass 3：單次繪製純白貼紙＋乾淨薄外陰影 ---
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(stc, drawX, drawY);
  ctx.restore();

  if (coat.innerStroke) {
    mctx.clearRect(0, 0, size, size);
    mctx.drawImage(sc, 0, 0);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = coat.innerStroke;
    mctx.fillRect(0, 0, size, size);
    mctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI * 2 * i) / 8;
      ctx.drawImage(mc, drawX + Math.cos(ang) * 1.35, drawY + Math.sin(ang) * 1.35);
    }
  }

  ctx.globalAlpha = showBones ? 0.84 : 1;
  ctx.drawImage(sc, drawX, drawY);
  ctx.globalAlpha = 1;

  const tip = proj.tail[proj.tail.length - 1];
  drawFourPointStar(ctx, tip.x, tip.y, 4.0 * s, coat.haloStar);

  // --- 3D 朝向極簡星眸與鎖臉小嘴（用雙眼實測傾角鎖死五官相對座標，翻滾／歪頭 0 飄移！） ---
  const head3 = proj.pose.head;
  // 側面張嘴時放大驚訝大眼（rx=4.6, ry=5.5）並穩置於上臉頰（x=+11.8, y=-3.8 → 底緣 +1.7），
  // 與下方小咬嘴上唇（+6.4）仍保有 4.7 單位（~7px）實心黑毛皮安全距！
  const eyeXOff = useSideCarvedMouth ? 11.8 : 14.2;
  const eyeLift = useSideCarvedMouth ? -3.8 : 0.2;
  const eyeL3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: -6.2 };
  const eyeR3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: 6.2 };
  const mouth3 = { x: head3.x + 12.2, y: head3.y + 5.0, z: 0 };
  const eyeLP = proj.projectPoint(eyeL3);
  const eyeRP = proj.projectPoint(eyeR3);
  const mouthP = proj.projectPoint(mouth3);

  const eyeLVis = eyeLP.depth >= proj.head.depth - 0.5;
  const eyeRVis = eyeRP.depth >= proj.head.depth - 0.5;
  // 雙眼同現時直接以「右眼→左眼」真實投影向量為臉部水平軸，完全鎖死翻滾時的五官傾角不飄移！
  let faceRoll = headFrame.rollAngle;
  if (eyeLVis && eyeRVis && Math.hypot(eyeLP.x - eyeRP.x, eyeLP.y - eyeRP.y) > 4 * s) {
    faceRoll = Math.atan2(eyeLP.y - eyeRP.y, eyeLP.x - eyeRP.x);
  }

  const drawEye = (ep, visible) => {
    if (!visible) return;
    const vis = Math.min(1, Math.max(0.38, (ep.depth - proj.head.depth + 2.5) / 14));
    const em = proj.pose.eyeMode;
    const wearsGlasses = em === "glasses" || accessory === "glasses";
    const isSurprised = em === "wide" || em === "fierce";
    const rx = (isSurprised ? 4.6 : 3.9) * s * vis;
    const ry = (isSurprised ? 5.5 : 5.0) * s;

    ctx.save();
    ctx.translate(ep.x, ep.y);
    ctx.rotate(faceRoll);

    // 呆萌 •‿• 豆豆眼反差萌模式（保留所有動作與轉向，表情永遠極簡圓點！）
    if (faceStyle === "ditto") {
      if (em === "sleep" || em === "blink") {
        ctx.strokeStyle = coat.eyeStroke;
        ctx.lineWidth = 1.65 * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-2.4 * s * vis, 0);
        ctx.lineTo(2.4 * s * vis, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = coat.eyeSolid;
        ctx.beginPath();
        ctx.arc(0, 0, 2.05 * s * Math.max(0.65, vis), 0, Math.PI * 2);
        ctx.fill();
      }
      if (wearsGlasses) {
        ctx.strokeStyle = effectiveCoatId === "cobalt" ? "#FFF038" : "#38BDF8";
        ctx.lineWidth = 1.75 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2 * s * vis, 5.0 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (em === "blink" || em === "sleep") {
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.85 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.4 * s * vis, 0.2 * s);
      ctx.quadraticCurveTo(0, 3.2 * s, 3.4 * s * vis, 0.2 * s);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (em === "happy") {
      // 柔和輕盈的「^ ^」微笑貓眼弧線（細緻彎拱，不再像粗厚黃眉毛）
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.85 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.5 * s * vis, 1.4 * s);
      ctx.quadraticCurveTo(0, -2.5 * s, 3.5 * s * vis, 1.4 * s);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (em === "dizzy") {
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.7 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 3.8 * s * vis, time * 8, time * 8 + Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1.7 * s * vis, -time * 8, -time * 8 + Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const lx = lookAngle !== null ? Math.cos(lookAngle - faceRoll) * 1.1 * s : 0;
    const ly = lookAngle !== null ? Math.sin(lookAngle - faceRoll) * 1.0 * s : 0;

    if (isSurprised) {
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 4.5 * s;
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.45 + 0.4 * s * vis, ly * 0.45, 1.55 * s * vis, 2.25 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(lx * 0.3 - 0.75 * s * vis, ly * 0.3 - 1.75 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx * 0.3 + 0.85 * s * vis, ly * 0.3 + 1.5 * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (coat.eyeFill === coat.eyeSolid) {
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFF038";
      ctx.beginPath();
      ctx.arc(lx - 0.8 * s * vis, ly - 1.3 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 4.5 * s;
      ctx.fillStyle = coat.eyeFill;
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.95 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = coat.eyeStroke;
      ctx.beginPath();
      ctx.arc(lx * 0.8 + 0.4 * s * vis, ly * 0.8 - 1.3 * s, 1.05 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    if (wearsGlasses) {
      ctx.strokeStyle = effectiveCoatId === "cobalt" ? "#FFF038" : "#38BDF8";
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 2.4 * s * vis, ry + 1.8 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawEye(eyeLP, eyeLVis);
  drawEye(eyeRP, eyeRVis);

  // 可愛腮紅微光（滿足、洗臉、吐司趴、打滾時浮現）
  if (proj.pose.blush && coat.blush && eyeLVis && eyeRVis) {
    const downX = -Math.sin(faceRoll);
    const downY = Math.cos(faceRoll);
    const rightX = Math.cos(faceRoll);
    const rightY = Math.sin(faceRoll);
    ctx.save();
    ctx.fillStyle = coat.blush;
    for (const [ep, dir] of [[eyeLP, -1], [eyeRP, 1]]) {
      ctx.save();
      ctx.translate(ep.x + rightX * dir * 3.8 * s + downX * 3.6 * s, ep.y + rightY * dir * 3.8 * s + downY * 3.6 * s);
      ctx.rotate(faceRoll);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.0 * s, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  if ((proj.pose.eyeMode === "glasses" || accessory === "glasses") && eyeLVis && eyeRVis) {
    ctx.strokeStyle = effectiveCoatId === "cobalt" ? "#FFF038" : "#38BDF8";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo((eyeLP.x + eyeRP.x) * 0.5 - 2 * s, (eyeLP.y + eyeRP.y) * 0.5);
    ctx.lineTo((eyeLP.x + eyeRP.x) * 0.5 + 2 * s, (eyeLP.y + eyeRP.y) * 0.5);
    ctx.stroke();
  }

  // --- 側面去背張嘴的小虎牙點綴（緊貼下方上唇 +6.6*s，遠離眼睛！） ---
  if (useSideCarvedMouth && proj.pose.mouthMode === "chomp" && jawOpen > 0.35) {
    ctx.save();
    ctx.translate(proj.head.x, proj.head.y);
    ctx.rotate(headFrame.rollAngle);
    ctx.scale(facingDir, 1);
    const fx = 16.4 * s;
    const fy = (6.6 - jawOpen * 0.3) * s;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(fx - 1.0 * s, fy);
    ctx.lineTo(fx + 1.0 * s, fy);
    ctx.lineTo(fx, fy + (1.7 + jawOpen * 0.4) * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- 正面／3/4 精緻「w」小貓嘴（或呆萌 •‿• 微笑／打哈欠） ---
  const showDittoMouth = faceStyle === "ditto" && !useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.5;
  if (showDittoMouth || (!useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.8 && proj.pose.mouthMode !== "closed")) {
    const mm = proj.pose.mouthMode;
    const mVis = Math.min(1, Math.max(0.38, (mouthP.depth - proj.head.depth + 1.5) / 14));
    let mx = mouthP.x;
    let my = mouthP.y;
    if (eyeLVis && eyeRVis) {
      const downX = -Math.sin(faceRoll);
      const downY = Math.cos(faceRoll);
      mx = (eyeLP.x + eyeRP.x) * 0.5 + downX * 4.5 * s;
      my = (eyeLP.y + eyeRP.y) * 0.5 + downY * 4.5 * s;
    } else {
      mx = proj.head.x + (mouthP.x - proj.head.x) * 0.78;
      my = mouthP.y + 0.8 * s;
    }

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(faceRoll);

    if (showDittoMouth) {
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.55 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.6 * s * mVis, -0.5 * s);
      ctx.quadraticCurveTo(0, 2.7 * s, 4.6 * s * mVis, -0.5 * s);
      ctx.stroke();
    } else if (mm === "yawn") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 3.2 * s * mVis, 4.0 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 3.1 * s, 1.9 * s * mVis, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mm === "meow") {
      // 上方俐落金色「w」貓嘴＋下方微張可愛粉嫩小舌頭
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 1.9 * s * mVis, 1.55 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 2.25 * s, 1.2 * s * mVis, 0.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCatW(ctx, 3.6 * s * mVis, 1.8 * s, coat.eyeStroke, 1.35 * s);
    } else if (mm === "chomp") {
      // 正面張口咬碎：俐落「w」上唇＋深紅張口＋兩顆小白虎牙
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.6 * s, 2.9 * s * mVis, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      for (const side of [-1, 1]) {
        const fx = side * 1.4 * s * mVis;
        ctx.beginPath();
        ctx.moveTo(fx - 0.7 * s * mVis, 0.1 * s);
        ctx.lineTo(fx + 0.7 * s * mVis, 0.1 * s);
        ctx.lineTo(fx, 1.8 * s);
        ctx.closePath();
        ctx.fill();
      }
      drawCatW(ctx, 3.7 * s * mVis, 1.5 * s, coat.eyeStroke, 1.35 * s);
    } else if (mm === "gasp") {
      ctx.strokeStyle = coat.eyeStroke;
      ctx.fillStyle = coat.mouthDark;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.8 * s, 1.35 * s * mVis, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mm === "smile") {
      // 乾淨銳利、絕無橫線誤連的經典貓咪「w」微笑！
      drawCatW(ctx, 3.6 * s * mVis, 1.85 * s, coat.eyeStroke, 1.4 * s);
    }
    ctx.restore();
  }

  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, true);
  } else if (accessory === "bow") {
    drawBowTie(ctx, proj, coat);
  }

  // --- Show bones：分色 18 骨 3D→2D 即時投影透視 ---
  if (showBones) {
    const segs = [
      [proj.pelvis, proj.spine, "#FBBF24"], [proj.spine, proj.chest, "#FBBF24"], [proj.chest, proj.neck, "#FBBF24"],
      [proj.neck, proj.head, "#34D399"], [proj.head, proj.earL, "#34D399"], [proj.head, proj.earR, "#34D399"],
      [proj.chest, proj.shoulderFL, "#FB7185"], [proj.shoulderFL, proj.pawFL, "#FB7185"],
      [proj.chest, proj.shoulderFR, "#38BDF8"], [proj.shoulderFR, proj.pawFR, "#38BDF8"],
      [proj.pelvis, proj.hipBL, "#F472B6"], [proj.hipBL, proj.pawBL, "#F472B6"],
      [proj.pelvis, proj.hipBR, "#22D3EE"], [proj.hipBR, proj.pawBR, "#22D3EE"],
      [proj.pelvis, proj.tail[0], "#C084FC"], [proj.tail[0], proj.tail[1], "#C084FC"],
      [proj.tail[1], proj.tail[2], "#C084FC"], [proj.tail[2], proj.tail[3], "#C084FC"], [proj.tail[3], proj.tail[4], "#C084FC"],
    ];
    ctx.lineCap = "round";
    for (const [a, b, col] of segs) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.3, 1.7 * s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    const joints = [
      [proj.pelvis, "#FBBF24"], [proj.spine, "#FBBF24"], [proj.chest, "#FBBF24"],
      [proj.neck, "#34D399"], [proj.head, "#34D399"], [proj.earL, "#34D399"], [proj.earR, "#34D399"],
      [proj.shoulderFL, "#FB7185"], [proj.pawFL, "#FB7185"], [proj.shoulderFR, "#38BDF8"], [proj.pawFR, "#38BDF8"],
      [proj.hipBL, "#F472B6"], [proj.pawBL, "#F472B6"], [proj.hipBR, "#22D3EE"], [proj.pawBR, "#22D3EE"],
      ...proj.tail.map((pt) => [pt, "#C084FC"]),
    ];
    for (const [j, col] of joints) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(j.x, j.y, Math.max(1.7, 2.2 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawYarn(ctx, yarn) {
  if (!yarn) return;
  ctx.save();
  ctx.translate(yarn.x, yarn.y);
  ctx.rotate(yarn.angle);
  ctx.fillStyle = "rgba(15, 27, 56, 0.14)";
  ctx.beginPath();
  ctx.ellipse(0, yarn.r + 3, yarn.r * 0.9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#0B4DFF";
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, yarn.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-2, -1, yarn.r * 0.72, -0.6, 2.2);
  ctx.moveTo(-yarn.r * 0.65, 3);
  ctx.quadraticCurveTo(0, -5, yarn.r * 0.7, 2);
  ctx.moveTo(-4, -yarn.r * 0.75);
  ctx.quadraticCurveTo(4, 0, -2, yarn.r * 0.75);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(yarn.r - 1, 2);
  ctx.quadraticCurveTo(yarn.r + 9, 9, yarn.r + 14, 3);
  ctx.stroke();
  ctx.restore();
}

function drawTokenChip(ctx, chip) {
  if (!chip) return;
  ctx.save();
  ctx.translate(chip.x, chip.y);
  const text = chip.label.slice(0, 14);
  ctx.font = "700 11.5px ui-monospace, Consolas, monospace";
  const w = Math.max(82, ctx.measureText(text).width + 22);
  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#D92D20";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -13, w, 26, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#131722";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0.5);
  ctx.restore();
}

function drawButterfly(ctx, bfly, time) {
  if (!bfly) return;
  const height = Math.max(8, bfly.groundY - bfly.y);
  const shadowScale = Math.max(0.38, 1 - height / 190);

  // 地面高度投影柔影（高度越高越淡越小，立體呈現懸空感）
  ctx.save();
  ctx.translate(bfly.x, bfly.groundY + 2);
  ctx.scale(1, 0.36);
  const sh = ctx.createRadialGradient(0, 0, 1, 0, 0, 15 * shadowScale);
  sh.addColorStop(0, `rgba(11, 77, 255, ${(0.22 * shadowScale).toFixed(3)})`);
  sh.addColorStop(1, "rgba(11, 77, 255, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, 15 * shadowScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const flap = Math.abs(Math.sin(time * 16));
  const wingW = 7 + flap * 8;
  ctx.save();
  ctx.translate(bfly.x, bfly.y);
  ctx.rotate(Math.sin(time * 4.2) * 0.2);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = "rgba(11, 77, 255, 0.82)";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(wingW * 0.58, -3.5, wingW * 0.62, 6.4, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFF038";
    ctx.beginPath();
    ctx.ellipse(wingW * 0.45, 3.2, wingW * 0.42, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "#0F1B38";
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 判斷貓咪目前應畫在紙箱前壁「後面」（越過箱口下落中或已窩在箱內）還是「前面」（助跑、蓄力、起跳前半）。
export function isCatInsideBoxLayer(cat) {
  const b = cat?.box;
  if (!b) return false;
  return Boolean(cat.inBox || b.phase === "inside" || (b.phase === "jumping" && b.jumpT >= 0.56));
}

// 嚴格裁切在箱底與側壁之內（上方完全開放讓頭耳與跳躍自由伸展），物理保證 0 像素從箱底露幫！
export function applyBoxInteriorClip(ctx, box) {
  if (!box) return;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w * sx;
  const h = box.h * sy;
  const rimY = box.y - h * 0.68;
  const floorSafeY = box.y - Math.max(8, h * 0.14);
  const halfTop = w * 0.48;
  const halfBot = w * 0.42;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ctx.canvas.width, 0);
  ctx.lineTo(ctx.canvas.width, rimY);
  ctx.lineTo(box.x + halfTop, rimY);
  ctx.lineTo(box.x + halfBot, floorSafeY);
  ctx.lineTo(box.x - halfBot, floorSafeY);
  ctx.lineTo(box.x - halfTop, rimY);
  ctx.lineTo(0, rimY);
  ctx.closePath();
  ctx.clip();
}

export function drawBoxBack(ctx, box) {
  if (!box) return;
  const s = box.scale || 1;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w;
  const h = box.h;
  const lift = Math.max(0, (box.targetY ?? box.y) - box.y);
  const airFactor = Math.max(0.28, 1 - lift / 220);

  // 1. 紙箱貼地雙層物理柔影（隨空中掉落高度淡化擴散，落地壓實）
  ctx.save();
  ctx.translate(box.x + 3 * s, (box.targetY ?? box.y) + 3 * s);
  ctx.scale(1, 0.23);
  const shR = w * 0.68 * (0.94 + (1 - airFactor) * 0.25);
  const sh = ctx.createRadialGradient(0, 0, shR * 0.14, 0, 0, shR);
  sh.addColorStop(0, `rgba(12, 24, 56, ${(0.28 * airFactor).toFixed(3)})`);
  sh.addColorStop(0.6, `rgba(15, 27, 56, ${(0.11 * airFactor).toFixed(3)})`);
  sh.addColorStop(1, "rgba(15, 27, 56, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, shR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 以底邊中心為錨點套用彈壓變形（落地與接貓時箱身自然彈性回彈）
  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(sx, sy);

  const halfTop = w * 0.5;
  const halfBot = w * 0.44;
  const topY = -h;
  const rimY = -h * 0.66;
  const backFlapH = h * 0.24;

  // 純白刀模貼紙底襯＋乾淨外陰影
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(6, 7.5 * s);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-halfTop - 13 * s, rimY + 6 * s);
  ctx.lineTo(-halfTop, rimY - 2 * s);
  ctx.lineTo(-halfTop + 4 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 4 * s, topY - backFlapH);
  ctx.lineTo(halfTop, rimY - 2 * s);
  ctx.lineTo(halfTop + 13 * s, rimY + 6 * s);
  ctx.lineTo(halfTop + 8 * s, rimY + 17 * s);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.lineTo(-halfTop - 8 * s, rimY + 17 * s);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();

  // 後翻折蓋（受頂光較亮，帶厚度邊線）
  const flapGrad = ctx.createLinearGradient(0, topY - backFlapH, 0, topY);
  flapGrad.addColorStop(0, "#F0CE9D");
  flapGrad.addColorStop(1, "#D8AA72");
  ctx.fillStyle = flapGrad;
  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.5 * s;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-halfTop + 2 * s, topY);
  ctx.lineTo(-halfTop + 6 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 6 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 2 * s, topY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2.5D 紙箱深邃內腔（上下暗度漸層＋內角立體折線）
  const innerGrad = ctx.createLinearGradient(0, topY, 0, 0);
  innerGrad.addColorStop(0, "#9A6C3C");
  innerGrad.addColorStop(0.55, "#6E4924");
  innerGrad.addColorStop(1, "#4E3217");
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(-halfTop + 1 * s, topY);
  ctx.lineTo(halfTop - 1 * s, topY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 內腔左右立體折角暗影線
  ctx.strokeStyle = "rgba(42, 24, 9, 0.35)";
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.moveTo(-halfTop + 11 * s, topY);
  ctx.lineTo(-halfBot + 9 * s, rimY + 10 * s);
  ctx.moveTo(halfTop - 11 * s, topY);
  ctx.lineTo(halfBot - 9 * s, rimY + 10 * s);
  ctx.stroke();

  ctx.restore();
}

export function drawBoxFront(ctx, box, coatOrAppearance = null, showRimPaws = false) {
  if (!box) return;
  const s = box.scale || 1;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w;
  const h = box.h;

  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(sx, sy);

  const halfTop = w * 0.5;
  const halfBot = w * 0.44;
  const rimY = -h * 0.66;
  const frontH = -rimY;

  // 左右外翻瓦楞耳翼（先畫在主前壁兩側，帶立體厚度漸層）
  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.5 * s;
  ctx.lineJoin = "round";
  for (const dir of [-1, 1]) {
    ctx.fillStyle = dir < 0 ? "#EBC694" : "#DCAD73";
    ctx.beginPath();
    ctx.moveTo(dir * halfTop, rimY + 1 * s);
    ctx.lineTo(dir * (halfTop + 13 * s), rimY + 7 * s);
    ctx.lineTo(dir * (halfTop + 8 * s), rimY + 18 * s);
    ctx.lineTo(dir * (halfTop - 2 * s), rimY + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2.5D 梯形透視前壁（左上暖光 → 右下自然暖棕陰影）
  const frontGrad = ctx.createLinearGradient(-halfTop, rimY, halfBot, 0);
  frontGrad.addColorStop(0, "#EFC893");
  frontGrad.addColorStop(0.55, "#DFAF75");
  frontGrad.addColorStop(1, "#C79256");
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.moveTo(-halfTop, rimY);
  ctx.lineTo(halfTop, rimY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.fill();

  // 細緻瓦楞紙微直紋與頂緣受光厚度線
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(105, 65, 25, 0.065)";
  ctx.lineWidth = 1;
  for (let gx = -halfTop + 6; gx < halfTop; gx += 6.5 * s) {
    ctx.beginPath();
    ctx.moveTo(gx, rimY);
    ctx.lineTo(gx * 0.88, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255, 250, 236, 0.55)";
  ctx.fillRect(-halfTop, rimY, w, 2.4 * s);
  ctx.restore();

  //  crisp 外輪廓線
  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-halfTop, rimY);
  ctx.lineTo(halfTop, rimY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.stroke();

  // 半透明亮黃封箱膠帶（自然翻折過箱口）
  ctx.fillStyle = "rgba(255, 240, 56, 0.88)";
  ctx.strokeStyle = "rgba(180, 148, 12, 0.45)";
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.roundRect(-17 * s, rimY - 1 * s, 34 * s, 9.5 * s, 2 * s);
  ctx.fill();
  ctx.stroke();

  // 左下極簡「此面朝上」箭頭記號
  ctx.strokeStyle = "rgba(91, 59, 26, 0.55)";
  ctx.lineWidth = 1.25 * s;
  ctx.lineCap = "round";
  for (const ax of [-halfBot + 10 * s, -halfBot + 16 * s]) {
    ctx.beginPath();
    ctx.moveTo(ax, -7 * s);
    ctx.lineTo(ax, -14 * s);
    ctx.moveTo(ax - 2.2 * s, -11.8 * s);
    ctx.lineTo(ax, -14.2 * s);
    ctx.lineTo(ax + 2.2 * s, -11.8 * s);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-halfBot + 8 * s, -5 * s);
  ctx.lineTo(-halfBot + 18 * s, -5 * s);
  ctx.stroke();

  // 右下迷你純白條碼運送貼紙（呼應方案 X 精工感）
  const lx = halfBot - 24 * s;
  const ly = -16.5 * s;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "rgba(15, 27, 56, 0.22)";
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.roundRect(lx, ly, 18 * s, 11.5 * s, 2 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0B4DFF";
  ctx.fillRect(lx + 2.5 * s, ly + 2.3 * s, 5 * s, 2.4 * s);
  ctx.fillStyle = "#0F1B38";
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(lx + (2.5 + i * 2.2) * s, ly + 6.4 * s, (i % 2 === 0 ? 1.2 : 0.8) * s, 3.2 * s);
  }

  // 中央鈷藍印記
  ctx.fillStyle = "#0B4DFF";
  ctx.font = `800 ${Math.max(8, Math.round(9.5 * s))}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KEYCAT", 0, -frontH * 0.44);

  // 窩在箱內時，兩隻小貓爪可愛地扒在紙箱前緣兩側！（避開中央黃膠帶，視覺更清晰）
  if (showRimPaws) {
    const coat = coatOrAppearance ? resolveCoat(coatOrAppearance) : resolveCoat("cosmic");
    for (const px of [-24 * s, 24 * s]) {
      ctx.save();
      ctx.translate(px, rimY + 1.5 * s);
      // 爪下柔影
      ctx.fillStyle = "rgba(91, 59, 26, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, 4.4 * s, 6.2 * s, 2.3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // 白貼紙邊＋毛色小圓爪
      ctx.fillStyle = coat.fur;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.5 * s, 6.2 * s, 4.6 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
      if (coat.innerStroke) {
        ctx.strokeStyle = coat.innerStroke;
        ctx.lineWidth = 1.15 * s;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function renderStage(ctx, cat, { coatName = "cosmic", appearance = null, showBones = false } = {}) {
  const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
  const u = (cat.clipTime / clipMeta.duration) % 1;
  const userScale = appearance?.scale ?? 1;
  const proj = projectPose(cat.clip, u, cat.yaw, cat.x, cat.y, 1.54 * userScale, cat.sx, cat.sy, cat.extraAirY);

  ctx.clearRect(0, 0, cat.w, cat.h);
  ctx.save();
  if (cat.stageShake > 0.01) {
    const amp = cat.stageShake * 4.5;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }

  // 柔和舞台底盤聚光燈（羽化邊緣不生硬）
  ctx.save();
  ctx.translate(cat.w * 0.5, cat.h * 0.66);
  const spotRx = Math.min(220, cat.w * 0.34);
  ctx.scale(1, 60 / spotRx);
  const spotGrad = ctx.createRadialGradient(0, 0, spotRx * 0.15, 0, 0, spotRx);
  spotGrad.addColorStop(0, "rgba(255, 240, 56, 0.34)");
  spotGrad.addColorStop(0.7, "rgba(255, 240, 56, 0.18)");
  spotGrad.addColorStop(1, "rgba(255, 240, 56, 0)");
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.arc(0, 0, spotRx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawYarn(ctx, cat.yarn);

  const behindFront = isCatInsideBoxLayer(cat);
  if (cat.box) drawBoxBack(ctx, cat.box);
  if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance ?? coatName, false);

  const lookTarget = cat.butterfly
    ? { x: cat.butterfly.x, y: cat.butterfly.y }
    : cat.pointer.active
      ? { x: cat.pointer.x, y: cat.pointer.y }
      : null;
  const lookAngle = lookTarget ? Math.atan2(lookTarget.y - proj.head.y, lookTarget.x - proj.head.x) : null;

  ctx.save();
  if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
  drawCosmicCat(ctx, proj, { coatName, appearance, showBones, hideShadow: Boolean(cat.inBox), time: cat.time, lookAngle });
  ctx.restore();

  if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance ?? coatName, Boolean(cat.inBox));
  drawButterfly(ctx, cat.butterfly, cat.time);
  drawTokenChip(ctx, cat.tokenChip);

  if (cat.meowTimer > 0 && cat.meowBubble) {
    ctx.save();
    ctx.font = "700 12px system-ui, sans-serif";
    const tw = ctx.measureText(cat.meowBubble).width + 18;
    const hf = computeHeadFrame(proj);
    const bubbleOffset = hf.earDist + 34 * proj.scale;
    const topX = proj.head.x + hf.upX * bubbleOffset;
    const topY = proj.head.y + hf.upY * bubbleOffset;
    const bx = Math.max(tw * 0.5 + 8, Math.min(cat.w - tw * 0.5 - 8, topX));
    const by = Math.max(24, Math.min(topY, proj.head.y - 56 * proj.scale));
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#0F1B38";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2, by - 13, tw, 25, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0F1B38";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cat.meowBubble, bx, by);
    ctx.restore();
  } else if (cat.clip === "sleep") {
    const fy = (cat.time * 14) % 18;
    ctx.fillStyle = "rgba(11, 77, 255, 0.78)";
    ctx.font = "700 13px ui-monospace, monospace";
    ctx.fillText("z", proj.head.x + 14, proj.head.y - 16 - fy * 0.5);
    ctx.font = "700 16px ui-monospace, monospace";
    ctx.fillText("Z", proj.head.x + 24, proj.head.y - 28 - fy);
  }

  for (const pt of cat.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.translate(pt.x, pt.y);
    if (pt.kind === "crumb") {
      ctx.rotate(pt.life * 9);
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size * 0.7);
    } else if (pt.kind === "star") {
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", 0, 0);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (showBones) {
    const spd = Math.round(Math.hypot(cat.vx, cat.vy));
    const deg = Math.round((((cat.yaw * 180) / Math.PI) % 360 + 360) % 360);
    const hud = `2.5D RIG: 18 BONES · CLIP: ${cat.clip.toUpperCase()} · YAW: ${deg}° · VEL: ${spd} px/s`;
    ctx.font = "600 11px ui-monospace, Consolas, monospace";
    const tw = ctx.measureText(hud).width + 18;
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.strokeStyle = "#0B4DFF";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(12, 12, tw, 25, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0B4DFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(hud, 21, 24.5);
  }

  ctx.restore();
}
