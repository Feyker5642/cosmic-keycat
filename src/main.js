// Cosmic KeyCat 主控：串接 2.5D 八方向宇宙貓舞台、22 組即時 Sprite Sheet、Show bones、
// 逗貓星標光點游標、毛線球／蝴蝶／紙箱玩具、真實 Ctrl+V 防洩密、企業右鍵查庫與客製化嵌入工作台。
// 骨骼在 cosmicRig.js、雙層物理柔影著色在 cosmicRenderer.js、設定結構在 keycatConfig.js。

import "./styles.css";
import { createCatState, endDragYarn, interactBoxAt, resizeStage, setPointer, startDragYarn, stepCat, triggerAction } from "./cosmicRig.js";
import { renderStage } from "./cosmicRenderer.js";
import { createSheetInspector } from "./sheetInspector.js";
import { restoreRedacted, scanText } from "./secretGuard.js";
import { lookupCompanyKb, MOCK_INTRANET_SNIPPETS } from "./companyKb.js";
import { isSoundEnabled, playFoley, playMeow, setMasterVolume, setSoundEnabled } from "./catAudio.js";
import { createLaserPointer } from "./cursorPointer.js";
import { createDefaultConfig, decodeConfigHash, normalizeConfig } from "./keycatConfig.js";
import { createStudioPanel } from "./studioPanel.js";

const CONFIG_STORAGE_KEY = "keycat.config.v2";
const LEGACY_WORDS_KEY = "keycat.customWords.v1";

const SCENARIOS = {
  env: "請幫我除錯這段設定檔：\nOPENAI_API_KEY=sk-proj-9XkLm4PqRsT2VwXyZ8AbCdEf12345678\nGITHUB_TOKEN=ghp_91aBcDeFgHiJkLmNoPqRsTuVwXyZ0123\n客戶代號：星辰精密 專案先別寫進公開文件。",
  pii: "明天聯絡窗口是林經理（星辰精密），手機 0912-345-678、身分證 A123456789、信箱 lin.ops@example-corp.tw，測試機在內網 192.168.18.42。",
  db: "DB 連線報錯幫我看原因：\nDATABASE_URL=postgres://admin:S3cr3t!Pass99@10.20.4.15:5432/prod\n-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC8FakeKeyMaterial\n-----END PRIVATE KEY-----",
  safe: "請幫我把這段週報改寫成更精簡的三點摘要：本週已完成 12 題盲測回歸驗證、修正延遲統計腳本，PASSWORD=example 為公開文件範例不屬機密。",
};

const CLIP_LABELS = {
  idle: "IDLE · 待機觀察",
  walk: "WALK · 八方向漫步",
  run: "RUN · 衝刺追趕",
  sit: "SIT · 優雅端坐",
  loaf: "LOAF · 圓潤吐司趴",
  wash: "WASH · 舔爪洗臉",
  yawn: "YAWN · 打大哈欠",
  stretch: "STRETCH · 伸大懶腰",
  leftPaw: "LEFT PAW · 左爪揮擊",
  rightPaw: "RIGHT PAW · 右爪揮擊",
  bothPaws: "BOTH PAWS · 雙爪連拍",
  purrTurn: "PURR · 呼嚕轉圈",
  chaseTail: "CHASE TAIL · 開心追尾巴",
  spinFall: "DIZZY · 暈眩翻倒",
  roll: "ROLL · 翻肚打滾",
  sleep: "SLEEP · 捲尾小睡",
  meow: "MEOW · 音量喵叫互動",
  startled: "STARTLED · 嚇一跳彈飛！",
  alarm: "ALARM · 聞到機密炸毛！",
  pounce: "POUNCE · 拋物線飛撲攔截！",
  chomp: "CHOMP · 咬碎敏感金鑰！",
  inspect: "INSPECT · 戴眼鏡查公司規範",
};

function loadConfig() {
  const fromHash = decodeConfigHash(window.location.hash);
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) return normalizeConfig(JSON.parse(raw));
    const legacy = localStorage.getItem(LEGACY_WORDS_KEY);
    if (legacy) {
      const def = createDefaultConfig();
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) def.guard.customWords = parsed;
      return normalizeConfig(def);
    }
  } catch {}
  return createDefaultConfig();
}

function saveConfig(cfg) {
  try { localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg)); } catch {}
}

