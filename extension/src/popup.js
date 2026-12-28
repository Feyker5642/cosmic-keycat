// Cosmic KeyCat MV3 彈窗控制腳本：讀寫 chrome.storage.local，即時同步外觀、開關、L3 敏感詞與 JSON 設定檔。
// 誰呼叫：extension/popup.html；資料結構與主展台 keycatConfig.js 100% 互通。

import { BUILTIN_COATS, createDefaultConfig, exportConfigJson, normalizeConfig, parseConfigJson } from "../../src/keycatConfig.js";

const STORAGE_CFG = "keycatConfig";
const STORAGE_PET = "keycatShowCat";
const STORAGE_STATS = "keycatInterceptCount";

const optGuard = document.getElementById("opt-guard");
const optCat = document.getElementById("opt-cat");
const statLine = document.getElementById("stat-line");
const swatchList = document.getElementById("swatch-list");
const wordForm = document.getElementById("word-form");
const wordTerm = document.getElementById("word-term");
const wordAlias = document.getElementById("word-alias");
const wordChips = document.getElementById("word-chips");
const btnExport = document.getElementById("btn-export");
const fileImport = document.getElementById("file-import");
const msgEl = document.getElementById("popup-msg");

let cfg = createDefaultConfig();
let showCat = true;

function showMsg(text, err = false) {
  msgEl.textContent = text;
  if (err) msgEl.dataset.tone = "err";
  else delete msgEl.dataset.tone;
}

function persist() {
  try {
    chrome.storage?.local?.set({ [STORAGE_CFG]: cfg, [STORAGE_PET]: showCat });
  } catch {}
}

function render() {
  optGuard.checked = cfg.guard.enabled;
  optCat.checked = showCat;

  swatchList.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("is-on", b.dataset.coat === cfg.appearance.coat);
  });
  document.querySelectorAll("[data-face]").forEach((b) => {
    b.classList.toggle("is-on", b.dataset.face === cfg.appearance.faceStyle);
  });
  document.querySelectorAll("[data-acc]").forEach((b) => {
    b.classList.toggle("is-on", b.dataset.acc === cfg.appearance.accessory);
  });

  wordChips.innerHTML = "";
  for (const [idx, item] of cfg.guard.customWords.entries()) {
    const li = document.createElement("li");
    li.className = "kcp-chip";
    const span = document.createElement("span");
    span.textContent = `${item.term} → <${item.alias}>`;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "×";
    del.addEventListener("click", () => {
      cfg.guard.customWords.splice(idx, 1);
      persist();
      render();
    });
    li.append(span, del);
    wordChips.appendChild(li);
  }
}

for (const coat of Object.values(BUILTIN_COATS)) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "kcp-sw";
  b.dataset.coat = coat.id;
  b.title = coat.name;
  b.style.setProperty("--sw", coat.swatch);
  b.addEventListener("click", () => {
    cfg.appearance.coat = coat.id;
    persist();
    render();
  });
  swatchList.appendChild(b);
}

document.querySelectorAll("[data-face]").forEach((b) => {
  b.addEventListener("click", () => {
    cfg.appearance.faceStyle = b.dataset.face;
    persist();
    render();
  });
});

document.querySelectorAll("[data-acc]").forEach((b) => {
  b.addEventListener("click", () => {
    cfg.appearance.accessory = b.dataset.acc;
    persist();
    render();
  });
});

optGuard.addEventListener("change", () => {
  cfg.guard.enabled = optGuard.checked;
  persist();
  showMsg(cfg.guard.enabled ? "已啟用本機貼上防洩密" : "已暫停貼上攔截");
});

optCat.addEventListener("change", () => {
  showCat = optCat.checked;
  persist();
  showMsg(showCat ? "AI 頁面宇宙貓已開啟" : "已隱藏 AI 頁面宇宙貓");
});

wordForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const term = wordTerm.value.trim();
  if (term.length < 2) return;
  const alias = wordAlias.value.trim().replace(/[^A-Za-z0-9_-]/g, "").toUpperCase() || "CUSTOM_TERM";
  if (!cfg.guard.customWords.some((w) => w.term.toLowerCase() === term.toLowerCase())) {
    cfg.guard.customWords.push({ term, alias });
    persist();
    render();
    showMsg(`已新增敏感詞：${term}`);
  }
  wordTerm.value = "";
  wordAlias.value = "";
});

btnExport.addEventListener("click", () => {
  const blob = new Blob([exportConfigJson(cfg)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "keycat.config.json";
  a.click();
  URL.revokeObjectURL(url);
  showMsg("已匯出 keycat.config.json");
});

fileImport.addEventListener("change", async () => {
  const file = fileImport.files?.[0];
  fileImport.value = "";
  if (!file) return;
  const parsed = parseConfigJson(await file.text());
  if (!parsed.ok) {
    showMsg(parsed.error, true);
    return;
  }
  cfg = parsed.config;
  persist();
  render();
  showMsg(`已匯入設定（${cfg.guard.customWords.length} 敏感詞／${cfg.kb.customEntries.length} 知識條目）`);
});

try {
  chrome.storage?.local?.get([STORAGE_CFG, STORAGE_PET, STORAGE_STATS], (data) => {
    if (data?.[STORAGE_CFG]) cfg = normalizeConfig(data[STORAGE_CFG]);
    if (typeof data?.[STORAGE_PET] === "boolean") showCat = data[STORAGE_PET];
    const count = Number(data?.[STORAGE_STATS] || 0);
    statLine.textContent = `本機累計攔截：${count} 次（從不保存原值）`;
    render();
  });
} catch {
  render();
}
