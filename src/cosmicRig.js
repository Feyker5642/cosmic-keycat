// 宇宙貓貓（Cosmic KeyCat）3D→2D 八方向投影骨骼與互動行為狀態機（零 DOM 依賴）。
// 由 main.js 逐幀呼叫 stepCat，cosmicRenderer.js 與 sheetInspector.js 共用 projectPose 投影。
// 支援 360° 連續轉向、可拖曳黃色星體毛線球、音量互動、猛搖暈倒、貼上防洩密飛撲與企業右鍵查庫。

import { CLIP_MAP, evaluateClip } from "./cosmicClips.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

// 8 方向方位角常數（0 = 東/右，π/2 = 南/正面看你，π = 西/左，-π/2 = 北/背對你）
export const DIRECTIONS_8 = [
  { id: "E", label: "→", yaw: 0 },
  { id: "SE", label: "↘", yaw: Math.PI * 0.25 },
  { id: "S", label: "↓", yaw: Math.PI * 0.5 },
  { id: "SW", label: "↙", yaw: Math.PI * 0.75 },
  { id: "W", label: "←", yaw: Math.PI },
  { id: "NW", label: "↖", yaw: -Math.PI * 0.75 },
  { id: "N", label: "↑", yaw: -Math.PI * 0.5 },
  { id: "NE", label: "↗", yaw: -Math.PI * 0.25 },
];

export function createCatState(width = 720, height = 430) {
  const cx = width * 0.5;
  const cy = height * 0.62;
  return {
    w: width,
    h: height,
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    yaw: 0.42, // 預設溫潤 3/4 朝右下看訪客，雙眼與雙尖耳剪影最討喜！
    targetYaw: 0.42,
    time: 0,
    clipTime: 0,
    idleSec: 0,
    clip: "idle",
    lockTimer: 0,
    // 拋物線飛撲與震動
    pounceStart: null,
    pounceProgress: 0,
    extraAirY: 0,
    stageShake: 0,
    // 壓扁彈簧
    sx: 1,
    sy: 1,
    svx: 0,
    svy: 0,
    pointer: { x: cx + 70, y: cy - 30, active: false, petScore: 0, shakeEnergy: 0, lastX: cx, lastDir: 0 },
    // 毛線球初始安靜停在舞台右下方，讓宇宙貓先在聚光燈正中央迎接訪客（點或拖毛線球才開追！）
    yarn: { x: cx + 165, y: height - 24, vx: 0, vy: 0, r: 15, angle: 0, dragging: false },
    butterfly: null,
    box: null,
    inBox: false,
    autoIdle: true,
    idleStage: 0,
    nextIdleAt: 2.6,
    tokenChip: null,
    pendingGuardTarget: null,
    particles: [],
    dustTimer: 0,
    meowBubble: "",
    meowTimer: 0,
  };
}

export function resizeStage(cat, width, height) {
  cat.w = Math.max(260, width);
  cat.h = Math.max(230, height);
  if (cat.time < 0.05) {
    // 初始排版掛載時把貓安放於亮黃聚光燈正中央、毛線球安靜停在右下方
    cat.x = cat.w * 0.5;
    cat.y = cat.h * 0.63;
    if (cat.yarn) {
      cat.yarn.x = clamp(cat.x + 165, 28, cat.w - 28);
      cat.yarn.y = cat.h - 24;
      cat.yarn.vx = 0;
      cat.yarn.vy = 0;
    }
    return;
  }
  cat.x = clamp(cat.x, 60, cat.w - 60);
  cat.y = clamp(cat.y, 92, cat.h - 24);
  if (cat.yarn) {
    cat.yarn.x = clamp(cat.yarn.x, 28, cat.w - 28);
    if (!cat.yarn.dragging && Math.abs(cat.yarn.vx) < 1 && Math.abs(cat.yarn.vy) < 1) {
      cat.yarn.y = cat.h - 24;
    } else {
      cat.yarn.y = clamp(cat.yarn.y, 28, cat.h - 24);
    }
  }
}

export function impulseSquash(cat, dx, dy) {
  cat.svx += dx;
  cat.svy += dy;
}