const el = (id) => document.getElementById(id);
const canvas = el("cat-canvas");
const stageWrap = el("stage-wrap");
const stageBadge = el("stage-state-badge");
const stageToast = el("stage-toast");
const stageFileIcon = el("stage-file-icon");
const stageFileMenu = el("stage-file-menu");
const sheetOverlay = el("sheet-overlay");
const sheetHost = el("sheet-host");
const btnPointer = el("btn-pointer");
const btnSheet = el("btn-sheet");
const btnSheetClose = el("btn-sheet-close");
const btnBones = el("btn-bones");
const btnSound = el("btn-sound");
const volSlider = el("vol-slider");
const aiInput = el("ai-input");
const interceptBanner = el("intercept-banner");
const guardStatus = el("guard-status");
const btnRestore = el("btn-restore");
const btnClear = el("btn-clear");
const btnRules = el("btn-rules");
const rulesDrawer = el("rules-drawer");
const rulesLog = el("rules-log");
const customForm = el("custom-word-form");
const customWordInput = el("custom-word-input");
const customAliasInput = el("custom-alias-input");
const customWordList = el("custom-word-list");
const intranetMock = el("intranet-mock");
const intranetSnippets = el("intranet-snippets");
const kbResult = el("kb-result");
const paneStudio = el("pane-studio");
const ctxMenu = el("ctx-menu");
const ctxPreview = el("ctx-preview");

const ctx = canvas.getContext("2d");
const cat = createCatState(660, 410);
let config = loadConfig();
cat.autoIdle = config.behaviour.autoIdle;
let showBones = false;
let sheetOpen = false;
let pendingPaste = null;
let activeVault = null;
let selectedSnippetText = "";
let toastTimer = 0;
let lastMeowMs = 0;

const laserPointer = createLaserPointer({
  scopeEl: document.querySelector(".kc-stage-card"),
  mode: config.behaviour.pointerMode,
  color: config.behaviour.pointerColor,
});

function showToast(msg) {
  stageToast.textContent = msg;
  stageToast.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => stageToast.classList.remove("is-show"), 2500);
}

function syncCanvasSize() {
  const rect = stageWrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(260, Math.round(rect.width));
  const h = Math.max(250, Math.round(rect.height));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  resizeStage(cat, w, h);
}

function switchTab(mode) {
  el("pane-paste").hidden = mode !== "paste";
  el("pane-kb").hidden = mode !== "kb";
  paneStudio.hidden = mode !== "studio";
  document.querySelectorAll(".kc-tab").forEach((t) => {
    const on = t.dataset.mode === mode;
    t.classList.toggle("is-active", on);
    t.setAttribute("aria-selected", String(on));
  });
  ctxMenu.hidden = true;
  if (mode === "kb") {
    triggerAction(cat, "inspect");
    showToast("右鍵查庫模式：反白內網文字按右鍵試試！");
  } else if (mode === "studio") {
    studioPanel.sync();
  }
}

function toggleSheet(open) {
  sheetOpen = open;
  sheetOverlay.hidden = !open;
  stageFileMenu.hidden = true;
  btnSheet.classList.toggle("is-active", open);
  btnSheet.setAttribute("aria-pressed", String(open));
}

const sheetInspector = createSheetInspector(sheetHost, {
  getCoat: () => config.appearance.coat,
  getAppearance: () => config.appearance,
  getShowBones: () => showBones,
  onPickClip: (clipId, label) => {
    toggleSheet(false);
    triggerAction(cat, clipId);
    showToast(`回到舞台演練：${label}`);
  },
});

function syncTopBarWithConfig() {
  document.querySelectorAll("[data-coat]").forEach((b) => {
    const on = b.dataset.coat === config.appearance.coat;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-pressed", String(on));
  });
  const isLaser = config.behaviour.pointerMode === "laser";
  btnPointer.classList.toggle("is-active", isLaser);
  btnPointer.setAttribute("aria-pressed", String(isLaser));
  btnPointer.textContent = isLaser ? "光點游標" : "標準箭頭";
}

function applyConfig(nextCfg) {
  config = normalizeConfig(nextCfg);
  saveConfig(config);
  cat.autoIdle = config.behaviour.autoIdle;
  laserPointer.setOptions({
    mode: config.behaviour.pointerMode,
    color: config.behaviour.pointerColor,
  });
  syncTopBarWithConfig();
  renderCustomWords();
  studioPanel.sync();
}

