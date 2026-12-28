// Cosmic KeyCat MV3 內容腳本：於 AI 對話網頁攔截 Ctrl+V 敏感資訊（支援 textarea 與 contenteditable）並由宇宙貓飛撲守護。
// 誰呼叫：由 extension/manifest.json 注入至主流 AI 對話網頁；與網頁展台共用 secretGuard.js、cosmicRig.js 與 keycatConfig.js。
// 所有介面皆隔離於 Shadow DOM 內，絕不污染宿主樣式；原值保險庫僅存本分頁記憶體，絕不上雲亦不落碟。

import { CLIP_MAP } from "../../src/cosmicClips.js";
import { createCatState, projectPose, resizeStage, setPointer, stepCat, triggerAction } from "../../src/cosmicRig.js";
import { drawCosmicCat } from "../../src/cosmicRenderer.js";
import { createDefaultConfig, normalizeConfig } from "../../src/keycatConfig.js";
import { restoreRedacted, scanText } from "../../src/secretGuard.js";
import { lookupCompanyKb } from "../../src/companyKb.js";

const STORAGE_CFG = "keycatConfig";
const STORAGE_PET = "keycatShowCat";
const STORAGE_STATS = "keycatInterceptCount";
const HOST_ID = "cosmic-keycat-mv3-root";

const SHADOW_CSS = `
:host { all: initial; }
.kcm-canvas {
  position: fixed; inset: 0; width: 100vw; height: 100vh;
  z-index: 2147483500; pointer-events: none;
}
.kcm-card {
  position: fixed; right: 18px; bottom: 18px; z-index: 2147483600;
  width: min(370px, calc(100vw - 28px)); padding: 13px 15px;
  border: 1.5px solid #D92D20; border-radius: 10px;
  background: #FFFDF7; color: #0F1B38;
  box-shadow: 0 14px 34px rgba(15, 27, 56, 0.2);
  font: 500 13px/1.5 "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif;
}
.kcm-card.is-info { border-color: #0B4DFF; background: #FFFFFF; }
.kcm-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.kcm-head strong { font-size: 13px; color: #D92D20; }
.kcm-card.is-info .kcm-head strong { color: #0B4DFF; }
.kcm-pill { padding: 2px 7px; border-radius: 999px; background: rgba(8,116,67,0.1); color: #087443; font: 700 10.5px/1.3 ui-monospace, Consolas, monospace; }
.kcm-list { margin: 0 0 10px; padding: 0; list-style: none; display: grid; gap: 4px; font-size: 12px; }
.kcm-list li { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.kcm-tag { padding: 1px 5px; border-radius: 4px; background: #0F1B38; color: #FFF038; font: 700 10px/1.35 ui-monospace, monospace; }
.kcm-list code { padding: 1px 5px; border-radius: 4px; background: rgba(15,27,56,0.08); font: 600 11px/1.35 ui-monospace, monospace; }
.kcm-list em { font-style: normal; color: #0B4DFF; font-family: ui-monospace, monospace; font-weight: 700; }
.kcm-actions { display: flex; flex-wrap: wrap; gap: 7px; }
.kcm-btn { min-height: 30px; padding: 0 11px; border: 1px solid rgba(15,27,56,0.2); border-radius: 6px; background: #FFFFFF; color: #0F1B38; font: 700 12px/1 inherit; cursor: pointer; }
.kcm-btn:hover { border-color: #0B4DFF; color: #0B4DFF; }
.kcm-btn.is-primary { border: 0; background: #0B4DFF; color: #FFFFFF; }
.kcm-btn.is-primary:hover { background: #0839C4; color: #FFFFFF; }
.kcm-restore-fab {
  position: fixed; right: 18px; bottom: 18px; z-index: 2147483550;
  padding: 6px 12px; border: 1px solid rgba(11,77,255,0.28); border-radius: 999px;
  background: rgba(255,255,255,0.95); color: #0F1B38;
  box-shadow: 0 6px 18px rgba(15,27,56,0.14);
  font: 700 12px/1.2 "Noto Sans TC", system-ui, sans-serif; cursor: pointer;
}
.kcm-restore-fab:hover { border-color: #0B4DFF; color: #0B4DFF; }
.kcm-note { margin: 0 0 8px; font-size: 12px; color: #536486; }
.kcm-kb-item { padding: 7px 9px; margin-bottom: 6px; border-left: 3px solid #0B4DFF; background: #F4F7FF; border-radius: 0 6px 6px 0; font-size: 12px; }
.kcm-kb-item b { display: block; color: #0F1B38; margin-bottom: 2px; }
.kcm-kb-item small { color: #536486; }
`;