export function spawnParticles(cat, x, y, color, count = 8, kind = "spark") {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
    const spd = kind === "dust" ? 18 + Math.random() * 28 : 48 + Math.random() * 120;
    cat.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: kind === "heart" || kind === "star" ? -42 - Math.random() * 44 : Math.sin(a) * spd - (kind === "dust" ? 10 : 40),
      life: kind === "dust" ? 0.34 + Math.random() * 0.18 : 0.52 + Math.random() * 0.35,
      maxLife: 0.88,
      size: kind === "crumb" ? 5 + Math.random() * 4 : kind === "star" ? 8 : 4 + Math.random() * 2.5,
      color,
      kind,
    });
  }
}

export function setPointer(cat, x, y, active = true) {
  const p = cat.pointer;
  if (cat.yarn?.dragging && active) {
    cat.yarn.vx = (x - cat.yarn.x) * 14;
    cat.yarn.vy = (y - cat.yarn.y) * 14;
    cat.yarn.x = clamp(x, 22, cat.w - 22);
    cat.yarn.y = clamp(y, 22, cat.h - 22);
  }
  if (active && p.active && !cat.yarn?.dragging) {
    const dx = x - p.lastX;
    const dir = Math.sign(dx);
    if (Math.abs(dx) > 15 && dir !== 0 && p.lastDir !== 0 && dir !== p.lastDir) {
      p.shakeEnergy = Math.min(8, p.shakeEnergy + 1.35);
    }
    if (Math.abs(dx) > 4) p.lastDir = dir;
    const dist = Math.hypot(x - cat.x, y - (cat.y - 40));
    if (dist < 48 && Math.abs(dx) > 1.5 && Math.abs(dx) < 18) {
      p.petScore = Math.min(3, p.petScore + 0.16);
    }
  }
  p.lastX = x;
  p.x = x;
  p.y = y;
  p.active = active;
  if (active) cat.idleSec = 0;
}

export function startDragYarn(cat, x, y) {
  if (!cat.yarn) return false;
  if (Math.hypot(x - cat.yarn.x, y - cat.yarn.y) <= cat.yarn.r + 16) {
    cat.yarn.dragging = true;
    if (cat.clip === "sleep" || cat.clip === "sit") cat.clip = "idle";
    return true;
  }
  return false;
}

export function endDragYarn(cat) {
  if (cat.yarn) cat.yarn.dragging = false;
}

// 點擊紙箱時讓躲在裡面的貓咪驚喜彈出，或讓待機貓跑去鑽箱。
export function interactBoxAt(cat, x, y) {
  const b = cat.box;
  if (!b) return false;
  if (Math.abs(x - b.x) <= b.w * 0.56 && Math.abs(y - (b.y - b.h * 0.45)) <= b.h * 0.72) {
    if (cat.inBox) {
      cat.inBox = false;
      cat.box = null;
      triggerAction(cat, "startled");
      cat.meowBubble = "被發現了！";
      cat.meowTimer = 1.3;
      spawnParticles(cat, b.x, b.y - b.h, "#FFF038", 8, "star");
      return true;
    }
  }
  return false;
}