const studioPanel = createStudioPanel(paneStudio, {
  getConfig: () => config,
  onChange: applyConfig,
  onToast: showToast,
});

function insertIntoInput(text, start, end) {
  const cur = aiInput.value;
  const s = typeof start === "number" ? start : cur.length;
  const e = typeof end === "number" ? end : cur.length;
  aiInput.value = cur.slice(0, s) + text + cur.slice(e);
  aiInput.focus();
}

function renderCustomWords() {
  const words = config.guard.customWords;
  customWordList.innerHTML = "";
  if (words.length === 0) {
    const empty = document.createElement("li");
    empty.className = "kc-chip-empty";
    empty.textContent = "目前未設定自訂敏感詞";
    customWordList.appendChild(empty);
    return;
  }
  words.forEach((item, idx) => {
    const li = document.createElement("li");
    li.className = "kc-chip";
    const span = document.createElement("span");
    span.textContent = `${item.term} → <${item.alias}>`;
    const del = document.createElement("button");
    del.type = "button";
    del.setAttribute("aria-label", `移除 ${item.term}`);
    del.textContent = "×";
    del.addEventListener("click", () => {
      const next = structuredClone(config);
      next.guard.customWords.splice(idx, 1);
      applyConfig(next);
    });
    li.append(span, del);
    customWordList.appendChild(li);
  });
}

function updateRulesLog(scan) {
  rulesLog.textContent = JSON.stringify({
    networkBytesSent: 0,
    scanMs: scan.scanMs,
    hitCount: scan.matches.length,
    hits: scan.matches.map((m) => ({
      layer: m.layer,
      rule: m.ruleId,
      label: m.label,
      masked: m.masked,
      replacedWith: m.placeholder,
      reason: m.reason,
    })),
  }, null, 2);
}

function renderInterceptBanner(scan) {
  interceptBanner.hidden = false;
  interceptBanner.innerHTML = "";

  const head = document.createElement("div");
  head.className = "kc-intercept-head";
  const strong = document.createElement("strong");
  strong.textContent = `已於貼上門口攔下 ${scan.matches.length} 處敏感資訊（耗時 ${scan.scanMs} ms · 0 bytes 上傳）`;
  head.appendChild(strong);

  const list = document.createElement("ul");
  list.className = "kc-hit-list";
  for (const m of scan.matches) {
    const li = document.createElement("li");
    const layer = document.createElement("span");
    layer.className = "kc-layer-tag";
    layer.textContent = m.layer;
    const label = document.createElement("b");
    label.textContent = m.label;
    const code = document.createElement("code");
    code.textContent = m.masked;
    const arrow = document.createElement("em");
    arrow.textContent = `→ ${m.placeholder}`;
    li.append(layer, label, code, arrow);
    list.appendChild(li);
  }

  const actions = document.createElement("div");
  actions.className = "kc-intercept-actions";

  const btnRedacted = document.createElement("button");
  btnRedacted.type = "button";
  btnRedacted.className = "kc-btn-primary";
  btnRedacted.textContent = "改貼去敏版（推薦）";
  btnRedacted.addEventListener("click", () => {
    if (!pendingPaste) return;
    insertIntoInput(pendingPaste.scan.redactedText, pendingPaste.selectionStart, pendingPaste.selectionEnd);
    activeVault = { ...pendingPaste.scan.vault };
    btnRestore.hidden = false;
    interceptBanner.hidden = true;
    guardStatus.textContent = `已貼上去敏版（替換 ${pendingPaste.scan.matches.length} 處 · 本機記憶體可示範還原）`;
    guardStatus.dataset.tone = "ok";
    pendingPaste = null;
    triggerAction(cat, "purrTurn");
    playFoley("approve");
    showToast("已改貼去敏版！宇宙貓安心呼嚕");
  });

  const btnRaw = document.createElement("button");
  btnRaw.type = "button";
  btnRaw.className = "kc-btn-ghost";
  btnRaw.textContent = "確認是假資料，原樣放行";
  btnRaw.addEventListener("click", () => {
    if (!pendingPaste) return;
    insertIntoInput(pendingPaste.raw, pendingPaste.selectionStart, pendingPaste.selectionEnd);
    interceptBanner.hidden = true;
    guardStatus.textContent = "已依人工確認原樣放行（未替換）";
    guardStatus.dataset.tone = "warn";
    pendingPaste = null;
    triggerAction(cat, "leftPaw");
    showToast("已依你的決定原樣放行");
  });

  actions.append(btnRedacted, btnRaw);
  interceptBanner.append(head, list, actions);
}

