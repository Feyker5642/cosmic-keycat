// 宇宙貓貓（Cosmic KeyCat）雙層「銳利純白刀模貼紙描邊」Canvas 2D 著色器。
// 秘訣：3 層離屏畫布（融合剪影 → 實心純白刀模層 → 單次乾淨外陰影），加上飽滿微圓尖貓耳、
// 腹下留空短萌貓爪、真實頭部法線對齊土星環（任何翻滾／歪頭絕不切臉）、精緻小貓嘴與分色 18 骨透視。

import { CLIP_MAP } from "./cosmicClips.js";
import { projectPose } from "./cosmicRig.js";

export const COATS = {
  cosmic: {
    name: "宇宙黑貓",
    fur: "#0E121F",
    furRim: "#263666",
    furRimEnd: "rgba(38, 54, 102, 0)",
    innerStroke: null,
    starMain: "#FFD84D",
    starAlt: "#8CB9FF",
    eyeStroke: "#FFD84D",
    eyeFill: "#0E121F",
    eyeGlow: "rgba(255, 216, 77, 0.45)",
    eyeSolid: "#FFD84D",
    pupil: "#0E121F",
    mouthFill: "#FF7892",
    mouthDark: "#7A1C38",
    halo: "#0B4DFF",
    haloBack: "rgba(11, 77, 255, 0.42)",
    haloStar: "#FFF038",
  },
  cobalt: {
    name: "鈷藍星貓",
    fur: "#0B4DFF",
    furRim: "#5A92FF",
    furRimEnd: "rgba(90, 146, 255, 0)",
    innerStroke: null,
    starMain: "#FFF038",
    starAlt: "#FFFFFF",
    eyeStroke: "#FFFFFF",
    eyeFill: "#091840",
    eyeGlow: "rgba(255, 255, 255, 0.48)",
    eyeSolid: "#FFFFFF",
    pupil: "#091840",
    mouthFill: "#FFE36E",
    mouthDark: "#14265C",
    halo: "#FFF038",
    haloBack: "rgba(255, 240, 56, 0.48)",
    haloStar: "#091840",
  },
  nebula: {
    name: "銀河奶油",
    fur: "#FFFDF7",
    furRim: "#FFFFFF",
    furRimEnd: "rgba(255, 253, 247, 0)",
    innerStroke: "#1C2947",
    starMain: "#0B4DFF",
    starAlt: "#F5B82E",
    eyeStroke: "#0F1B38",
    eyeFill: "#0F1B38",
    eyeGlow: "rgba(11, 77, 255, 0.2)",
    eyeSolid: "#0F1B38",
    pupil: "#FFFFFF",
    mouthFill: "#FF7892",
    mouthDark: "#6E1D34",
    halo: "#0B4DFF",
    haloBack: "rgba(11, 77, 255, 0.35)",
    haloStar: "#FFF038",
  },
};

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

// 飽滿幼貓三角形尖耳：耳根自然寬融進圓頭、外側微弧飽滿、耳尖帶可愛微圓弧（絕非尖針狗耳）
function drawPlushCatEar(ctx, head, earTip, scale, color) {
  const dx = earTip.x - head.x;
  const dy = earTip.y - head.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const baseDist = 5.5 * scale;
  const halfW = 10.8 * scale;
  const tipR = 2.5 * scale;
  const bx = head.x + ux * baseDist;
  const by = head.y + uy * baseDist;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bx + px * halfW, by + py * halfW);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 + px * 6.0 * scale,
    by + uy * len * 0.58 + py * 6.0 * scale,
    earTip.x + px * tipR,
    earTip.y + py * tipR,
  );
  ctx.quadraticCurveTo(earTip.x + ux * 1.9 * scale, earTip.y + uy * 1.9 * scale, earTip.x - px * tipR, earTip.y - py * tipR);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 - px * 6.0 * scale,
    by + uy * len * 0.58 - py * 6.0 * scale,
    bx - px * halfW,
    by - py * halfW,
  );
  ctx.closePath();
  ctx.fill();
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