export function triggerAction(cat, action, payload = null) {
  cat.idleSec = 0;
  cat.clipTime = 0;
  cat.nextIdleAt = 2.6;

  // 切換到任何非攔截動作時，徹底清掉殘留的飛撲金鑰晶片（除選單互動外亦清選單目標）
  if (action !== "intercept") {
    cat.tokenChip = null;
    cat.pendingGuardTarget = null;
    cat.pounceStart = null;
  }
  if (action !== "menuPeek") {
    cat.menuTarget = null;
  }
  if (cat.inBox && action !== "box" && action !== "volume" && action !== "loaf") {
    cat.inBox = false;
    cat.box = null;
  }

  if (action === "menuPeek" && payload) {
    // 右鍵選單彈出或滑鼠移過選單項目時，讓宇宙貓立刻小跑過去趴在選單邊邊揮爪互動！
    const tx = clamp(payload.x, 58, cat.w - 58);
    const ty = clamp(payload.y, 96, cat.h - 24);
    const dist = Math.hypot(tx - cat.x, ty - cat.y);
    cat.menuTarget = { x: tx, y: ty, menuX: payload.menuX ?? tx, menuY: payload.menuY ?? ty, label: payload.label || "點這個？" };
    if (dist <= 46) {
      cat.targetYaw = Math.atan2(cat.menuTarget.menuY - (cat.y - 26), cat.menuTarget.menuX - cat.x);
      cat.clip = cat.menuTarget.menuX >= cat.x ? "rightPaw" : "leftPaw";
      cat.lockTimer = 0.58;
      cat.meowBubble = cat.menuTarget.label;
      cat.meowTimer = 1.25;
      spawnParticles(cat, (cat.x + cat.menuTarget.menuX) * 0.5, cat.y - 34, "#FFF038", 5, "star");
    } else {
      cat.lockTimer = 0;
      cat.clip = "run";
      cat.meowBubble = cat.menuTarget.label;
      cat.meowTimer = 1.25;
    }
    return;
  }

  if (action === "menuClose") {
    cat.menuTarget = null;
    return;
  }

  if (action === "yarn") {
    const sx = clamp(cat.x + (cat.x > cat.w * 0.5 ? -210 : 210), 46, cat.w - 46);
    cat.butterfly = null;
    cat.box = null;
    cat.inBox = false;
    cat.yarn = { x: sx, y: 58, vx: cat.x > sx ? 165 : -165, vy: -50, r: 15, angle: 0, dragging: false };
    cat.lockTimer = 0;
    cat.clip = "run";
    return;
  }

  if (action === "butterfly") {
    const cx = clamp(cat.w * 0.52, 120, cat.w - 120);
    const cy = clamp(cat.h * 0.44, 90, cat.h - 125);
    cat.box = null;
    cat.inBox = false;
    cat.butterfly = {
      anchorX: cx,
      anchorY: cy,
      x: cx + 70,
      y: cy - 18,
      groundY: Math.min(cat.h - 26, cy + 125),
      t: 0,
      life: 14,
      hopCooldown: 0.7,
    };
    cat.lockTimer = 0;
    cat.clip = "run";
    cat.meowBubble = "有星塵蝴蝶！";
    cat.meowTimer = 1.4;
    spawnParticles(cat, cx + 70, cy - 18, "#FFF038", 6, "star");
    return;
  }

  if (action === "box") {
    if (cat.box && cat.inBox) {
      cat.inBox = false;
      cat.box = null;
      triggerAction(cat, "startled");
      cat.meowBubble = "跳出來囉！";
      cat.meowTimer = 1.25;
      return;
    }
    cat.butterfly = null;
    const bx = clamp(cat.x > cat.w * 0.5 ? cat.w * 0.34 : cat.w * 0.66, 94, cat.w - 94);
    cat.box = { x: bx, y: 72, targetY: cat.h - 24, vy: 0, w: 96, h: 64, landed: false };
    cat.inBox = false;
    cat.lockTimer = 0;
    cat.clip = "walk";
    cat.meowBubble = "是紙箱！！";
    cat.meowTimer = 1.3;
    return;
  }

  if (action === "reset") {
    cat.tokenChip = null;
    cat.pendingGuardTarget = null;
    cat.pounceStart = null;
    cat.butterfly = null;
    cat.box = null;
    cat.inBox = false;
    cat.extraAirY = 0;
    cat.lockTimer = 0;
    cat.clip = "idle";
    cat.x = cat.w * 0.5;
    cat.y = cat.h * 0.62;
    cat.vx = 0;
    cat.vy = 0;
    cat.targetYaw = 0.28;
    return;
  }

  if (action === "volume") {
    cat.clip = "meow";
    cat.lockTimer = 0.85;
    cat.meowBubble = payload?.text || "喵～♪";
    cat.meowTimer = 1.1;
    cat.targetYaw = Math.PI * 0.42;
    impulseSquash(cat, -2.2, 2.8);
    spawnParticles(cat, cat.x, cat.y - 76, "#FFF038", 5, "star");
    return;
  }

  if (action === "intercept") {
    const tx = clamp(payload?.x ?? cat.w - 116, 86, cat.w - 94);
    const ty = clamp(payload?.y ?? cat.h * 0.6, 100, cat.h - 28);
    cat.pendingGuardTarget = { x: tx, y: ty, label: payload?.label || "SECRET_KEY" };
    const chipX = clamp(cat.w - 74, 84, cat.w - 66);
    cat.tokenChip = { x: chipX, y: ty - 34, startX: chipX, startY: ty - 34, t: 0, label: payload?.label || "sk-proj-••••", chomped: false };
    cat.clip = "alarm";
    cat.lockTimer = 0.44;
    cat.extraAirY = 0;
    cat.targetYaw = Math.atan2(ty - cat.y, tx - cat.x);
    cat.meowBubble = "抓到金鑰！";
    cat.meowTimer = 1.4;
    impulseSquash(cat, -4.6, 5.2);
    spawnParticles(cat, cat.x, cat.y - 76, "#D92D20", 10);
    return;
  }

  const mapped = {
    swipe: "leftPaw",
    pet: "purrTurn",
    dizzy: "spinFall",
    nap: "sleep",
    approve: "purrTurn",
  }[action] || action;

  if (CLIP_MAP[mapped]) {
    cat.clip = mapped;
    cat.lockTimer = mapped === "sleep" || mapped === "loaf" ? 999 : CLIP_MAP[mapped].duration * (mapped === "inspect" ? 2.2 : 1.05);
    if (!["inspect", "purrTurn", "spinFall", "meow", "startled"].includes(mapped)) {
      cat.meowTimer = 0;
    }
    if (mapped === "inspect") {
      cat.targetYaw = 0.68; // 3/4 正面朝訪客，清楚亮出查庫雙圓框眼鏡！
      cat.meowBubble = "查公司規範中…";
      cat.meowTimer = 1.6;
      spawnParticles(cat, cat.x + 12, cat.y - 76, "#0B4DFF", 6, "star");
    } else if (mapped === "purrTurn") {
      cat.meowBubble = "呼嚕呼嚕 ✦";
      cat.meowTimer = 1.4;
      spawnParticles(cat, cat.x, cat.y - 72, "#FFF038", 6, "star");
    } else if (mapped === "loaf") {
      cat.targetYaw = 0.48;
      cat.meowBubble = "烤吐司模式…";
      cat.meowTimer = 1.25;
    } else if (mapped === "wash") {
      cat.targetYaw = 0.6;
    } else if (mapped === "yawn") {
      cat.targetYaw = 0.52;
    } else if (mapped === "startled") {
      impulseSquash(cat, -3.2, 4.4);
      spawnParticles(cat, cat.x, cat.y - 68, "#FFF038", 7, "star");
    } else if (mapped === "leftPaw" || mapped === "rightPaw" || mapped === "bothPaws") {
      impulseSquash(cat, 2.8, -2.4);
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 34, cat.y - 30, "#FFF038", 6);
    } else if (mapped === "spinFall") {
      cat.meowBubble = "轉暈啦…";
      cat.meowTimer = 1.5;
      impulseSquash(cat, -3.5, 3.2);
    }
  }
}

