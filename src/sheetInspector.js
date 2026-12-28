// KeyCat 真實 8 方向即時 Sprite Sheet 檢視台（對標 cat-cursor-xi.vercel.app/#sheet）。
// 同時以多個獨立 <canvas> 60fps 即時渲染 16 組動作，支援 8 方向方位盤、0.25x/0.5x/1x 倍速、暫停拖曳與 Show bones。
// 由 main.js 掛載於 #sheet-overlay，點任一動作格即可直接切回互動舞台演練。

import { CLIPS } from "./cosmicClips.js";
import { DIRECTIONS_8, projectPose } from "./cosmicRig.js";
import { drawCosmicCat } from "./cosmicRenderer.js";

export function createSheetInspector(hostEl, { onPickClip, getCoat, getAppearance, getShowBones }) {
  let yaw = 0;
  let speed = 1;
  let paused = false;
  let scrub = 0;
  let time = 0;
  const cells = [];

  hostEl.innerHTML = "";

  const bar = document.createElement("div");
  bar.className = "kc-sheet-bar";

  // 8 方向羅盤切換
  const dirGroup = document.createElement("div");
  dirGroup.className = "kc-sheet-dirs";
  dirGroup.setAttribute("role", "group");
  dirGroup.setAttribute("aria-label", "切換 8 個觀察方向");
  DIRECTIONS_8.forEach((d, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = d.label;
    b.title = `${d.id} 方向`;
    if (idx === 0) b.classList.add("is-active");
    b.addEventListener("click", () => {
      yaw = d.yaw;
      dirGroup.querySelectorAll("button").forEach((x) => x.classList.toggle("is-active", x === b));
    });
    dirGroup.appendChild(b);
  });

  // 倍速切換 0.25x / 0.5x / 1x + 暫停與逐幀滑桿
  const spdGroup = document.createElement("div");
  spdGroup.className = "kc-sheet-speeds";
  for (const s of [0.25, 0.5, 1]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = `${s}x`;
    if (s === 1) b.classList.add("is-active");
    b.addEventListener("click", () => {
      speed = s;
      paused = false;
      btnPause.textContent = "暫停";
      spdGroup.querySelectorAll("button").forEach((x) => x.classList.toggle("is-active", x === b));
    });
    spdGroup.appendChild(b);
  }

  const btnPause = document.createElement("button");
  btnPause.type = "button";
  btnPause.className = "kc-mini-btn";
  btnPause.textContent = "暫停";
  btnPause.addEventListener("click", () => {
    paused = !paused;
    btnPause.textContent = paused ? "播放" : "暫停";
  });

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "100";
  slider.value = "0";
  slider.className = "kc-sheet-scrub";
  slider.setAttribute("aria-label", "逐幀拖曳進度");
  slider.addEventListener("input", () => {
    paused = true;
    btnPause.textContent = "播放";
    scrub = Number(slider.value) / 100;
  });

  bar.append(dirGroup, spdGroup, btnPause, slider);

  const grid = document.createElement("div");
  grid.className = "kc-sheet-grid";

  // 展示全部 22 組核心與生活感動作
  for (const clip of CLIPS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "kc-sheet-cell";
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 108;
    const lbl = document.createElement("small");
    lbl.textContent = `${clip.label} · ${clip.frames}f`;
    btn.append(c, lbl);
    btn.addEventListener("click", () => onPickClip(clip.id, clip.label));
    grid.appendChild(btn);
    cells.push({ clip, canvas: c, ctx: c.getContext("2d") });
  }

  hostEl.append(bar, grid);

  return {
    tick(dt) {
      if (!paused) {
        time += dt * speed;
        slider.value = String(Math.round(((time * 0.7) % 1) * 100));
      }
      const coatName = getCoat();
      const appearance = getAppearance ? getAppearance() : null;
      const showBones = getShowBones();
      for (const cell of cells) {
        const u = paused ? scrub : (time / cell.clip.duration) % 1;
        const proj = projectPose(cell.clip.id, u, yaw, 80, 94, 0.72);
        cell.ctx.clearRect(0, 0, 160, 108);
        drawCosmicCat(cell.ctx, proj, { coatName, appearance, showBones, time });
      }
    },
    setDirection(nextYaw) {
      yaw = nextYaw;
    },
  };
}
