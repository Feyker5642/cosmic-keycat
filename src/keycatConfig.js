// Cosmic KeyCat 統一宣告式設定結構、動態賽璐珞色票派生、JSON 匯入匯出與一行嵌入碼產生器（零 DOM 依賴）。
// 誰呼叫：main.js、studioPanel.js、cosmicRenderer.js、embed.js 與 tests/keycat.test.mjs。
// 預設毛色與嵌入屬性映射皆在本檔常數維護；不碰瀏覽器 API，確保 Node 單元測試可直接驗證。

export const CONFIG_VERSION = 1;

export const BUILTIN_COATS = {
  cosmic: {
    id: "cosmic",
    name: "宇宙黑貓",
    swatch: "#0E121F",
    fur: "#0E121F",
    furRim: "#2D427A",
    furRimEnd: "rgba(45, 66, 122, 0)",
    furShade: "rgba(4, 6, 14, 0.42)",
    innerStroke: "#090D18",
    earInner: "#3E3356",
    blush: "rgba(255, 126, 160, 0.46)",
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
    id: "cobalt",
    name: "鈷藍星貓",
    swatch: "#0B4DFF",
    fur: "#0B4DFF",
    furRim: "#6EA2FF",
    furRimEnd: "rgba(110, 162, 255, 0)",
    furShade: "rgba(6, 28, 118, 0.34)",
    innerStroke: "#082580",
    earInner: "#638EFF",
    blush: "rgba(255, 224, 102, 0.48)",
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
    id: "nebula",
    name: "銀河奶油",
    swatch: "#FFF9EB",
    fur: "#FFFDF7",
    furRim: "#FFFFFF",
    furRimEnd: "rgba(255, 253, 247, 0)",
    furShade: "rgba(182, 194, 222, 0.32)",
    innerStroke: "#1C2947",
    earInner: "#FFD2DC",
    blush: "rgba(255, 126, 156, 0.42)",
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
  ginger: {
    id: "ginger",
    name: "落日橘貓",
    swatch: "#F59E3F",
    fur: "#F59E3F",
    furRim: "#FFD58A",
    furRimEnd: "rgba(255, 213, 138, 0)",
    furShade: "rgba(156, 68, 12, 0.3)",
    innerStroke: "#47210A",
    earInner: "#FFD0B8",
    blush: "rgba(236, 86, 86, 0.38)",
    starMain: "#FFFDF7",
    starAlt: "#FFF038",
    eyeStroke: "#2D180A",
    eyeFill: "#2D180A",
    eyeGlow: "rgba(255, 240, 56, 0.3)",
    eyeSolid: "#2D180A",
    pupil: "#FFFDF7",
    mouthFill: "#FF7B8E",
    mouthDark: "#6E1F28",
    halo: "#0B4DFF",
    haloBack: "rgba(11, 77, 255, 0.36)",
    haloStar: "#FFF038",
  },
  matcha: {
    id: "matcha",
    name: "星葉抹茶",
    swatch: "#6CC07F",
    fur: "#6CC07F",
    furRim: "#B9F2C1",
    furRimEnd: "rgba(185, 242, 193, 0)",
    furShade: "rgba(24, 92, 54, 0.3)",
    innerStroke: "#18422B",
    earInner: "#FFCAD4",
    blush: "rgba(255, 130, 154, 0.42)",
    starMain: "#FFF038",
    starAlt: "#FFFFFF",
    eyeStroke: "#143322",
    eyeFill: "#143322",
    eyeGlow: "rgba(255, 240, 56, 0.3)",
    eyeSolid: "#143322",
    pupil: "#FFFFFF",
    mouthFill: "#FF849B",
    mouthDark: "#6E2336",
    halo: "#FFF038",
    haloBack: "rgba(255, 240, 56, 0.45)",
    haloStar: "#143322",
  },
};

export const POINTER_COLORS = {
  cobalt: { id: "cobalt", label: "鈷藍星標", core: "#0B4DFF", ring: "#FFF038", glow: "rgba(11, 77, 255, 0.36)" },
  red: { id: "red", label: "紅雷射點", core: "#E53224", ring: "#E53224", glow: "rgba(229, 50, 36, 0.42)" },
  gold: { id: "gold", label: "焦點亮黃", core: "#D99B00", ring: "#0B4DFF", glow: "rgba(255, 240, 56, 0.65)" },
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const FACE_STYLES = new Set(["star", "ditto"]);
const ACCESSORIES = new Set(["halo", "bow", "glasses", "none"]);
const EAR_STYLES = new Set(["classic", "plump", "tall"]);
const POINTER_MODES = new Set(["laser", "arrow"]);

export function createDefaultConfig() {
  return {
    version: CONFIG_VERSION,
    appearance: {
      coat: "cosmic",
      customFur: "#3B4A8B",
      customAccent: "#FFF038",
      faceStyle: "star",
      accessory: "halo",
      earStyle: "classic",
      scale: 1,
    },
    behaviour: {
      pointerMode: "laser",
      pointerColor: "cobalt",
      autoIdle: true,
    },
    guard: {
      enabled: true,
      customWords: [{ term: "星辰精密", alias: "CLIENT_A" }],
    },
    kb: {
      customEntries: [],
    },
  };
}

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function relativeLuminance([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// 依使用者任意自訂毛色與點綴色，自動計算高對比內外線、賽璐珞亮暗面與眼神配色。
export function deriveCustomCoat(furHex = "#3B4A8B", accentHex = "#FFF038") {
  const fur = HEX_RE.test(furHex) ? furHex.toUpperCase() : "#3B4A8B";
  const accent = HEX_RE.test(accentHex) ? accentHex.toUpperCase() : "#FFF038";
  const rgb = hexToRgb(fur);
  const dark = relativeLuminance(rgb) < 0.42;
  const rimRgb = mixRgb(rgb, [255, 255, 255], dark ? 0.32 : 0.48);
  const shadeRgb = mixRgb(rgb, [10, 18, 42], dark ? 0.45 : 0.28);
  const strokeRgb = mixRgb(rgb, [12, 20, 44], dark ? 0.52 : 0.76);
  const earRgb = mixRgb(rgb, [255, 202, 214], dark ? 0.34 : 0.56);

  return {
    id: "custom",
    name: "自訂配色",
    swatch: fur,
    fur,
    furRim: rgbToHex(...rimRgb),
    furRimEnd: `rgba(${Math.round(rimRgb[0])}, ${Math.round(rimRgb[1])}, ${Math.round(rimRgb[2])}, 0)`,
    furShade: `rgba(${Math.round(shadeRgb[0])}, ${Math.round(shadeRgb[1])}, ${Math.round(shadeRgb[2])}, ${dark ? 0.4 : 0.28})`,
    innerStroke: rgbToHex(...strokeRgb),
    earInner: rgbToHex(...earRgb),
    blush: "rgba(255, 130, 158, 0.44)",
    starMain: accent,
    starAlt: dark ? "#FFFFFF" : "#0B4DFF",
    eyeStroke: dark ? accent : "#0F1B38",
    eyeFill: dark ? "#0E121F" : "#0F1B38",
    eyeGlow: dark ? "rgba(255, 240, 56, 0.42)" : "rgba(11, 77, 255, 0.2)",
    eyeSolid: dark ? accent : "#0F1B38",
    pupil: dark ? "#0E121F" : "#FFFFFF",
    mouthFill: "#FF7B93",
    mouthDark: "#6E1D34",
    halo: accent,
    haloBack: "rgba(11, 77, 255, 0.38)",
    haloStar: dark ? "#FFFFFF" : "#0F1B38",
  };
}

export function resolveCoat(appearanceOrName) {
  if (typeof appearanceOrName === "string") {
    return BUILTIN_COATS[appearanceOrName] ?? BUILTIN_COATS.cosmic;
  }
  const coatId = appearanceOrName?.coat || "cosmic";
  if (coatId === "custom") {
    return deriveCustomCoat(appearanceOrName.customFur, appearanceOrName.customAccent);
  }
  return BUILTIN_COATS[coatId] ?? BUILTIN_COATS.cosmic;
}

function sanitizeCustomWords(list, fallback) {
  if (!Array.isArray(list)) return fallback;
  return list
    .map((item) => ({
      term: String(item?.term ?? "").trim().slice(0, 40),
      alias: String(item?.alias ?? "CUSTOM_TERM").trim().replace(/[^A-Za-z0-9_-]/g, "").toUpperCase().slice(0, 24) || "CUSTOM_TERM",
    }))
    .filter((item) => item.term.length >= 2)
    .slice(0, 40);
}

function sanitizeKbEntries(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((doc, idx) => ({
      id: String(doc?.id ?? `CUSTOM-${idx + 1}`).trim().slice(0, 32),
      docName: String(doc?.docName ?? "").trim().slice(0, 80),
      page: String(doc?.page ?? "自訂條目").trim().slice(0, 32),
      category: String(doc?.category ?? "自訂知識").trim().slice(0, 24),
      keywords: Array.isArray(doc?.keywords)
        ? doc.keywords.map((k) => String(k ?? "").trim()).filter(Boolean).slice(0, 16)
        : [],
      summary: String(doc?.summary ?? "").trim().slice(0, 260),
      plainExplain: String(doc?.plainExplain ?? doc?.summary ?? "").trim().slice(0, 260),
      boundary: String(doc?.boundary ?? "請依團隊最新原件核對適用範圍。").trim().slice(0, 160),
    }))
    .filter((doc) => doc.docName && doc.keywords.length > 0 && doc.summary)
    .slice(0, 50);
}

export function normalizeConfig(raw = {}) {
  const def = createDefaultConfig();
  const app = raw?.appearance ?? {};
  const beh = raw?.behaviour ?? {};
  const guard = raw?.guard ?? {};
  const kb = raw?.kb ?? {};

  const coat = app.coat === "custom" || BUILTIN_COATS[app.coat] ? app.coat : def.appearance.coat;
  const scaleNum = Number(app.scale);

  return {
    version: CONFIG_VERSION,
    appearance: {
      coat,
      customFur: HEX_RE.test(app.customFur) ? app.customFur.toUpperCase() : def.appearance.customFur,
      customAccent: HEX_RE.test(app.customAccent) ? app.customAccent.toUpperCase() : def.appearance.customAccent,
      faceStyle: FACE_STYLES.has(app.faceStyle) ? app.faceStyle : def.appearance.faceStyle,
      accessory: ACCESSORIES.has(app.accessory) ? app.accessory : def.appearance.accessory,
      earStyle: EAR_STYLES.has(app.earStyle) ? app.earStyle : def.appearance.earStyle,
      scale: Number.isFinite(scaleNum) ? Math.max(0.7, Math.min(1.35, Number(scaleNum.toFixed(2)))) : def.appearance.scale,
    },
    behaviour: {
      pointerMode: POINTER_MODES.has(beh.pointerMode) ? beh.pointerMode : def.behaviour.pointerMode,
      pointerColor: POINTER_COLORS[beh.pointerColor] ? beh.pointerColor : def.behaviour.pointerColor,
      autoIdle: typeof beh.autoIdle === "boolean" ? beh.autoIdle : def.behaviour.autoIdle,
    },
    guard: {
      enabled: typeof guard.enabled === "boolean" ? guard.enabled : def.guard.enabled,
      customWords: sanitizeCustomWords(guard.customWords, def.guard.customWords),
    },
    kb: {
      customEntries: sanitizeKbEntries(kb.customEntries),
    },
  };
}

export function exportConfigJson(config) {
  return `${JSON.stringify(normalizeConfig(config), null, 2)}\n`;
}

export function parseConfigJson(text) {
  try {
    const parsed = JSON.parse(String(text ?? ""));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "JSON 頂層必須是物件結構。" };
    }
    return { ok: true, config: normalizeConfig(parsed) };
  } catch (err) {
    return { ok: false, error: `JSON 語法錯誤：${err.message}` };
  }
}

export function encodeConfigHash(config) {
  const norm = normalizeConfig(config);
  const compact = {
    a: norm.appearance,
    b: norm.behaviour,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeConfigHash(token) {
  try {
    const clean = String(token ?? "").replace(/^#?(?:preset=)?/, "").trim();
    if (!clean) return null;
    const padded = clean.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((clean.length + 3) % 4);
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return normalizeConfig({ appearance: parsed.a, behaviour: parsed.b });
  } catch {
    return null;
  }
}

// 產出可直接貼進任意網頁的一行嵌入碼（對應 npm run build:embed 產物 dist/keycat-embed.js）。
export function buildEmbedSnippet(config, scriptUrl = "./keycat-embed.js") {
  const norm = normalizeConfig(config);
  const attrs = [
    `src="${String(scriptUrl).replace(/"/g, "")}"`,
    `data-coat="${norm.appearance.coat}"`,
    norm.appearance.coat === "custom" ? `data-fur="${norm.appearance.customFur}"` : null,
    norm.appearance.coat === "custom" ? `data-accent="${norm.appearance.customAccent}"` : null,
    norm.appearance.faceStyle !== "star" ? `data-face="${norm.appearance.faceStyle}"` : null,
    norm.appearance.accessory !== "halo" ? `data-accessory="${norm.appearance.accessory}"` : null,
    norm.appearance.earStyle !== "classic" ? `data-ear="${norm.appearance.earStyle}"` : null,
    norm.appearance.scale !== 1 ? `data-scale="${norm.appearance.scale}"` : null,
    `data-pointer="${norm.behaviour.pointerMode}"`,
    norm.behaviour.pointerMode === "laser" ? `data-pointer-color="${norm.behaviour.pointerColor}"` : null,
    `data-guard="${norm.guard.enabled ? "true" : "false"}"`,
  ].filter(Boolean);
  return `<script defer ${attrs.join(" ")}></script>`;
}