function stepButterfly(cat, dt) {
  const b = cat.butterfly;
  if (!b) return;
  b.t += dt;
  b.life -= dt;
  if (b.life <= 0) {
    cat.butterfly = null;
    return;
  }
  b.hopCooldown = Math.max(0, b.hopCooldown - dt);
  const spanX = Math.min(185, cat.w * 0.31);
  const spanY = Math.min(48, cat.h * 0.13);
  b.x = clamp(b.anchorX + Math.sin(b.t * 1.45) * spanX, 64, cat.w - 64);
  b.y = clamp(b.anchorY + Math.sin(b.t * 2.9) * spanY - Math.abs(Math.cos(b.t * 1.1)) * 18, 52, cat.h - 110);
  b.groundY = clamp(cat.h - 26 - Math.cos(b.t * 1.1) * 18, 120, cat.h - 24);
  if (Math.random() < dt * 7) {
    spawnParticles(cat, b.x, b.y + 4, "#FFF038", 1, "star");
  }
}

function stepBox(cat, dt) {
  const b = cat.box;
  if (!b || b.landed) return;
  b.vy += 1850 * dt;
  b.y += b.vy * dt;
  if (b.y >= b.targetY) {
    b.y = b.targetY;
    if (Math.abs(b.vy) > 190) {
      b.vy *= -0.26;
    } else {
      b.vy = 0;
      b.landed = true;
    }
  }
}

