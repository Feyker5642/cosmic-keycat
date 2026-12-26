// 三層純本機敏感資訊守門引擎（零依賴、零連網，網頁版與 Chrome 擴充共用同一核心）。
// 由 main.js 的 paste 攔截閘門與 tests/keycat.test.mjs 呼叫；不碰 DOM、不發網路請求。
// L1 固定前綴指紋、L2 數學檢核碼與熵值過濾、L3 使用者自訂敏感詞；支援去敏與本機記憶體還原。

const TW_ID_LETTER = {
  A: 10, B: 11, C: 12, D: 13, E: 14, F: 15, G: 16, H: 17, I: 34, J: 18,
  K: 19, L: 20, M: 21, N: 22, O: 35, P: 23, Q: 24, R: 25, S: 26, T: 27,
  U: 28, V: 29, W: 32, X: 30, Y: 31, Z: 33,
};

// 驗證台灣身分證字號末碼檢核公式，避免把普通工單編號誤判成個資。
export function isValidTaiwanId(code) {
  if (!/^[A-Z][1289]\d{8}$/.test(code)) return false;
  const n = TW_ID_LETTER[code[0]];
  if (!n) return false;
  const d1 = Math.floor(n / 10);
  const d2 = n % 10;
  const weights = [1, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];
  const digits = [d1, d2, ...code.slice(1).split("").map(Number)];
  const sum = digits.reduce((acc, digit, idx) => acc + digit * weights[idx], 0);
  return sum % 10 === 0;
}

// 計算字元香農熵，區分真實隨機密鑰與 PASSWORD=example 這類教學佔位字。
export function shannonEntropy(str) {
  if (!str) return 0;
  const freq = new Map();
  for (const ch of str) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  let h = 0;
  for (const count of freq.values()) {
    const p = count / str.length;
    h -= p * Math.log2(p);
  }
  return h;
}

const PLACEHOLDER_WORDS = /^(example|sample|dummy|test|changeme|your[_-]?key|placeholder|xxx+|123456\d*|password|secret)$/i;