function isTextEditable(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.tagName === "TEXTAREA") return !el.readOnly && !el.disabled;
  if (el.tagName === "INPUT") {
    const t = (el.type || "text").toLowerCase();
    return !["password", "hidden", "checkbox", "radio", "range", "color", "file", "submit", "button"].includes(t) && !el.readOnly && !el.disabled;
  }
  return Boolean(el.isContentEditable || el.closest?.('[contenteditable="true"], [contenteditable=""], [role="textbox"]'));
}

function resolveEditorRoot(el) {
  if (!el) return null;
  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") return el;
  return el.closest?.('[contenteditable="true"], [contenteditable=""], [role="textbox"]') || el;
}

// 兼容原生 textarea（React 受控輸入）與 ProseMirror / Quill（ChatGPT、Claude、Gemini）的文字寫入。
function insertIntoEditor(editor, text, savedRange, selStart, selEnd) {
  if (!editor) return false;
  editor.focus();
  if (editor.tagName === "TEXTAREA" || editor.tagName === "INPUT") {
    const start = typeof selStart === "number" ? selStart : editor.value.length;
    const end = typeof selEnd === "number" ? selEnd : editor.value.length;
    const nextVal = editor.value.slice(0, start) + text + editor.value.slice(end);
    const proto = editor.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (nativeSetter) nativeSetter.call(editor, nextVal);
    else editor.value = nextVal;
    editor.selectionStart = editor.selectionEnd = start + text.length;
    editor.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }

  const sel = window.getSelection?.();
  if (sel && savedRange) {
    try {
      sel.removeAllRanges();
      sel.addRange(savedRange);
    } catch {}
  }
  const ok = document.execCommand?.("insertText", false, text);
  if (!ok) {
    const node = document.createTextNode(text);
    if (sel && sel.rangeCount > 0) {
      const r = sel.getRangeAt(0);
      r.deleteContents();
      r.insertNode(node);
      r.setStartAfter(node);
      r.collapse(true);
    } else {
      editor.appendChild(node);
    }
    editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
  }
  return true;
}