function stepYarn(cat, dt) {
  const y = cat.yarn;
  if (!y || y.dragging) return;
  y.vy += 520 * dt;
  y.x += y.vx * dt;
  y.y += y.vy * dt;
  y.angle += (y.vx * dt) / y.r;

  const floor = cat.h - 24;
  if (y.y > floor) {
    y.y = floor;
    y.vy *= -0.62;
    y.vx *= 0.93;
    if (Math.abs(y.vy) < 16) y.vy = 0;
  }
  if (y.x < 22) { y.x = 22; y.vx = Math.abs(y.vx) * 0.78; }
  if (y.x > cat.w - 22) { y.x = cat.w - 22; y.vx = -Math.abs(y.vx) * 0.78; }
}

export function stepCat(cat, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.05);
  cat.time += dt;
  cat.clipTime += dt;
  cat.stageShake = Math.max(0, cat.stageShake - dt * 5.5);
  if (cat.meowTimer > 0) cat.meowTimer = Math.max(0, cat.meowTimer - dt);
  const events = [];

  cat.pointer.shakeEnergy = Math.max(0, cat.pointer.shakeEnergy - dt * 2.2);
  cat.pointer.petScore = Math.max(0, cat.pointer.petScore - dt * 0.7);
  if (cat.pointer.shakeEnergy >= 5.2 && !["alarm", "pounce", "chomp", "spinFall"].includes(cat.clip)) {
    cat.pointer.shakeEnergy = 0;
    triggerAction(cat, "spinFall");
    events.push("dizzy");
  } else if (cat.pointer.petScore >= 1.6 && ["idle", "sit", "walk"].includes(cat.clip)) {
    cat.pointer.petScore = 0;
    triggerAction(cat, "purrTurn");
    events.push("purr");
  }

  const K = 170;
  const D = 15;
  cat.svx += ((1 - cat.sx) * K - cat.svx * D) * dt;
  cat.svy += ((1 - cat.sy) * K - cat.svy * D) * dt;
  cat.sx = clamp(cat.sx + cat.svx * dt, 0.78, 1.28);
  cat.sy = clamp(cat.sy + cat.svy * dt, 0.78, 1.28);

  stepYarn(cat, dt);
  stepButterfly(cat, dt);
  stepBox(cat, dt);

  if (cat.clip === "alarm") {
    cat.vx *= 0.8;
    cat.vy *= 0.8;
    cat.lockTimer -= dt;
    if (cat.lockTimer <= 0 && cat.pendingGuardTarget) {
      cat.clip = "pounce";
      cat.clipTime = 0;
      cat.pounceStart = { x: cat.x, y: cat.y };
      cat.pounceProgress = 0;
      impulseSquash(cat, -3.4, 4.2);
      events.push("pounce");
    }
  } else if (cat.clip === "pounce" && cat.pendingGuardTarget && cat.pounceStart) {
    cat.pounceProgress = Math.min(1, cat.pounceProgress + dt / 0.4);
    const ease = 1 - Math.pow(1 - cat.pounceProgress, 2.2);
    const gt = cat.pendingGuardTarget;
    const prevX = cat.x;
    const prevY = cat.y;
    cat.x = lerp(cat.pounceStart.x, gt.x, ease);
    cat.y = lerp(cat.pounceStart.y, gt.y, ease);
    cat.vx = (cat.x - prevX) / dt;
    cat.vy = (cat.y - prevY) / dt;
    cat.extraAirY = Math.sin(cat.pounceProgress * Math.PI) * 52;
    const rawAng = Math.atan2(gt.y - cat.pounceStart.y, gt.x - cat.pounceStart.x);
    // 飛撲朝向略微偏向鏡頭側，確保凶萌眼神與張嘴表情清楚可見
    cat.targetYaw = Math.abs(rawAng) < Math.PI * 0.5 ? Math.max(0.08, rawAng) : rawAng;

    if (cat.pounceProgress >= 1) {
      cat.x = gt.x;
      cat.y = gt.y;
      cat.vx = 0;
      cat.vy = 0;
      cat.extraAirY = 0;
      cat.stageShake = 1;
      cat.clip = "chomp";
      cat.clipTime = 0;
      cat.lockTimer = 0.74;
      impulseSquash(cat, 4.6, -3.8);
      // 撲到當下直接把金鑰晶片在嘴前炸成星屑（往前噴散不遮擋貓臉！）
      cat.tokenChip = null;
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 52, cat.y - 34, "#FFF038", 12, "crumb");
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 52, cat.y - 34, "#D92D20", 6, "crumb");
      events.push("chomp");
    }
  } else if (cat.clip === "chomp") {
    cat.lockTimer -= dt;
    if (cat.lockTimer <= 0) {
      cat.tokenChip = null;
      cat.pendingGuardTarget = null;
      cat.clip = "idle";
      cat.targetYaw = Math.PI * 0.35;
      events.push("present");
    }
  } else if (cat.lockTimer > 0) {
    cat.extraAirY = lerp(cat.extraAirY, 0, clamp(dt * 14, 0, 1));
    cat.vx *= Math.pow(0.05, dt);
    cat.vy *= Math.pow(0.05, dt);
    if (cat.clip === "sleep" || cat.clip === "loaf") {
      const movedFar = cat.pointer.active && Math.hypot(cat.pointer.x - cat.x, cat.pointer.y - (cat.y - 30)) > 125;
      if (cat.yarn?.dragging || cat.butterfly || movedFar) {
        cat.inBox = false;
        cat.lockTimer = 0;
        cat.clip = cat.clip === "sleep" ? "stretch" : "idle";
        cat.clipTime = 0;
        if (cat.clip === "stretch") cat.lockTimer = 1.1;
      } else if (cat.inBox && cat.pointer.active) {
        cat.targetYaw = clamp(Math.atan2(cat.pointer.y - (cat.y - 30), cat.pointer.x - cat.x), 0.15, Math.PI - 0.15);
      }
    } else {
      cat.lockTimer -= dt;
      if (cat.lockTimer <= 0) cat.clip = "idle";
    }
  } else {
    cat.extraAirY = lerp(cat.extraAirY, 0, clamp(dt * 14, 0, 1));
    const yarnActive = cat.yarn && (cat.yarn.dragging || Math.hypot(cat.yarn.vx, cat.yarn.vy) > 15);
    const goal = cat.menuTarget
      ? { x: cat.menuTarget.x, y: cat.menuTarget.y, kind: "menu" }
      : yarnActive
        ? { x: cat.yarn.x, y: cat.yarn.y + 4, kind: "yarn" }
        : cat.butterfly
          ? { x: cat.butterfly.x, y: cat.butterfly.groundY, kind: "butterfly" }
          : cat.box && !cat.inBox
            ? { x: cat.box.x, y: cat.box.targetY, kind: "box" }
            : cat.pointer.active
              ? { x: cat.pointer.x, y: clamp(cat.pointer.y + 24, 92, cat.h - 24), kind: "pointer" }
              : null;

    if (goal) {
      const dx = goal.x - cat.x;
      const dy = goal.y - cat.y;
      const dist = Math.hypot(dx, dy);
      const stopRadius = goal.kind === "menu" ? 14 : goal.kind === "box" ? 26 : goal.kind === "yarn" ? 36 : goal.kind === "butterfly" ? 42 : 58;
      if (dist > stopRadius) {
        const fast = dist > 140 || goal.kind === "yarn" || goal.kind === "menu" || goal.kind === "butterfly";
        const maxSpd = fast ? 290 : 118;
        cat.vx = lerp(cat.vx, (dx / dist) * maxSpd, clamp(dt * 9.5, 0, 1));
        cat.vy = lerp(cat.vy, (dy / dist) * maxSpd, clamp(dt * 9.5, 0, 1));
        cat.x = clamp(cat.x + cat.vx * dt, 56, cat.w - 56);
        cat.y = clamp(cat.y + cat.vy * dt, 92, cat.h - 24);
        cat.targetYaw = Math.atan2(dy, dx);
        const speed = Math.hypot(cat.vx, cat.vy);
        cat.clip = speed > 160 ? "run" : "walk";
        cat.idleSec = 0;

        cat.dustTimer -= dt;
        if (speed > 170 && cat.dustTimer <= 0) {
          cat.dustTimer = 0.13;
          spawnParticles(cat, cat.x - Math.cos(cat.yaw) * 24, cat.y - 4, "rgba(11,77,255,0.34)", 2, "dust");
        }
      } else {
        cat.vx *= Math.pow(0.02, dt);
        cat.vy *= Math.pow(0.02, dt);
        if (goal.kind === "menu" && cat.menuTarget) {
          const mt = cat.menuTarget;
          cat.targetYaw = Math.atan2(mt.menuY - (cat.y - 26), mt.menuX - cat.x);
          cat.clip = mt.menuX >= cat.x ? "rightPaw" : "leftPaw";
          cat.clipTime = 0;
          cat.lockTimer = 0.62;
          cat.meowBubble = mt.label;
          cat.meowTimer = 1.3;
          spawnParticles(cat, (cat.x + mt.menuX) * 0.5, cat.y - 34, "#FFF038", 5, "star");
          cat.menuTarget = null;
          events.push("menu-poke");
        } else if (goal.kind === "yarn" && cat.yarn && !cat.yarn.dragging) {
          cat.yarn.vx = Math.cos(cat.yaw) * (190 + Math.random() * 110);
          cat.yarn.vy = -180 - Math.random() * 65;
          triggerAction(cat, Math.random() > 0.5 ? "leftPaw" : "rightPaw");
          events.push("yarn-bat");
        } else if (goal.kind === "butterfly" && cat.butterfly) {
          cat.targetYaw = Math.atan2(cat.butterfly.y - (cat.y - 30), cat.butterfly.x - cat.x);
          if (cat.butterfly.hopCooldown <= 0) {
            cat.butterfly.hopCooldown = 1.05;
            cat.extraAirY = 30;
            cat.clip = "bothPaws";
            cat.clipTime = 0;
            cat.lockTimer = 0.55;
            impulseSquash(cat, -2.5, 3.8);
            spawnParticles(cat, cat.butterfly.x, cat.butterfly.y, "#FFF038", 7, "star");
            events.push("butterfly-bat");
          } else {
            cat.clip = "sit";
          }
        } else if (goal.kind === "box" && cat.box) {
          if (!cat.box.landed) {
            cat.clip = "sit";
            cat.targetYaw = Math.atan2(cat.box.y - (cat.y - 24), cat.box.x - cat.x);
          } else {
            cat.x = cat.box.x;
            cat.y = cat.box.y - 2;
            cat.inBox = true;
            cat.clip = "loaf";
            cat.clipTime = 0;
            cat.lockTimer = 999;
            cat.targetYaw = 0.52;
            cat.meowBubble = "箱子剛剛好！✦";
            cat.meowTimer = 1.5;
            impulseSquash(cat, 3.2, -2.8);
            spawnParticles(cat, cat.box.x, cat.box.y - cat.box.h, "#FFF038", 6, "star");
            events.push("box-enter");
          }
        } else {
          cat.idleSec += dt;
          if (cat.autoIdle && cat.idleSec > cat.nextIdleAt) {
            const theater = ["loaf", "wash", "yawn", "stretch", "chaseTail", "sleep"];
            const nextClip = theater[cat.idleStage % theater.length];
            cat.idleStage += 1;
            cat.nextIdleAt = cat.idleSec + 4.4;
            cat.clip = nextClip;
            cat.clipTime = 0;
            cat.lockTimer = nextClip === "sleep" || nextClip === "loaf" ? 5.2 : CLIP_MAP[nextClip].duration;
          } else {
            cat.clip = cat.idleSec > 6.5 ? "sleep" : cat.idleSec > 2.2 ? "sit" : "idle";
          }
          if (cat.pointer.active) cat.targetYaw = Math.atan2(cat.pointer.y - (cat.y - 24), cat.pointer.x - cat.x);
        }
      }
    } else {
      cat.vx *= Math.pow(0.04, dt);
      cat.vy *= Math.pow(0.04, dt);
      cat.idleSec += dt;
      if (cat.autoIdle && cat.idleSec > cat.nextIdleAt) {
        const theater = ["loaf", "wash", "yawn", "stretch", "chaseTail", "sleep"];
        const nextClip = theater[cat.idleStage % theater.length];
        cat.idleStage += 1;
        cat.nextIdleAt = cat.idleSec + 4.4;
        cat.clip = nextClip;
        cat.clipTime = 0;
        cat.lockTimer = nextClip === "sleep" || nextClip === "loaf" ? 5.2 : CLIP_MAP[nextClip].duration;
      } else {
        cat.clip = cat.idleSec > 6.5 ? "sleep" : "idle";
      }
    }
  }

  cat.yaw = lerpAngle(cat.yaw, cat.targetYaw, clamp(dt * 10, 0, 1));

  for (let i = cat.particles.length - 1; i >= 0; i -= 1) {
    const pt = cat.particles[i];
    pt.life -= dt;
    pt.vy += (pt.kind === "star" || pt.kind === "heart" ? -20 : pt.kind === "dust" ? 28 : 280) * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life <= 0) cat.particles.splice(i, 1);
  }

  return events;
}

