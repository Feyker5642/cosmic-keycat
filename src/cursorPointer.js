// 星標逗貓雷射光點＋懸停觀測靶環游標控制器（支援一鍵切回系統標準箭頭）。
// 誰呼叫：main.js（展台範圍內）與 embed.js（全站浮層）。
// 游標核心 0ms 直跟硬體滑鼠，外環帶輕微磁吸阻尼；停在文字輸入框上時自動交還系統 I-beam，不干擾選字。

import { POINTER_COLORS } from "./keycatConfig.js";

const INTERACTIVE_SEL =
  'button, a, [role="menuitem"], [role="tab"], [role="button"], label, input[type="range"], input[type="color"], .kc-stage-file, .kc-sheet-cell';
const TEXT_INPUT_SEL = 'input:not([type="range"]):not([type="color"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';

function ensureStyle() {
  if (document.getElementById("kc-laser-cursor-style")) return;
  const style = document.createElement("style");
  style.id = "kc-laser-cursor-style";
  style.textContent = `
.kc-laser-scope, .kc-laser-scope button, .kc-laser-scope a, .kc-laser-scope label {
  cursor: none !important;
}
.kc-laser-scope input[type="text"], .kc-laser-scope textarea, .kc-laser-scope [contenteditable="true"] {
  cursor: text !important;
}
.kc-laser-layer {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;
  opacity: 0;
  transition: opacity 140ms ease;
}
.kc-laser-layer.is-visible { opacity: 1; }
.kc-laser-dot {
  position: fixed;
  left: 0;
  top: 0;
  width: 9px;
  height: 9px;
  margin: -4.5px 0 0 -4.5px;
  border-radius: 50%;
  background: var(--kc-cur-core, #0B4DFF);
  box-shadow: 0 0 0 2px rgba(255,255,255,0.92), 0 0 12px 3px var(--kc-cur-glow, rgba(11,77,255,0.36));
  will-change: transform;
  transition: transform 60ms linear, width 140ms ease, height 140ms ease;
}
.kc-laser-ring {
  position: fixed;
  left: 0;
  top: 0;
  width: 28px;
  height: 28px;
  margin: -14px 0 0 -14px;
  border-radius: 50%;
  border: 1.75px solid var(--kc-cur-core, #0B4DFF);
  box-shadow: 0 0 0 2px var(--kc-cur-ring, #FFF038), 0 0 0 3px rgba(15, 27, 56, 0.14);
  opacity: 0;
  will-change: transform, opacity;
  transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1), width 160ms cubic-bezier(0.22, 1, 0.36, 1), height 160ms cubic-bezier(0.22, 1, 0.36, 1), margin 160ms cubic-bezier(0.22, 1, 0.36, 1);
}
.kc-laser-ring::before, .kc-laser-ring::after {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  background: var(--kc-cur-core, #0B4DFF);
  opacity: 0.72;
}
.kc-laser-ring::before { width: 34px; height: 1px; margin: -0.5px 0 0 -17px; clip-path: polygon(0 0, 14% 0, 14% 100%, 0 100%, 86% 100%, 86% 0, 100% 0, 100% 100%); }
.kc-laser-ring::after { width: 1px; height: 34px; margin: -17px 0 0 -0.5px; clip-path: polygon(0 0, 100% 0, 100% 14%, 0 14%, 0 86%, 100% 86%, 100% 100%, 0 100%); }
.kc-laser-layer.is-hover .kc-laser-ring { opacity: 1; }
.kc-laser-layer.is-down .kc-laser-ring { width: 22px; height: 22px; margin: -11px 0 0 -11px; opacity: 1; }
`;
  document.head.appendChild(style);
}

export function createLaserPointer({ scopeEl = document.body, mode = "laser", color = "cobalt" } = {}) {
  const fine = typeof window !== "undefined"
    && window.matchMedia("(hover: hover) and (pointer: fine)").matches
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!fine || !scopeEl) {
    return { setOptions() {}, destroy() {} };
  }

  ensureStyle();

  const layer = document.createElement("div");
  layer.className = "kc-laser-layer";
  layer.setAttribute("aria-hidden", "true");
  const ring = document.createElement("div");
  ring.className = "kc-laser-ring";
  const dot = document.createElement("div");
  dot.className = "kc-laser-dot";
  layer.append(ring, dot);
  document.body.appendChild(layer);

  let activeMode = mode;
  let tx = -200;
  let ty = -200;
  let rx = -200;
  let ry = -200;
  let raf = 0;
  let inside = false;

  const applyPalette = (colorId) => {
    const pal = POINTER_COLORS[colorId] ?? POINTER_COLORS.cobalt;
    layer.style.setProperty("--kc-cur-core", pal.core);
    layer.style.setProperty("--kc-cur-ring", pal.ring);
    layer.style.setProperty("--kc-cur-glow", pal.glow);
  };

  const syncScopeClass = () => {
    scopeEl.classList.toggle("kc-laser-scope", activeMode === "laser");
    if (activeMode !== "laser") {
      layer.classList.remove("is-visible", "is-hover", "is-down");
    }
  };

  const tickRing = () => {
    raf = 0;
    rx += (tx - rx) * 0.34;
    ry += (ty - ry) * 0.34;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    if (Math.hypot(tx - rx, ty - ry) > 0.35 && inside && activeMode === "laser") {
      raf = window.requestAnimationFrame(tickRing);
    }
  };

  const onMove = (e) => {
    if (activeMode !== "laser") return;
    if (scopeEl !== document.body && !scopeEl.contains(e.target)) {
      inside = false;
      layer.classList.remove("is-visible");
      return;
    }
    const overText = Boolean(e.target?.closest?.(TEXT_INPUT_SEL));
    if (overText) {
      layer.classList.remove("is-visible");
      return;
    }
    tx = e.clientX;
    ty = e.clientY;
    if (!inside) {
      rx = tx;
      ry = ty;
    }
    inside = true;
    dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    const hovering = Boolean(e.target?.closest?.(INTERACTIVE_SEL));
    layer.classList.toggle("is-hover", hovering);
    layer.classList.add("is-visible");
    if (!raf) raf = window.requestAnimationFrame(tickRing);
  };

  const onDown = () => {
    if (activeMode === "laser" && inside) layer.classList.add("is-down");
  };

  const onUp = () => {
    layer.classList.remove("is-down");
  };

  const onLeave = () => {
    inside = false;
    layer.classList.remove("is-visible", "is-down");
  };

  applyPalette(color);
  syncScopeClass();

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  document.addEventListener("pointerleave", onLeave, { passive: true });

  return {
    setOptions({ mode: nextMode, color: nextColor } = {}) {
      if (nextMode) activeMode = nextMode;
      if (nextColor) applyPalette(nextColor);
      syncScopeClass();
    },
    destroy() {
      scopeEl.classList.remove("kc-laser-scope");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      layer.remove();
    },
  };
}
