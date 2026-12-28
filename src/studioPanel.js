// 客製化工作台與一行嵌入面板（03 分頁）：即時調整外觀、行為、匯入團隊規則／知識庫 JSON 與複製嵌入碼。
// 誰呼叫：main.js 於初始化時掛載於 #pane-studio，透過 onChange 回寫統一設定狀態並即時同步舞台。
// 介面以視覺色票與緊湊分段切換為主，維持單一主動作（複製嵌入碼），避免多餘裝飾字樣。

import {
  BUILTIN_COATS,
  POINTER_COLORS,
  buildEmbedSnippet,
  createDefaultConfig,
  encodeConfigHash,
  exportConfigJson,
  parseConfigJson,
} from "./keycatConfig.js";

const FACE_OPTS = [
  { id: "star", label: "經典星眸" },
  { id: "ditto", label: "呆萌 •‿• 豆豆眼" },
];
const ACCESSORY_OPTS = [
  { id: "halo", label: "土星環" },
  { id: "bow", label: "小領結" },
  { id: "glasses", label: "查庫眼鏡" },
  { id: "none", label: "無配件" },
];
const EAR_OPTS = [
  { id: "classic", label: "標準耳" },
  { id: "plump", label: "圓潤耳" },
  { id: "tall", label: "尖長耳" },
];
const POINTER_OPTS = [
  { id: "laser", label: "逗貓星標光點" },
  { id: "arrow", label: "標準系統箭頭" },
];

function copyText(text, fallbackInput) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  if (fallbackInput) {
    fallbackInput.select();
    return Promise.resolve(document.execCommand("copy"));
  }
  return Promise.resolve(false);
}