// 將 3D 骨骼依方位角 yaw 與俯角投影為 2D 螢幕像素座標，保留深度值 depth 供遮擋排序。
export function projectPose(clipId, u, yawRad, originX, originY, scale = 1.25, squashX = 1, squashY = 1, extraAirY = 0) {
  const pose = evaluateClip(clipId, u);
  const yaw = yawRad + (pose.yawSpin || 0);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const tiltY = 0.24; // 輕微俯視角（2.5D 桌面質感）
  const lift = (pose.airLift || 0) + extraAirY;

  const proj = (pt) => {
    let lx = pt.x;
    let ly = pt.y;
    let lz = pt.z;
    if (pose.bodyRoll) {
      const cr = Math.cos(pose.bodyRoll);
      const sr = Math.sin(pose.bodyRoll);
      const ry = (ly + 14) * cr - lz * sr - 14;
      const rz = (ly + 14) * sr + lz * cr;
      ly = ry;
      lz = rz;
    }
    // 繞 Y 軸水平旋轉：+X 朝東(右)，+Z 朝南(螢幕前)，回傳 depth 越大越靠近鏡頭
    const rx = lx * cy - lz * sy;
    const rz = lx * sy + lz * cy;
    return {
      x: originX + rx * scale * squashX,
      y: originY + (ly - lift + rz * tiltY) * scale * squashY,
      depth: rz,
    };
  };

  return {
    pose,
    yaw,
    scale,
    lift,
    pelvis: proj(pose.pelvis),
    spine: proj(pose.spine),
    chest: proj(pose.chest),
    neck: proj(pose.neck),
    head: proj(pose.head),
    earL: proj(pose.earL),
    earR: proj(pose.earR),
    shoulderFL: proj(pose.shoulderFL),
    shoulderFR: proj(pose.shoulderFR),
    pawFL: proj(pose.pawFL),
    pawFR: proj(pose.pawFR),
    hipBL: proj(pose.hipBL),
    hipBR: proj(pose.hipBR),
    pawBL: proj(pose.pawBL),
    pawBR: proj(pose.pawBR),
    tail: pose.tail.map(proj),
    projectPoint: proj,
    boneCount: 18,
  };
}
