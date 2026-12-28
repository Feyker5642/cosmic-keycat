// Cosmic KeyCat 零依賴單檔網站嵌入套件（打包產物：dist/keycat-embed.js）。
// 誰呼叫：任意網頁以一行 <script defer src="./keycat-embed.js" data-coat="cosmic" data-pointer="laser" data-guard="true"> 掛載，
// 或以 JS 呼叫 window.CosmicKeyCat.mount(options) / unmount()；行動裝置與減少動態環境自動隱藏不干擾閱讀。

import { CLIP_MAP } from "./cosmicClips.js";
import { createCatState, interactBoxAt, projectPose, resizeStage, setPointer, stepCat, triggerAction } from "./cosmicRig.js";
import { drawCosmicCat } from "./cosmicRenderer.js";
import { createLaserPointer } from "./cursorPointer.js";
import { normalizeConfig } from "./keycatConfig.js";
import { scanText } from "./secretGuard.js";

const STYLE_ID = "kc-embed-widget-style";
let activeInstance = null;

function isEligibleViewport() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (!window.matchMedia("(min-width: 960px)").matches) return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function ensureEmbedStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.kce-canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 2147482900; pointer-events: none; }
.kce-dock { position: fixed; right: 16px; bottom: 14px; z-index: 2147482950; display: inline-flex; align-items: center; gap: 4px; padding: 4px; border: 1px solid rgba(11,77,255,0.2); border-radius: 999px; background: rgba(255,255,255,0.92); backdrop-filter: blur(10px); box-shadow: 0 8px 24px rgba(15,27,56,0.12); font: 600 12px/1 system-ui, sans-serif; color: #0F1B38; }
.kce-dock button { height: 26px; padding: 0 9px; border: 0; border-radius: 999px; background: transparent; color: #0F1B38; font: inherit; cursor: pointer; }
.kce-dock button:hover { background: rgba(11,77,255,0.1); color: #0B4DFF; }
.kce-dock .kce-main-btn { background: #0F1B38; color: #FFFFFF; }
.kce-toast { position: fixed; right: 16px; bottom: 54px; z-index: 2147482960; max-width: 320px; padding: 10px 12px; border: 1.5px solid #D92D20; border-radius: 8px; background: #FFFDE7; color: #0F1B38; box-shadow: 0 10px 24px rgba(15,27,56,0.16); font: 600 12px/1.45 system-ui, sans-serif; }
.kce-toast-actions { display: flex; gap: 6px; margin-top: 8px; }
.kce-toast-actions button { padding: 5px 9px; border-radius: 5px; border: 1px solid rgba(15,27,56,0.2); background: #fff; font: 700 11.5px/1 system-ui, sans-serif; cursor: pointer; }
.kce-toast-actions button.is-primary { border: 0; background: #0B4DFF; color: #fff; }
`;
  document.head.appendChild(s);
}

function readScriptConfig(scriptEl) {
  if (!scriptEl) return normalizeConfig();
  const d = scriptEl.dataset;
  return normalizeConfig({
    appearance: {
      coat: d.coat,
      customFur: d.fur,
      customAccent: d.accent,
      faceStyle: d.face,
      accessory: d.accessory,
      earStyle: d.ear,
      scale: d.scale ? Number(d.scale) : undefined,
    },
    behaviour: {
      pointerMode: d.pointer,
      pointerColor: d.pointerColor,
      autoIdle: d.autoIdle ? d.autoIdle !== "false" : true,
    },
    guard: {
      enabled: d.guard !== "false",
    },
  });
}

function drawMiniYarn(ctx, yarn) {
  if (!yarn) return;
  ctx.save();
  ctx.translate(yarn.x, yarn.y);
  ctx.rotate(yarn.angle);
  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#0B4DFF";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, yarn.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniButterfly(ctx, bfly, time) {
  if (!bfly) return;
  const flap = Math.abs(Math.sin(time * 16));
  const w = 6 + flap * 7;
  ctx.save();
  ctx.translate(bfly.x, bfly.y);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = "rgba(11,77,255,0.84)";
    ctx.beginPath();
    ctx.ellipse(w * 0.5, -2.5, w * 0.55, 5.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFF038";
    ctx.beginPath();
    ctx.ellipse(w * 0.4, 2.5, w * 0.35, 3.4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function mount(rawConfig = {}) {
  if (activeInstance) activeInstance.unmount();
  if (!isEligibleViewport()) return null;

  ensureEmbedStyles();
  let cfg = normalizeConfig(rawConfig);
  let visible = true;

  const canvas = document.createElement("canvas");
  canvas.className = "kce-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");

  const cat = createCatState(window.innerWidth, window.innerHeight);
  cat.yarn = null;
  cat.autoIdle = cfg.behaviour.autoIdle;
  cat.x = Math.max(120, window.innerWidth - 64);
  cat.y = Math.max(140, window.innerHeight - 66);

  const pointer = createLaserPointer({
    scopeEl: document.body,
    mode: cfg.behaviour.pointerMode,
    color: cfg.behaviour.pointerColor,
  });

  const syncSize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeStage(cat, w, h);
  };
  syncSize();

  const dock = document.createElement("aside");
  dock.className = "kce-dock";
  dock.setAttribute("aria-label", "Cosmic KeyCat 浮動控制列");
  dock.innerHTML = `
    <button type="button" class="kce-main-btn" data-act="toggle">KeyCat</button>
    <button type="button" data-act="yarn">毛線球</button>
    <button type="button" data-act="butterfly">蝴蝶</button>
    <button type="button" data-act="pointer">光點</button>
  `;
  document.body.append(canvas, dock);

  let toastEl = null;
  const clearToast = () => {
    toastEl?.remove();
    toastEl = null;
  };

  const showPasteToast = (target, rawText, scan) => {
    clearToast();
    toastEl = document.createElement("div");
    toastEl.className = "kce-toast";
    toastEl.innerHTML = `
      <div>KeyCat 攔下 ${scan.matches.length} 處敏感資訊（${scan.matches[0].label} · 0B 上傳）</div>
      <div class="kce-toast-actions">
        <button type="button" class="is-primary" data-kce="redacted">貼上去敏版</button>
        <button type="button" data-kce="raw">仍貼原樣</button>
        <button type="button" data-kce="cancel">取消</button>
      </div>
    `;
    const applyInsert = (val) => {
      if ("value" in target) {
        const s = target.selectionStart ?? target.value.length;
        const e = target.selectionEnd ?? target.value.length;
        target.value = target.value.slice(0, s) + val + target.value.slice(e);
        target.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (target.isContentEditable) {
        document.execCommand("insertText", false, val);
      }
      clearToast();
    };
    toastEl.querySelector('[data-kce="redacted"]').addEventListener("click", () => {
      applyInsert(scan.redactedText);
      triggerAction(cat, "purrTurn");
    });
    toastEl.querySelector('[data-kce="raw"]').addEventListener("click", () => applyInsert(rawText));
    toastEl.querySelector('[data-kce="cancel"]').addEventListener("click", clearToast);
    document.body.appendChild(toastEl);
  };

  dock.addEventListener("click", (e) => {
    const act = e.target?.dataset?.act;
    if (!act) return;
    if (act === "toggle") {
      visible = !visible;
      canvas.hidden = !visible;
      pointer.setOptions({ mode: visible ? cfg.behaviour.pointerMode : "arrow" });
    } else if (act === "yarn") {
      triggerAction(cat, "yarn");
    } else if (act === "butterfly") {
      triggerAction(cat, "butterfly");
    } else if (act === "pointer") {
      cfg.behaviour.pointerMode = cfg.behaviour.pointerMode === "laser" ? "arrow" : "laser";
      pointer.setOptions({ mode: visible ? cfg.behaviour.pointerMode : "arrow" });
    }
  });

  const onMove = (e) => {
    if (!visible) return;
    setPointer(cat, e.clientX + 22, Math.min(window.innerHeight - 26, e.clientY + 28), true);
  };
  const onDown = (e) => {
    if (!visible || e.target?.closest?.(".kce-dock, .kce-toast")) return;
    if (interactBoxAt(cat, e.clientX, e.clientY)) return;
    if (["idle", "sit", "walk", "run", "loaf"].includes(cat.clip)) {
      triggerAction(cat, e.clientX < cat.x ? "leftPaw" : "rightPaw");
    }
  };
  const onPaste = (e) => {
    if (!cfg.guard.enabled) return;
    const target = e.target;
    if (!target || !target.matches?.('textarea, input[type="text"], [contenteditable="true"]')) return;
    const text = e.clipboardData?.getData("text/plain") ?? "";
    if (!text) return;
    const scan = scanText(text, cfg.guard.customWords);
    if (scan.clean) return;
    e.preventDefault();
    const r = target.getBoundingClientRect();
    triggerAction(cat, "intercept", {
      x: Math.max(90, Math.min(window.innerWidth - 90, r.left + r.width * 0.5)),
      y: Math.max(110, Math.min(window.innerHeight - 36, r.top + 36)),
      label: scan.matches[0].masked,
    });
    showPasteToast(target, text, scan);
  };

  let raf = 0;
  let lastT = performance.now();
  const render = (now) => {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    ctx.clearRect(0, 0, cat.w, cat.h);
    if (visible) {
      stepCat(cat, dt);
      const meta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
      const u = (cat.clipTime / meta.duration) % 1;
      const proj = projectPose(cat.clip, u, cat.yaw, cat.x, cat.y, 0.94 * cfg.appearance.scale, cat.sx, cat.sy, cat.extraAirY);
      drawMiniYarn(ctx, cat.yarn);
      const lookAngle = cat.pointer.active ? Math.atan2(cat.pointer.y - proj.head.y, cat.pointer.x - proj.head.x) : null;
      drawCosmicCat(ctx, proj, { appearance: cfg.appearance, time: cat.time, lookAngle });
      drawMiniButterfly(ctx, cat.butterfly, cat.time);
    }
    raf = window.requestAnimationFrame(render);
  };

  const onVisibility = () => {
    if (!document.hidden && !raf) {
      lastT = performance.now();
      raf = window.requestAnimationFrame(render);
    }
  };

  raf = window.requestAnimationFrame(render);
  window.addEventListener("resize", syncSize, { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.addEventListener("paste", onPaste, true);
  document.addEventListener("visibilitychange", onVisibility);

  activeInstance = {
    updateConfig(next) {
      cfg = normalizeConfig(next);
      cat.autoIdle = cfg.behaviour.autoIdle;
      pointer.setOptions({ mode: visible ? cfg.behaviour.pointerMode : "arrow", color: cfg.behaviour.pointerColor });
    },
    unmount() {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("visibilitychange", onVisibility);
      pointer.destroy();
      clearToast();
      canvas.remove();
      dock.remove();
      activeInstance = null;
    },
  };
  return activeInstance;
}

if (typeof window !== "undefined") {
  window.CosmicKeyCat = { mount, unmount: () => activeInstance?.unmount() };
  const current = document.currentScript;
  if (current && current.dataset.autoMount !== "false") {
    const boot = () => mount(readScriptConfig(current));
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
    else boot();
  }
}