function handleIncomingText(rawText, selStart = null, selEnd = null) {
  toggleSheet(false);
  const scan = scanText(rawText, config.guard.customWords);
  updateRulesLog(scan);

  if (scan.clean) {
    insertIntoInput(rawText, selStart, selEnd);
    interceptBanner.hidden = true;
    pendingPaste = null;
    guardStatus.textContent = `掃描通過（${scan.scanMs} ms）· 未偵測到敏感資訊，直接放行`;
    guardStatus.dataset.tone = "ok";
    triggerAction(cat, "purrTurn");
    playFoley("approve");
    showToast("掃描安全，直接放行！");
    return true;
  }

  pendingPaste = { raw: rawText, scan, selectionStart: selStart, selectionEnd: selEnd };
  renderInterceptBanner(scan);
  guardStatus.textContent = `攔截中：偵測到 ${scan.matches.length} 處敏感資訊，尚未送入對話框`;
  guardStatus.dataset.tone = "danger";

  triggerAction(cat, "intercept", {
    x: cat.w - 118,
    y: cat.h * 0.62,
    label: scan.matches[0].masked,
  });
  playFoley("alarm");
  showToast(`聞到 ${scan.matches[0].label}！宇宙貓飛撲咬碎！`);
  return false;
}

function renderIntranetSnippets() {
  intranetSnippets.innerHTML = "";
  for (const item of MOCK_INTRANET_SNIPPETS) {
    const art = document.createElement("article");
    art.className = "kc-snippet";
    const badge = document.createElement("span");
    badge.className = "kc-snippet-badge";
    badge.textContent = item.badge;
    const p = document.createElement("p");
    p.textContent = item.text;
    art.append(badge, p);
    intranetSnippets.appendChild(art);
  }
}

function runKbQuery(queryText, mode = "lookup") {
  toggleSheet(false);
  const res = lookupCompanyKb(queryText, config.kb.customEntries);
  kbResult.innerHTML = "";

  const header = document.createElement("div");
  header.className = "kc-kb-head";
  const qBadge = document.createElement("strong");
  qBadge.textContent = mode === "explain" ? `白話解讀：「${queryText.slice(0, 32)}」` : `右鍵查庫：「${queryText.slice(0, 32)}」`;
  const note = document.createElement("span");
  note.textContent = res.note;
  header.append(qBadge, note);
  kbResult.appendChild(header);

  if (!res.matched) {
    const empty = document.createElement("p");
    empty.className = "kc-kb-refuse";
    empty.textContent = "拒答守門：未命中任何內部規範或踩坑卡，系統不代猜答案，建議改洽承辦單位。";
    kbResult.appendChild(empty);
    triggerAction(cat, "spinFall");
    playFoley("boop");
    showToast("知識庫無對應條文，明確拒答！");
    return;
  }

  const list = document.createElement("div");
  list.className = "kc-kb-hits";
  for (const hit of res.hits) {
    const card = document.createElement("article");
    card.className = "kc-kb-hit";
    const meta = document.createElement("div");
    meta.className = "kc-kb-meta";
    const tag = document.createElement("span");
    tag.className = "kc-layer-tag";
    tag.textContent = hit.category;
    const title = document.createElement("b");
    title.textContent = hit.docName;
    const page = document.createElement("code");
    page.textContent = hit.page;
    meta.append(tag, title, page);

    const body = document.createElement("p");
    body.textContent = mode === "explain" ? hit.plainExplain : hit.summary;

    const bound = document.createElement("small");
    bound.textContent = `適用邊界：${hit.boundary}`;
    card.append(meta, body, bound);
    list.appendChild(card);
  }
  kbResult.appendChild(list);
  triggerAction(cat, "inspect");
  playFoley("approve");
  showToast(`戴眼鏡查到 ${res.hits.length} 筆內部原件（附頁碼）！`);
}