const RULES = [
  // L1：固定指紋前綴與結構化憑證
  { id: "pem-key", layer: "L1", label: "PEM 私鑰區塊", tag: "PRIVATE_KEY", regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----[\s\S]{16,1200}?-----END (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g, reason: "命中標準 PEM 私鑰頭尾區塊" },
  { id: "openai-key", layer: "L1", label: "OpenAI API Key", tag: "OPENAI_KEY", regex: /\bsk-(?:proj-|live-|svcacct-)?[A-Za-z0-9_-]{20,}\b/g, reason: "命中 OpenAI sk- 金鑰前綴" },
  { id: "anthropic-key", layer: "L1", label: "Anthropic API Key", tag: "ANTHROPIC_KEY", regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g, reason: "命中 Anthropic sk-ant- 前綴" },
  { id: "github-token", layer: "L1", label: "GitHub Token", tag: "GITHUB_TOKEN", regex: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{24,})\b/g, reason: "命中 GitHub PAT 前綴" },
  { id: "aws-key", layer: "L1", label: "AWS Access Key", tag: "AWS_KEY", regex: /\bAKIA[0-9A-Z]{16}\b/g, reason: "命中 AWS AKIA 20 碼金鑰格式" },
  { id: "google-key", layer: "L1", label: "Google API Key", tag: "GOOGLE_KEY", regex: /\bAIza[0-9A-Za-z_-]{35}\b/g, reason: "命中 Google AIza 金鑰格式" },
  { id: "slack-token", layer: "L1", label: "Slack Token", tag: "SLACK_TOKEN", regex: /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/g, reason: "命中 Slack xox- 權杖前綴" },
  { id: "db-uri", layer: "L1", label: "資料庫帳密連線", tag: "DB_URI", regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s/@]+:[^@\s]+@[^\s"'`]+/gi, reason: "連線字串內含明文帳號與密碼" },
  { id: "jwt-token", layer: "L1", label: "JWT 存取權杖", tag: "JWT_TOKEN", regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, reason: "命中三段式 Base64URL JWT 結構" },

  // L2：檢核碼、個資、內網位址與標籤＋熵值雙確認
  { id: "tw-id", layer: "L2", label: "台灣身分證字號", tag: "TW_ID", regex: /\b[A-Z][1289]\d{8}\b/g, validate: (m) => isValidTaiwanId(m[0]), reason: "通過台灣身分證官方末碼檢核公式" },
  { id: "tw-phone", layer: "L2", label: "台灣手機號碼", tag: "TW_PHONE", regex: /(?<!\d)09\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g, reason: "命中台灣 09 開頭 10 碼手機格式" },
  { id: "private-ip", layer: "L2", label: "企業內網 IP", tag: "INTERNAL_IP", regex: /\b(?:10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g, validate: (m) => m[0].split(".").every((o) => Number(o) <= 255), reason: "命中 RFC1918 私有內網位址段" },
  { id: "email", layer: "L2", label: "電子郵件信箱", tag: "EMAIL", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, reason: "命中聯絡人 Email 格式" },
  {
    id: "labeled-secret",
    layer: "L2",
    label: "高熵密碼／密鑰賦值",
    tag: "SECRET_VAL",
    regex: /\b(?:PASSWORD|PASSWD|SECRET|API_KEY|AUTH_TOKEN|ACCESS_TOKEN)\s*[:=]\s*["']?([A-Za-z0-9!@#$%^&*._~/-]{8,})["']?/gi,
    valueGroup: 1,
    validate: (m) => {
      const val = m[1] || "";
      if (PLACEHOLDER_WORDS.test(val)) return false;
      const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(val)).length;
      return classes >= 2 && shannonEntropy(val) >= 2.75;
    },
    reason: "敏感鍵名搭配高隨機度字元（已排除 example/test 佔位詞）",
  },
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function maskPreview(raw) {
  const flat = raw.replace(/\s+/g, " ").trim();
  if (flat.length <= 8) return `${flat.slice(0, 2)}••••`;
  return `${flat.slice(0, 4)}••••${flat.slice(-3)}`;
}

// 掃描輸入文字並回傳命中的所有敏感片段、去敏後文字與可還原對應表（純記憶體）。
export function scanText(text, customWords = []) {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const source = String(text ?? "");
  if (!source) {
    return { clean: true, matches: [], redactedText: "", vault: {}, scanMs: 0 };
  }

  const rawHits = [];

  for (const rule of RULES) {
    rule.regex.lastIndex = 0;
    let m;
    while ((m = rule.regex.exec(source)) !== null) {
      if (rule.validate && !rule.validate(m)) continue;
      let start = m.index;
      let raw = m[0];
      if (rule.valueGroup && m[rule.valueGroup]) {
        const inner = m[rule.valueGroup];
        const offset = m[0].indexOf(inner);
        if (offset >= 0) {
          start = m.index + offset;
          raw = inner;
        }
      }
      rawHits.push({
        layer: rule.layer,
        ruleId: rule.id,
        label: rule.label,
        tag: rule.tag,
        reason: rule.reason,
        raw,
        start,
        end: start + raw.length,
        priority: rule.layer === "L1" ? 3 : 2,
      });
    }
  }

  // L3：使用者自訂敏感詞（例如公司名、客戶代號）
  for (const entry of customWords) {
    const term = String(entry?.term ?? "").trim();
    if (term.length < 2) continue;
    const alias = String(entry?.alias ?? "").trim().replace(/^<|>$/g, "") || "CUSTOM_TERM";
    const rx = new RegExp(escapeRegex(term), "gi");
    let m;
    while ((m = rx.exec(source)) !== null) {
      rawHits.push({
        layer: "L3",
        ruleId: "custom-term",
        label: `自訂敏感詞（${term}）`,
        tag: alias,
        reason: "命中本機自訂敏感詞表",
        raw: m[0],
        start: m.index,
        end: m.index + m[0].length,
        priority: 4,
      });
    }
  }

  // 去除重疊命中：優先保留範圍較長或層級較高者，避免重複切字串。
  rawHits.sort((a, b) => a.start - b.start || b.priority - a.priority || (b.end - b.start) - (a.end - a.start));
  const accepted = [];
  let cursor = -1;
  for (const hit of rawHits) {
    if (hit.start < cursor) continue;
    accepted.push(hit);
    cursor = hit.end;
  }

  const tagCounts = new Map();
  const vault = {};
  let redacted = "";
  let pos = 0;

  const matches = accepted.map((hit, index) => {
    const count = (tagCounts.get(hit.tag) ?? 0) + 1;
    tagCounts.set(hit.tag, count);
    const placeholder = `<${hit.tag}_${count}>`;
    vault[placeholder] = hit.raw;
    redacted += source.slice(pos, hit.start) + placeholder;
    pos = hit.end;
    return {
      id: index + 1,
      layer: hit.layer,
      ruleId: hit.ruleId,
      label: hit.label,
      reason: hit.reason,
      raw: hit.raw,
      masked: maskPreview(hit.raw),
      placeholder,
      start: hit.start,
      end: hit.end,
    };
  });
  redacted += source.slice(pos);

  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  return {
    clean: matches.length === 0,
    matches,
    redactedText: redacted,
    vault,
    scanMs: Number((t1 - t0).toFixed(3)),
  };
}

// 示範「雙向去敏保險庫」：把 AI 處理完帶 <TAG_1> 的文字，於本機記憶體還原回原值。
export function restoreRedacted(text, vault = {}) {
  let out = String(text ?? "");
  for (const [placeholder, original] of Object.entries(vault)) {
    out = out.split(placeholder).join(original);
  }
  return out;
}