function initExtensionContent() {
  if (document.getElementById(HOST_ID)) return;

  let cfg = createDefaultConfig();
  let showCat = true;
  let sessionVault = {};
  let cardEl = null;
  let restoreFab = null;

  const host = document.createElement("div");
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = SHADOW_CSS;
  const canvas = document.createElement("canvas");
  canvas.className = "kcm-canvas";
  canvas.setAttribute("aria-hidden", "true");
  shadow.append(styleEl, canvas);
  document.documentElement.appendChild(host);

  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cat = createCatState(window.innerWidth, window.innerHeight);
  cat.yarn = null;
  cat.x = Math.max(120, window.innerWidth - 72);
  cat.y = Math.max(140, window.innerHeight - 62);

  const syncSize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeStage(cat, window.innerWidth, window.innerHeight);
  };
  syncSize();

  const clearCard = () => {
    cardEl?.remove();
    cardEl = null;
  };

  const syncRestoreFab = () => {
    const count = Object.keys(sessionVault).length;
    if (count === 0) {
      restoreFab?.remove();
      restoreFab = null;
      return;
    }
    if (!restoreFab) {
      restoreFab = document.createElement("button");
      restoreFab.type = "button";
      restoreFab.className = "kcm-restore-fab";
      restoreFab.addEventListener("click", () => showRestoreHelper());
      shadow.appendChild(restoreFab);
    }
    restoreFab.hidden = Boolean(cardEl);
    restoreFab.textContent = `KeyCat 本機還原庫（${count} 筆）`;
  };

  const showRestoreHelper = () => {
    clearCard();
    cardEl = document.createElement("section");
    cardEl.className = "kcm-card is-info";
    const entries = Object.entries(sessionVault);
    cardEl.innerHTML = `
      <div class="kcm-head">
        <strong>本機可逆去敏對應表（僅存本分頁記憶體）</strong>
        <span class="kcm-pill">RAM ONLY</span>
      </div>
      <p class="kcm-note">複製 AI 回覆含 <code>&lt;TAG_1&gt;</code> 的文字後，點下方按鈕於本機還原並複製回剪貼簿。</p>
      <ul class="kcm-list"></ul>
      <div class="kcm-actions">
        <button type="button" class="kcm-btn is-primary" data-act="restore-clip">還原剪貼簿內容</button>
        <button type="button" class="kcm-btn" data-act="clear-vault">清空記憶體</button>
        <button type="button" class="kcm-btn" data-act="close">關閉</button>
      </div>
    `;
    const list = cardEl.querySelector(".kcm-list");
    for (const [tag, raw] of entries.slice(0, 6)) {
      const li = document.createElement("li");
      const preview = raw.length <= 8 ? `${raw.slice(0, 2)}••••` : `${raw.slice(0, 4)}••••${raw.slice(-3)}`;
      li.innerHTML = `<em>${tag}</em><span>↔</span><code></code>`;
      li.querySelector("code").textContent = preview;
      list.appendChild(li);
    }
    cardEl.querySelector('[data-act="restore-clip"]').addEventListener("click", async () => {
      try {
        const clip = await navigator.clipboard.readText();
        const restored = restoreRedacted(clip, sessionVault);
        await navigator.clipboard.writeText(restored);
        cardEl.querySelector(".kcm-note").textContent = "已於本機還原並寫回剪貼簿！";
      } catch {
        cardEl.querySelector(".kcm-note").textContent = "瀏覽器限制讀取剪貼簿，請手動依上方代號對應。";
      }
    });
    cardEl.querySelector('[data-act="clear-vault"]').addEventListener("click", () => {
      sessionVault = {};
      clearCard();
      syncRestoreFab();
    });
    cardEl.querySelector('[data-act="close"]').addEventListener("click", () => {
      clearCard();
      syncRestoreFab();
    });
    shadow.appendChild(cardEl);
    syncRestoreFab();
  };

  const showInterceptCard = ({ editor, rawText, scan, savedRange, selStart, selEnd }) => {
    clearCard();
    cardEl = document.createElement("section");
    cardEl.className = "kcm-card";
    cardEl.setAttribute("role", "alertdialog");
    cardEl.innerHTML = `
      <div class="kcm-head">
        <strong>KeyCat 攔下 ${scan.matches.length} 處敏感資訊（${scan.scanMs} ms）</strong>
        <span class="kcm-pill">0 B 上傳</span>
      </div>
      <ul class="kcm-list"></ul>
      <div class="kcm-actions">
        <button type="button" class="kcm-btn is-primary" data-act="redacted">改貼去敏版（推薦）</button>
        <button type="button" class="kcm-btn" data-act="raw">確認假資料，原樣貼上</button>
        <button type="button" class="kcm-btn" data-act="cancel">取消</button>
      </div>
    `;
    const list = cardEl.querySelector(".kcm-list");
    for (const m of scan.matches.slice(0, 6)) {
      const li = document.createElement("li");
      const tag = document.createElement("span");
      tag.className = "kcm-tag";
      tag.textContent = m.layer;
      const b = document.createElement("b");
      b.textContent = m.label;
      const code = document.createElement("code");
      code.textContent = m.masked;
      const em = document.createElement("em");
      em.textContent = `→ ${m.placeholder}`;
      li.append(tag, b, code, em);
      list.appendChild(li);
    }

    cardEl.querySelector('[data-act="redacted"]').addEventListener("click", () => {
      insertIntoEditor(editor, scan.redactedText, savedRange, selStart, selEnd);
      sessionVault = { ...sessionVault, ...scan.vault };
      clearCard();
      syncRestoreFab();
      triggerAction(cat, "purrTurn");
    });
    cardEl.querySelector('[data-act="raw"]').addEventListener("click", () => {
      insertIntoEditor(editor, rawText, savedRange, selStart, selEnd);
      clearCard();
      syncRestoreFab();
    });
    cardEl.querySelector('[data-act="cancel"]').addEventListener("click", () => {
      clearCard();
      syncRestoreFab();
    });

    shadow.appendChild(cardEl);
    syncRestoreFab();
  };

  const showKbCard = (queryText) => {
    clearCard();
    const res = lookupCompanyKb(queryText, cfg.kb.customEntries);
    cardEl = document.createElement("section");
    cardEl.className = "kcm-card is-info";
    cardEl.innerHTML = `
      <div class="kcm-head">
        <strong>本機知識庫查詢</strong>
        <span class="kcm-pill">0 B 上傳</span>
      </div>
      <p class="kcm-note"></p>
      <div class="kcm-kb-body"></div>
      <div class="kcm-actions"><button type="button" class="kcm-btn" data-act="close">關閉</button></div>
    `;
    cardEl.querySelector(".kcm-note").textContent = res.note;
    const body = cardEl.querySelector(".kcm-kb-body");
    for (const hit of res.hits) {
      const box = document.createElement("div");
      box.className = "kcm-kb-item";
      const b = document.createElement("b");
      b.textContent = `${hit.docName}（${hit.page}）`;
      const p = document.createElement("div");
      p.textContent = hit.summary;
      const sm = document.createElement("small");
      sm.textContent = `邊界：${hit.boundary}`;
      box.append(b, p, sm);
      body.appendChild(box);
    }
    cardEl.querySelector('[data-act="close"]').addEventListener("click", () => {
      clearCard();
      syncRestoreFab();
    });
    shadow.appendChild(cardEl);
    triggerAction(cat, res.matched ? "inspect" : "spinFall");
    syncRestoreFab();
  };

  const bumpInterceptStat = () => {
    try {
      chrome.storage?.local?.get([STORAGE_STATS], (data) => {
        const prev = Number(data?.[STORAGE_STATS] || 0);
        chrome.storage.local.set({ [STORAGE_STATS]: prev + 1 });
      });
    } catch {}
  };

  const onPaste = (e) => {
    if (!cfg.guard.enabled) return;
    const editor = resolveEditorRoot(e.target);
    if (!isTextEditable(editor)) return;
    const text = e.clipboardData?.getData("text/plain") ?? "";
    if (!text) return;
    const scan = scanText(text, cfg.guard.customWords);
    if (scan.clean) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    bumpInterceptStat();

    const sel = window.getSelection?.();
    const savedRange = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
    const selStart = typeof editor.selectionStart === "number" ? editor.selectionStart : null;
    const selEnd = typeof editor.selectionEnd === "number" ? editor.selectionEnd : null;

    const r = editor.getBoundingClientRect();
    triggerAction(cat, "intercept", {
      x: Math.max(96, Math.min(window.innerWidth - 96, r.right - 90)),
      y: Math.max(115, Math.min(window.innerHeight - 36, Math.max(r.top + 38, 120))),
      label: scan.matches[0].masked,
    });
    showInterceptCard({ editor, rawText: text, scan, savedRange, selStart, selEnd });
  };

  const loadFromStorage = () => {
    try {
      chrome.storage?.local?.get([STORAGE_CFG, STORAGE_PET], (data) => {
        if (data?.[STORAGE_CFG]) cfg = normalizeConfig(data[STORAGE_CFG]);
        if (typeof data?.[STORAGE_PET] === "boolean") showCat = data[STORAGE_PET];
        cat.autoIdle = cfg.behaviour.autoIdle;
        canvas.hidden = !showCat || reduced || !fine;
      });
    } catch {}
  };

  try {
    chrome.storage?.onChanged?.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[STORAGE_CFG]?.newValue) {
        cfg = normalizeConfig(changes[STORAGE_CFG].newValue);
        cat.autoIdle = cfg.behaviour.autoIdle;
      }
      if (typeof changes[STORAGE_PET]?.newValue === "boolean") {
        showCat = changes[STORAGE_PET].newValue;
        canvas.hidden = !showCat || reduced || !fine;
      }
    });

    chrome.runtime?.onMessage?.addListener((msg) => {
      if (msg?.type !== "KEYCAT_CTX_ACTION" || !msg.text) return;
      if (msg.action === "lookup") {
        showKbCard(msg.text);
      } else if (msg.action === "redact") {
        const scan = scanText(msg.text, cfg.guard.customWords);
        navigator.clipboard?.writeText(scan.redactedText).catch(() => {});
        clearCard();
        cardEl = document.createElement("section");
        cardEl.className = "kcm-card is-info";
        cardEl.innerHTML = `
          <div class="kcm-head">
            <strong>${scan.clean ? "未偵測到敏感資訊" : `已去敏 ${scan.matches.length} 處並複製`}</strong>
            <span class="kcm-pill">0 B 上傳</span>
          </div>
          <p class="kcm-note">${scan.clean ? "選取文字未命中敏感規則。" : "去敏結果已寫入剪貼簿，可直接貼進 AI 對話框。"}</p>
          <div class="kcm-actions"><button type="button" class="kcm-btn" data-act="close">關閉</button></div>
        `;
        cardEl.querySelector('[data-act="close"]').addEventListener("click", () => { clearCard(); syncRestoreFab(); });
        shadow.appendChild(cardEl);
        if (!scan.clean) sessionVault = { ...sessionVault, ...scan.vault };
        triggerAction(cat, scan.clean ? "purrTurn" : "chomp");
        syncRestoreFab();
      }
    });
  } catch {}

  loadFromStorage();
  document.addEventListener("paste", onPaste, true);
  window.addEventListener("resize", syncSize, { passive: true });
  window.addEventListener("pointermove", (e) => {
    if (!showCat || reduced || !fine) return;
    setPointer(cat, e.clientX + 24, Math.min(window.innerHeight - 28, e.clientY + 30), true);
  }, { passive: true });

  let raf = 0;
  let lastT = performance.now();
  const loop = (now) => {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    ctx.clearRect(0, 0, cat.w, cat.h);
    if (showCat && !reduced && fine && window.innerWidth >= 900) {
      stepCat(cat, dt);
      const meta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
      const u = (cat.clipTime / meta.duration) % 1;
      const proj = projectPose(cat.clip, u, cat.yaw, cat.x, cat.y, 0.92 * cfg.appearance.scale, cat.sx, cat.sy, cat.extraAirY);
      const lookAngle = cat.pointer.active ? Math.atan2(cat.pointer.y - proj.head.y, cat.pointer.x - proj.head.x) : null;
      drawCosmicCat(ctx, proj, { appearance: cfg.appearance, time: cat.time, lookAngle });
    }
    raf = window.requestAnimationFrame(loop);
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !raf) {
      lastT = performance.now();
      raf = window.requestAnimationFrame(loop);
    }
  });
  raf = window.requestAnimationFrame(loop);
}

initExtensionContent();