// 舞台任意處右鍵或點 secret.env → 彈出選單，宇宙貓會立刻跑來選單旁並隨游標滑過伸爪戳每個項目！
function openStageMenuAt(localX, localY) {
  const menuW = 204;
  const menuH = 178;
  const left = Math.max(12, Math.min(cat.w - menuW - 12, localX));
  const top = Math.max(12, Math.min(cat.h - menuH - 12, localY));
  stageFileMenu.style.right = "auto";
  stageFileMenu.style.left = `${Math.round(left)}px`;
  stageFileMenu.style.top = `${Math.round(top)}px`;
  stageFileMenu.hidden = false;

  // 挑選單左側或右側空位，讓宇宙貓衝過來緊貼選單邊緣準備互動
  const standLeft = left > 120;
  const standX = standLeft ? left - 46 : left + menuW + 46;
  const standY = Math.min(cat.h - 24, Math.max(106, top + 62));
  triggerAction(cat, "menuPeek", {
    x: standX,
    y: standY,
    menuX: standLeft ? left : left + menuW,
    menuY: top + 36,
    label: "選哪個？✦",
  });
}

const openFileMenu = (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!stageFileMenu.hidden) {
    stageFileMenu.hidden = true;
    triggerAction(cat, "menuClose");
    return;
  }
  openStageMenuAt(cat.w - 220, 74);
};
stageFileIcon.addEventListener("click", openFileMenu);
stageFileIcon.addEventListener("contextmenu", openFileMenu);

stageWrap.addEventListener("contextmenu", (e) => {
  if (sheetOpen || e.target.closest("#sheet-overlay") || e.target.closest("#stage-file-icon")) return;
  e.preventDefault();
  const r = stageWrap.getBoundingClientRect();
  openStageMenuAt(e.clientX - r.left, e.clientY - r.top);
});

stageFileMenu.querySelectorAll("[data-file-act]").forEach((btn) => {
  // 游標移到不同右鍵選項上，宇宙貓馬上跟著對準那一列並出爪戳它！
  btn.addEventListener("pointerenter", () => {
    const sr = stageWrap.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const mr = stageFileMenu.getBoundingClientRect();
    const menuLeft = mr.left - sr.left;
    const menuRight = mr.right - sr.left;
    const rowMidY = br.top + br.height * 0.5 - sr.top;
    const standLeft = menuLeft > 115;
    triggerAction(cat, "menuPeek", {
      x: standLeft ? menuLeft - 46 : menuRight + 46,
      y: Math.min(cat.h - 24, Math.max(106, rowMidY + 26)),
      menuX: standLeft ? menuLeft : menuRight,
      menuY: rowMidY,
      label: btn.dataset.poke || "點這個？",
    });
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    stageFileMenu.hidden = true;
    triggerAction(cat, "menuClose");
    const act = btn.dataset.fileAct;
    if (act === "leak") {
      switchTab("paste");
      aiInput.value = "";
      handleIncomingText(SCENARIOS.env, 0, 0);
    } else if (act === "kb") {
      switchTab("kb");
      runKbQuery("ISMS-P-014 臨時權限回收", "lookup");
    } else if (act === "yarn") {
      triggerAction(cat, "yarn");
      playFoley("boop");
    } else if (act === "butterfly") {
      triggerAction(cat, "butterfly");
      playFoley("boop");
    } else if (act === "box") {
      triggerAction(cat, "box", { boxScale: config.appearance.scale });
      playFoley("boop");
    } else if (act === "roll") {
      triggerAction(cat, "roll");
      playFoley("purr");
    } else if (act === "sleep") {
      triggerAction(cat, "sleep");
    }
  });
});

// 音量滑桿互動：滑動即讓宇宙貓喵叫並依音量調高音調
volSlider.addEventListener("input", () => {
  const ratio = Number(volSlider.value) / 100;
  setMasterVolume(ratio);
  const now = performance.now();
  if (now - lastMeowMs > 220) {
    lastMeowMs = now;
    const label = ratio > 0.78 ? "大聲喵！！♪" : ratio < 0.32 ? "小小喵…" : "喵～♪";
    triggerAction(cat, "volume", { text: label });
    playMeow(ratio);
  }
});