export function drawCosmicCat(ctx, proj, { coatName = "cosmic", showBones = false, time = 0, lookAngle = null } = {}) {
  const coat = COATS[coatName] ?? COATS.cosmic;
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
        drawPlushCatEar(sctx, L.head, L.earL, s, coat.fur);
        drawPlushCatEar(sctx, L.head, L.earR, s, coat.fur);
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

  // 宇宙星塵微光層（使用同色透明端點，徹底避免淺色毛發灰！）
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";
  const rimGrad = sctx.createRadialGradient(L.head.x - 4 * s, L.head.y - 12 * s, 3, L.chest.x, L.chest.y, 60 * s);
  rimGrad.addColorStop(0, coat.furRim);
  rimGrad.addColorStop(1, coat.furRimEnd);
  sctx.fillStyle = rimGrad;
  sctx.fillRect(0, 0, size, size);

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

  // 地面接觸橢圓陰影
  const groundY = oy + proj.lift * s;
  const airFactor = Math.max(0.42, 1 - proj.lift / 92);
  ctx.save();
  ctx.fillStyle = `rgba(15, 27, 56, ${0.14 * airFactor})`;
  ctx.beginPath();
  ctx.ellipse(ox, groundY + 1, 31 * s * airFactor, 7.2 * s * airFactor, 0, 0, Math.PI * 2);
  ctx.fill();

  // 沿著真實「頭頂法線」浮於雙耳之上的土星環（任何翻滾／歪頭都絕不橫切過臉！）
  const haloOffset = headFrame.earDist + 8.5 * s + Math.sin(time * 3.1) * 1.3 * s;
  const haloX = proj.head.x + headFrame.upX * haloOffset;
  const haloY = proj.head.y + headFrame.upY * haloOffset;
  drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, false);

  // --- Pass 3：單次繪製純白貼紙＋乾淨薄外陰影 ---
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.16)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2.5;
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
      ctx.drawImage(mc, drawX + Math.cos(ang) * 1.3, drawY + Math.sin(ang) * 1.3);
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
    const isSurprised = em === "wide" || em === "fierce";
    const rx = (isSurprised ? 4.6 : 3.9) * s * vis;
    const ry = (isSurprised ? 5.5 : 5.0) * s;

    ctx.save();
    ctx.translate(ep.x, ep.y);
    ctx.rotate(faceRoll);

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
      // 驚訝放大亮金實心大眼：比平時更圓大（4.6×5.5）＋聚焦小圓驚訝瞳孔＋雙重亮白星光高光，與平常大眼比例完美呼應！
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 4.5 * s;
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 略縮聚焦的驚訝圓瞳（留出大片亮金虹膜，一眼讀出「驚訝鎖定！」）
      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.45 + 0.4 * s * vis, ly * 0.45, 1.55 * s * vis, 2.25 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 雙重亮白眼神光（大高光＋小點星光，靈動飽滿不空洞）
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(lx * 0.3 - 0.75 * s * vis, ly * 0.3 - 1.75 * s, 1.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx * 0.3 + 0.85 * s * vis, ly * 0.3 + 1.5 * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (coatName === "nebula") {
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

    if (em === "glasses") {
      ctx.strokeStyle = coatName === "cobalt" ? "#FFF038" : "#38BDF8";
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 2.4 * s * vis, ry + 1.8 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawEye(eyeLP, eyeLVis);
  drawEye(eyeRP, eyeRVis);

  if (proj.pose.eyeMode === "glasses" && eyeLVis && eyeRVis) {
    ctx.strokeStyle = coatName === "cobalt" ? "#FFF038" : "#38BDF8";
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

  // --- 正面／3/4 精緻「w」小貓嘴（側面去背張嘴已接手時不再疊畫臉頰圓洞！） ---
  if (!useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.8 && proj.pose.mouthMode !== "closed") {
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

    if (mm === "meow") {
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

  drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, true);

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

export function renderStage(ctx, cat, { coatName = "cosmic", showBones = false } = {}) {
  const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
  const u = (cat.clipTime / clipMeta.duration) % 1;
  const proj = projectPose(cat.clip, u, cat.yaw, cat.x, cat.y, 1.54, cat.sx, cat.sy, cat.extraAirY);

  ctx.clearRect(0, 0, cat.w, cat.h);
  ctx.save();
  if (cat.stageShake > 0.01) {
    const amp = cat.stageShake * 4.5;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }

  ctx.fillStyle = "rgba(255, 240, 56, 0.28)";
  ctx.beginPath();
  ctx.ellipse(cat.w * 0.5, cat.h * 0.65, Math.min(210, cat.w * 0.32), 56, 0, 0, Math.PI * 2);
  ctx.fill();

  drawYarn(ctx, cat.yarn);

  const lookAngle = cat.pointer.active ? Math.atan2(cat.pointer.y - proj.head.y, cat.pointer.x - proj.head.x) : null;
  drawCosmicCat(ctx, proj, { coatName, showBones, time: cat.time, lookAngle });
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