export function createStudioPanel(hostEl, { getConfig, onChange, onToast }) {
  hostEl.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.className = "kc-studio";

  const head = document.createElement("div");
  head.className = "kc-guard-head";
  head.innerHTML = `
    <div>
      <p class="kc-kicker">CUSTOMIZE &amp; EMBED / 客製化與一行嵌入</p>
      <h1>把宇宙守門貓調成你的品牌配色，匯出設定或一行掛進網站</h1>
    </div>
  `;

  // 1. 外觀區（視覺色票 + 自訂取色 + 表情 / 配件 / 耳型 / 體型）
  const secLook = document.createElement("section");
  secLook.className = "kc-studio-sec";
  secLook.innerHTML = `
    <div class="kc-studio-row">
      <span class="kc-studio-label">毛色色票</span>
      <div class="kc-swatches" data-role="swatches"></div>
      <div class="kc-custom-colors" data-role="custom-colors">
        <label title="自訂毛色"><input type="color" data-field="customFur" aria-label="自訂毛色" /><span>毛色</span></label>
        <label title="自訂星光與配件色"><input type="color" data-field="customAccent" aria-label="自訂點綴色" /><span>點綴</span></label>
      </div>
    </div>
    <div class="kc-studio-row">
      <span class="kc-studio-label">表情風格</span>
      <div class="kc-seg" data-role="face"></div>
    </div>
    <div class="kc-studio-row">
      <span class="kc-studio-label">頭飾配件</span>
      <div class="kc-seg" data-role="accessory"></div>
    </div>
    <div class="kc-studio-row">
      <span class="kc-studio-label">耳朵輪廓</span>
      <div class="kc-seg" data-role="ear"></div>
    </div>
    <div class="kc-studio-row">
      <span class="kc-studio-label">體型比例</span>
      <div class="kc-range-wrap">
        <input type="range" min="75" max="130" step="5" data-field="scale" aria-label="體型比例" />
        <code data-role="scale-val">1.00x</code>
      </div>
    </div>
  `;

  // 2. 游標與行為區
  const secBeh = document.createElement("section");
  secBeh.className = "kc-studio-sec";
  secBeh.innerHTML = `
    <div class="kc-studio-row">
      <span class="kc-studio-label">游標樣式</span>
      <div class="kc-seg" data-role="pointerMode"></div>
    </div>
    <div class="kc-studio-row" data-role="pointer-color-row">
      <span class="kc-studio-label">光點配色</span>
      <div class="kc-seg" data-role="pointerColor"></div>
    </div>
    <div class="kc-studio-row">
      <span class="kc-studio-label">自主動作</span>
      <label class="kc-check-line">
        <input type="checkbox" data-field="autoIdle" />
        <span>滑鼠停住時自動輪播吐司趴、洗臉、打哈欠、追尾巴</span>
      </label>
    </div>
  `;

  // 3. 匯出 / 匯入 JSON（含自訂敏感詞與知識庫）+ 一行嵌入碼
  const secEmbed = document.createElement("section");
  secEmbed.className = "kc-studio-sec";
  secEmbed.innerHTML = `
    <div class="kc-studio-embed-head">
      <span class="kc-studio-label">一行網站嵌入碼（對應 <code>dist/keycat-embed.js</code>）</span>
      <button type="button" class="kc-btn-primary kc-copy-embed" data-act="copy-embed">複製嵌入碼</button>
    </div>
    <textarea class="kc-embed-code" rows="3" readonly data-role="embed-code" aria-label="一行網站嵌入碼"></textarea>
    <div class="kc-studio-actions">
      <button type="button" class="kc-mini-btn" data-act="copy-share">複製分享連結</button>
      <button type="button" class="kc-mini-btn" data-act="export-json">下載設定與規則檔</button>
      <label class="kc-mini-btn kc-file-btn">
        匯入設定／規則檔
        <input type="file" accept=".json,application/json" data-role="import-file" hidden />
      </label>
      <button type="button" class="kc-mini-btn" data-act="reset-preset">重設預設值</button>
    </div>
    <p class="kc-studio-status" data-role="studio-status" aria-live="polite">
      設定檔包含外觀、自訂敏感詞（L3）與自訂知識庫條目，全程於瀏覽器本機處理。
    </p>
  `;

  wrap.append(head, secLook, secBeh, secEmbed);
  hostEl.appendChild(wrap);

  const q = (sel) => wrap.querySelector(sel);
  const swatchHost = q('[data-role="swatches"]');
  const furInput = q('[data-field="customFur"]');
  const accentInput = q('[data-field="customAccent"]');
  const scaleInput = q('[data-field="scale"]');
  const scaleVal = q('[data-role="scale-val"]');
  const autoIdleInput = q('[data-field="autoIdle"]');
  const pointerColorRow = q('[data-role="pointer-color-row"]');
  const embedCodeEl = q('[data-role="embed-code"]');
  const statusEl = q('[data-role="studio-status"]');
  const importFileInput = q('[data-role="import-file"]');

  const buildSeg = (host, options, onPick) => {
    const btns = options.map((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.val = opt.id;
      b.textContent = opt.label;
      b.addEventListener("click", () => onPick(opt.id));
      host.appendChild(b);
      return b;
    });
    return (activeId) => {
      for (const b of btns) {
        const on = b.dataset.val === activeId;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      }
    };
  };

  const patch = (updater) => {
    const next = structuredClone(getConfig());
    updater(next);
    onChange(next);
  };

  // 毛色圓點色票（5 組內建＋1 顆自訂色）
  const swatchBtns = [];
  for (const coat of Object.values(BUILTIN_COATS)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "kc-swatch";
    b.dataset.coatId = coat.id;
    b.title = coat.name;
    b.setAttribute("aria-label", coat.name);
    b.style.setProperty("--sw", coat.swatch);
    b.addEventListener("click", () => patch((c) => { c.appearance.coat = coat.id; }));
    swatchHost.appendChild(b);
    swatchBtns.push(b);
  }
  const customSwatch = document.createElement("button");
  customSwatch.type = "button";
  customSwatch.className = "kc-swatch is-custom";
  customSwatch.dataset.coatId = "custom";
  customSwatch.title = "自訂配色";
  customSwatch.setAttribute("aria-label", "自訂配色");
  customSwatch.textContent = "+";
  customSwatch.addEventListener("click", () => patch((c) => { c.appearance.coat = "custom"; }));
  swatchHost.appendChild(customSwatch);
  swatchBtns.push(customSwatch);

  const syncFace = buildSeg(q('[data-role="face"]'), FACE_OPTS, (id) => patch((c) => { c.appearance.faceStyle = id; }));
  const syncAcc = buildSeg(q('[data-role="accessory"]'), ACCESSORY_OPTS, (id) => patch((c) => { c.appearance.accessory = id; }));
  const syncEar = buildSeg(q('[data-role="ear"]'), EAR_OPTS, (id) => patch((c) => { c.appearance.earStyle = id; }));
  const syncPtrMode = buildSeg(q('[data-role="pointerMode"]'), POINTER_OPTS, (id) => patch((c) => { c.behaviour.pointerMode = id; }));
  const syncPtrCol = buildSeg(
    q('[data-role="pointerColor"]'),
    Object.values(POINTER_COLORS),
    (id) => patch((c) => { c.behaviour.pointerColor = id; }),
  );

  furInput.addEventListener("input", () => patch((c) => {
    c.appearance.coat = "custom";
    c.appearance.customFur = furInput.value.toUpperCase();
  }));
  accentInput.addEventListener("input", () => patch((c) => {
    c.appearance.coat = "custom";
    c.appearance.customAccent = accentInput.value.toUpperCase();
  }));
  scaleInput.addEventListener("input", () => patch((c) => {
    c.appearance.scale = Number((Number(scaleInput.value) / 100).toFixed(2));
  }));
  autoIdleInput.addEventListener("change", () => patch((c) => {
    c.behaviour.autoIdle = autoIdleInput.checked;
  }));

  q('[data-act="copy-embed"]').addEventListener("click", async () => {
    const ok = await copyText(embedCodeEl.value, embedCodeEl);
    onToast(ok ? "已複製一行網站嵌入碼！" : "請手動全選上方程式碼複製");
  });

  q('[data-act="copy-share"]').addEventListener("click", async () => {
    const token = encodeConfigHash(getConfig());
    const url = `${window.location.origin}${window.location.pathname}#preset=${token}`;
    window.history.replaceState(null, "", `#preset=${token}`);
    const ok = await copyText(url);
    statusEl.textContent = "已更新網址參數，開新分頁貼上即可重現這隻客製化宇宙貓。";
    onToast(ok ? "已複製客製化分享連結！" : "網址列已更新為分享連結");
  });

  q('[data-act="export-json"]').addEventListener("click", () => {
    const blob = new Blob([exportConfigJson(getConfig())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "keycat.config.json";
    a.click();
    URL.revokeObjectURL(url);
    onToast("已下載 keycat.config.json");
  });

  importFileInput.addEventListener("change", async () => {
    const file = importFileInput.files?.[0];
    importFileInput.value = "";
    if (!file) return;
    const text = await file.text();
    const res = parseConfigJson(text);
    if (!res.ok) {
      statusEl.textContent = `匯入失敗：${res.error}`;
      statusEl.dataset.tone = "danger";
      return;
    }
    delete statusEl.dataset.tone;
    onChange(res.config);
    const kbCount = res.config.kb.customEntries.length;
    const wordCount = res.config.guard.customWords.length;
    statusEl.textContent = `匯入成功：已載入外觀設定、${wordCount} 筆自訂敏感詞與 ${kbCount} 筆自訂知識庫條目。`;
    onToast("已套用匯入設定檔！");
  });

  q('[data-act="reset-preset"]').addEventListener("click", () => {
    onChange(createDefaultConfig());
    delete statusEl.dataset.tone;
    statusEl.textContent = "已恢復預設設定。";
    onToast("已重設為預設宇宙貓");
  });

  const sync = () => {
    const cfg = getConfig();
    for (const b of swatchBtns) {
      const on = b.dataset.coatId === cfg.appearance.coat;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    }
    customSwatch.style.setProperty("--sw", cfg.appearance.customFur);
    furInput.value = cfg.appearance.customFur;
    accentInput.value = cfg.appearance.customAccent;
    scaleInput.value = String(Math.round(cfg.appearance.scale * 100));
    scaleVal.textContent = `${cfg.appearance.scale.toFixed(2)}x`;
    autoIdleInput.checked = cfg.behaviour.autoIdle;
    syncFace(cfg.appearance.faceStyle);
    syncAcc(cfg.appearance.accessory);
    syncEar(cfg.appearance.earStyle);
    syncPtrMode(cfg.behaviour.pointerMode);
    syncPtrCol(cfg.behaviour.pointerColor);
    pointerColorRow.hidden = cfg.behaviour.pointerMode !== "laser";
    embedCodeEl.value = buildEmbedSnippet(cfg);
  };

  sync();
  return { sync };
}