// 模擬內網區真實右鍵選單
intranetMock.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  const sel = window.getSelection()?.toString().trim();
  const fallback = event.target.closest(".kc-snippet")?.querySelector("p")?.textContent || MOCK_INTRANET_SNIPPETS[0].text;
  selectedSnippetText = sel && sel.length >= 2 ? sel : fallback;
  ctxPreview.textContent = `已選取：${selectedSnippetText.slice(0, 26)}${selectedSnippetText.length > 26 ? "…" : ""}`;
  ctxMenu.hidden = false;
  const x = Math.min(window.innerWidth - 260, Math.max(10, event.clientX));
  const y = Math.min(window.innerHeight - 165, Math.max(10, event.clientY));
  ctxMenu.style.left = `${x}px`;
  ctxMenu.style.top = `${y}px`;
});

window.addEventListener("click", (e) => {
  if (!ctxMenu.hidden && !ctxMenu.contains(e.target)) ctxMenu.hidden = true;
  if (!stageFileMenu.hidden && !stageFileMenu.contains(e.target) && !stageFileIcon.contains(e.target)) {
    stageFileMenu.hidden = true;
  }
});

ctxMenu.querySelectorAll("[data-ctx]").forEach((btn) => {
  btn.addEventListener("pointerenter", () => {
    const act = btn.dataset.ctx;
    if (act === "lookup" || act === "explain") triggerAction(cat, "inspect");
    else if (act === "redact") triggerAction(cat, "alarm");
  });
  btn.addEventListener("click", () => {
    const act = btn.dataset.ctx;
    ctxMenu.hidden = true;
    if (act === "redact") {
      switchTab("paste");
      aiInput.value = "";
      handleIncomingText(selectedSnippetText, 0, 0);
    } else {
      runKbQuery(selectedSnippetText, act);
    }
  });
});

document.querySelectorAll("[data-kb-quick]").forEach((btn) => {
  btn.addEventListener("click", () => runKbQuery(btn.dataset.kbQuick, "lookup"));
});

document.querySelectorAll(".kc-tab").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.mode));
});

aiInput.addEventListener("paste", (event) => {
  const text = event.clipboardData?.getData("text/plain") ?? "";
  if (!text) return;
  const scan = scanText(text, config.guard.customWords);
  if (!scan.clean) {
    event.preventDefault();
    handleIncomingText(text, aiInput.selectionStart, aiInput.selectionEnd);
  } else {
    updateRulesLog(scan);
    guardStatus.textContent = `Ctrl+V 掃描通過（${scan.scanMs} ms）· 無敏感資訊，直接放行`;
    guardStatus.dataset.tone = "ok";
    showToast("Ctrl+V 掃描通過！");
  }
});

document.querySelectorAll("[data-scenario]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const text = SCENARIOS[btn.dataset.scenario];
    if (!text) return;
    aiInput.value = "";
    btnRestore.hidden = true;
    activeVault = null;
    handleIncomingText(text, 0, 0);
  });
});

btnRestore.addEventListener("click", () => {
  if (!activeVault) return;
  aiInput.value = restoreRedacted(aiInput.value, activeVault);
  guardStatus.textContent = "已由本機記憶體保險庫還原原值（示範雙向去敏）";
  guardStatus.dataset.tone = "warn";
  btnRestore.hidden = true;
  showToast("本機記憶體已還原佔位符");
});

btnClear.addEventListener("click", () => {
  aiInput.value = "";
  interceptBanner.hidden = true;
  pendingPaste = null;
  activeVault = null;
  btnRestore.hidden = true;
  guardStatus.textContent = "門口守衛就緒 · 尚未攔截";
  delete guardStatus.dataset.tone;
});

customForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const term = customWordInput.value.trim();
  if (term.length < 2) return;
  const alias = customAliasInput.value.trim().replace(/[^A-Za-z0-9_-]/g, "").toUpperCase() || "CUSTOM_TERM";
  if (!config.guard.customWords.some((item) => item.term.toLowerCase() === term.toLowerCase())) {
    const next = structuredClone(config);
    next.guard.customWords.push({ term, alias });
    applyConfig(next);
  }
  customWordInput.value = "";
  customAliasInput.value = "";
  showToast(`已新增第 3 層敏感詞：${term}`);
});

btnRules.addEventListener("click", () => {
  const open = rulesDrawer.hidden;
  rulesDrawer.hidden = !open;
  btnRules.setAttribute("aria-expanded", String(open));
  btnRules.textContent = open ? "收合規則透視" : "展開規則透視";
});

document.querySelectorAll("[data-coat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = structuredClone(config);
    next.appearance.coat = btn.dataset.coat;
    applyConfig(next);
  });
});

btnPointer.addEventListener("click", () => {
  const next = structuredClone(config);
  next.behaviour.pointerMode = next.behaviour.pointerMode === "laser" ? "arrow" : "laser";
  applyConfig(next);
  showToast(next.behaviour.pointerMode === "laser" ? "已切換為逗貓星標光點游標" : "已切回標準系統箭頭");
});

btnSheet.addEventListener("click", () => toggleSheet(!sheetOpen));
btnSheetClose.addEventListener("click", () => toggleSheet(false));

btnBones.addEventListener("click", () => {
  showBones = !showBones;
  btnBones.classList.toggle("is-active", showBones);
  btnBones.setAttribute("aria-pressed", String(showBones));
  showToast(showBones ? "已開啟 18 骨即時 3D→2D 透視（Show bones）" : "已關閉骨骼透視");
});

btnSound.addEventListener("click", () => {
  const next = setSoundEnabled(!isSoundEnabled());
  btnSound.classList.toggle("is-active", next);
  btnSound.setAttribute("aria-pressed", String(next));
  btnSound.textContent = next ? "音效：開" : "音效：關";
  if (next) playMeow(Number(volSlider.value) / 100);
});

// 舞台滑鼠互動：抓丟黃色毛線球 + 360° 跟隨 + 點擊出爪 + 輕搓呼嚕 + 猛晃暈倒
stageWrap.addEventListener("pointermove", (e) => {
  if (sheetOpen) return;
  const r = stageWrap.getBoundingClientRect();
  setPointer(cat, e.clientX - r.left, e.clientY - r.top, true);
});
stageWrap.addEventListener("pointerleave", () => {
  endDragYarn(cat);
  setPointer(cat, cat.pointer.x, cat.pointer.y, false);
});
stageWrap.addEventListener("pointerdown", (e) => {
  if (sheetOpen || e.target.closest("#sheet-overlay") || e.target.closest("#stage-file-icon") || e.target.closest("#stage-file-menu")) {
    return;
  }
  const r = stageWrap.getBoundingClientRect();
  const px = e.clientX - r.left;
  const py = e.clientY - r.top;
  setPointer(cat, px, py, true);
  if (startDragYarn(cat, px, py)) {
    stageWrap.classList.add("is-grabbing");
    return;
  }
  if (interactBoxAt(cat, px, py)) {
    playFoley("boop");
    return;
  }
  triggerAction(cat, px < cat.x ? "leftPaw" : "rightPaw");
  playFoley("swipe");
});
window.addEventListener("pointerup", () => {
  if (cat.yarn?.dragging) {
    endDragYarn(cat);
    stageWrap.classList.remove("is-grabbing");
    playFoley("boop");
  }
});

document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    toggleSheet(false);
    const act = btn.dataset.action;
    if (act === "volume") {
      const ratio = Number(volSlider.value) / 100;
      triggerAction(cat, "volume", { text: "喵～♪" });
      playMeow(ratio);
      return;
    }
    if (act === "box") {
      triggerAction(cat, "box", { boxScale: config.appearance.scale });
      playFoley("boop");
      return;
    }
    triggerAction(cat, act);
    if (act === "purrTurn" || act === "loaf") playFoley("purr");
    else if (["yarn", "butterfly", "box", "leftPaw", "rightPaw", "bothPaws", "startled"].includes(act)) playFoley("boop");
  });
});

syncCanvasSize();
syncTopBarWithConfig();
renderCustomWords();
renderIntranetSnippets();
window.addEventListener("resize", syncCanvasSize);

let lastTime = performance.now();
let lastBadge = "";

function frame(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  if (sheetOpen) {
    sheetInspector.tick(Math.min(dt, 0.05));
  } else {
    const events = stepCat(cat, dt);
    for (const ev of events) {
      if (ev === "chomp") playFoley("chomp");
      else if (ev === "purr" || ev === "box-enter") playFoley("purr");
      else if (ev === "yarn-bat" || ev === "menu-poke" || ev === "butterfly-bat" || ev === "box-jump") playFoley("boop");
    }
    renderStage(ctx, cat, { appearance: config.appearance, showBones });
  }

  const label = CLIP_LABELS[cat.clip] || cat.clip.toUpperCase();
  if (label !== lastBadge) {
    lastBadge = label;
    stageBadge.textContent = label;
    stageBadge.dataset.state = cat.clip;
  }
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
