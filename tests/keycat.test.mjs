import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { isValidTaiwanId, restoreRedacted, scanText } from "../src/secretGuard.js";
import { CLIPS } from "../src/cosmicClips.js";
import { createCatState, DIRECTIONS_8, interactBoxAt, projectPose, setPointer, stepCat, triggerAction } from "../src/cosmicRig.js";
import { lookupCompanyKb } from "../src/companyKb.js";
import {
  buildEmbedSnippet,
  createDefaultConfig,
  decodeConfigHash,
  deriveCustomCoat,
  encodeConfigHash,
  exportConfigJson,
  normalizeConfig,
  parseConfigJson,
  resolveCoat,
} from "../src/keycatConfig.js";

test("Taiwan National ID checksum distinguishes valid vs invalid IDs", () => {
  assert.equal(isValidTaiwanId("A123456789"), true);
  assert.equal(isValidTaiwanId("A123456780"), false);
  assert.equal(isValidTaiwanId("Z999999999"), false);
});

test("L1 catches API keys, DB URIs, and PEM blocks while keeping output reversible", () => {
  const sample = "KEY=sk-proj-9XkLm4PqRsT2VwXyZ8AbCdEf12345678\nDB=postgres://u:MyP4ss!99@10.1.2.3:5432/app";
  const res = scanText(sample);
  assert.equal(res.clean, false);
  assert.ok(res.matches.some((m) => m.ruleId === "openai-key"));
  assert.ok(res.matches.some((m) => m.ruleId === "db-uri"));
  assert.doesNotMatch(res.redactedText, /sk-proj-/);
  assert.equal(restoreRedacted(res.redactedText, res.vault), sample);
});

test("L2 catches valid Taiwan ID, phone, internal IP and ignores low-entropy placeholder passwords", () => {
  const noisy = "範例：PASSWORD=example 與假編號 A123456780 應放行。";
  const safeRes = scanText(noisy);
  assert.equal(safeRes.clean, true, `不應誤殺佔位範例：${JSON.stringify(safeRes.matches)}`);

  const real = "聯絡 0912-345-678，ID A123456789，主機 192.168.10.5，PASSWORD=Tr0ub4dor&3xZ";
  const hitRes = scanText(real);
  assert.equal(hitRes.clean, false);
  const ids = new Set(hitRes.matches.map((m) => m.ruleId));
  assert.ok(ids.has("tw-phone"));
  assert.ok(ids.has("tw-id"));
  assert.ok(ids.has("private-ip"));
  assert.ok(ids.has("labeled-secret"));
});

test("L3 redacts user-defined custom sensitive keywords cleanly", () => {
  const res = scanText("下週要送給星辰精密的規格草稿", [{ term: "星辰精密", alias: "CLIENT_A" }]);
  assert.equal(res.clean, false);
  assert.equal(res.matches[0].layer, "L3");
  assert.equal(res.redactedText, "下週要送給<CLIENT_A_1>的規格草稿");
});

test("cosmicRig projects all 22 clips across all 8 directions with 18 finite bones", () => {
  assert.equal(CLIPS.length, 22);
  assert.equal(DIRECTIONS_8.length, 8);
  for (const clip of CLIPS) {
    for (const dir of DIRECTIONS_8) {
      for (const u of [0, 0.35, 0.72]) {
        const p = projectPose(clip.id, u, dir.yaw, 200, 200, 1.25);
        assert.equal(p.boneCount, 18);
        const joints = [
          p.pelvis, p.spine, p.chest, p.neck, p.head, p.earL, p.earR,
          p.shoulderFL, p.shoulderFR, p.pawFL, p.pawFR,
          p.hipBL, p.hipBR, p.pawBL, p.pawBR, ...p.tail,
        ];
        for (const pt of joints) {
          assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.depth));
        }
      }
    }
  }
});

test("cosmicRig runs parabolic alarm→pounce→chomp sequence and volume meow trigger", () => {
  const cat = createCatState(660, 410);
  triggerAction(cat, "volume", { text: "喵～♪" });
  assert.equal(cat.clip, "meow");

  triggerAction(cat, "intercept", { x: 540, y: 250, label: "sk-proj-••••" });
  assert.equal(cat.clip, "alarm");

  const seen = new Set([cat.clip]);
  let maxAir = 0;
  for (let i = 0; i < 160; i += 1) {
    stepCat(cat, 0.016);
    seen.add(cat.clip);
    maxAir = Math.max(maxAir, cat.extraAirY);
  }
  assert.ok(seen.has("pounce"), "應進入飛撲狀態");
  assert.ok(maxAir > 35, `飛撲應有拋物線騰空高度，實測 ${maxAir}`);
  assert.ok(seen.has("chomp"), "應進入咬碎金鑰狀態");
});

test("cosmicRig chases yarn ball and triggers spinFall dizzy on rapid mouse shake", () => {
  const cat = createCatState(660, 410);
  triggerAction(cat, "yarn");
  let batted = false;
  for (let i = 0; i < 240; i += 1) {
    if (stepCat(cat, 0.016).includes("yarn-bat")) { batted = true; break; }
  }
  assert.equal(batted, true, "宇宙貓應追上並拍飛毛線球");

  const cat2 = createCatState(660, 410);
  for (let i = 0; i < 12; i += 1) {
    setPointer(cat2, i % 2 === 0 ? 180 : 390, 200, true);
    stepCat(cat2, 0.016);
  }
  assert.equal(cat2.clip, "spinFall");

  const cat3 = createCatState(660, 410);
  triggerAction(cat3, "menuPeek", { x: 460, y: 260, menuX: 510, menuY: 240, label: "點這個？" });
  let poked = false;
  for (let i = 0; i < 120; i += 1) {
    if (stepCat(cat3, 0.016).includes("menu-poke")) { poked = true; break; }
  }
  assert.equal(poked, true, "右鍵選單彈出後宇宙貓應跑過來伸爪戳選單");
});

test("companyKb returns cited internal docs on match, supports custom entries, and refuses unknown queries", () => {
  const hit = lookupCompanyKb("SIEM 4719 告警與日報查詢 0 筆靜默失敗");
  assert.equal(hit.matched, true);
  assert.ok(hit.hits.some((h) => h.id === "SIEM-4719"));
  assert.ok(hit.hits.some((h) => h.id === "PITFALL-P01"));

  const miss = lookupCompanyKb("尾牙抽獎餐廳訂位預算");
  assert.equal(miss.matched, false);
  assert.equal(miss.hits.length, 0);

  const customHit = lookupCompanyKb("查詢 ACME-999 發票簽核流程", [{
    id: "ACME-999",
    docName: "ACME-999 費用核銷辦法",
    page: "第 2 頁",
    category: "財務規範",
    keywords: ["ACME-999", "發票簽核"],
    summary: "超過五萬元須加會財務主管。",
    plainExplain: "超過五萬記得多送財務主管。",
    boundary: "僅適用研發部門。",
  }]);
  assert.equal(customHit.matched, true);
  assert.equal(customHit.hits[0].id, "ACME-999");
});

test("cosmicRig supports butterfly leaping, cardboard box hop-in/pop-out, and autonomous idle theater", () => {
  const cat = createCatState(660, 410);
  triggerAction(cat, "butterfly");
  let batted = false;
  for (let i = 0; i < 320; i += 1) {
    if (stepCat(cat, 0.016).includes("butterfly-bat")) { batted = true; break; }
  }
  assert.equal(batted, true, "宇宙貓應追逐星塵蝴蝶並跳撲互動");

  const catBox = createCatState(660, 410);
  triggerAction(catBox, "box");
  let jumped = false;
  let maxJumpAir = 0;
  let enterCount = 0;
  for (let i = 0; i < 360; i += 1) {
    const evs = stepCat(catBox, 0.016);
    if (evs.includes("box-jump")) jumped = true;
    if (evs.includes("box-enter")) enterCount += 1;
    maxJumpAir = Math.max(maxJumpAir, catBox.extraAirY);
  }
  assert.equal(jumped, true, "宇宙貓應先在箱外蓄力並拋物線起跳越過箱口");
  assert.ok(maxJumpAir > 60, `越口拋物線高度應高於紙箱上緣，實測 ${maxJumpAir}`);
  assert.equal(enterCount, 1, "應剛好入箱一次");
  assert.equal(catBox.inBox, true);
  assert.equal(catBox.clip, "idle");

  // 關鍵防回歸測試：進箱後滑鼠移到遠處超過 125px，絕不可反覆進出抖動或狂噴星星！
  for (let i = 0; i < 200; i += 1) {
    setPointer(catBox, 610, 80, true);
    const evs = stepCat(catBox, 0.016);
    if (evs.includes("box-enter")) enterCount += 1;
  }
  assert.equal(enterCount, 1, "進箱後移動游標絕不可重複觸發入箱抖動迴圈");
  assert.equal(catBox.inBox, true, "移動游標時貓咪應安穩窩在箱內眼神跟隨");

  const popped = interactBoxAt(catBox, catBox.box.x, catBox.box.y - 20);
  assert.equal(popped, true, "點擊紙箱應讓貓咪驚喜彈出");
  assert.equal(catBox.inBox, false);
  assert.equal(catBox.clip, "startled");

  const catIdle = createCatState(660, 410);
  const idleClips = new Set();
  for (let i = 0; i < 600; i += 1) {
    stepCat(catIdle, 0.025);
    idleClips.add(catIdle.clip);
  }
  assert.ok(idleClips.has("loaf") || idleClips.has("wash") || idleClips.has("yawn"), "待機自主小劇場應觸發生活感動作");
});

test("keycatConfig validates JSON import/export, hash preset round-trip, custom coats, and embed snippet", () => {
  const def = createDefaultConfig();
  assert.equal(def.version, 1);

  const custom = normalizeConfig({
    appearance: { coat: "custom", customFur: "#223366", customAccent: "#fff038", faceStyle: "ditto", accessory: "bow", earStyle: "plump", scale: 1.15 },
    behaviour: { pointerMode: "laser", pointerColor: "red", autoIdle: false },
    guard: { enabled: true, customWords: [{ term: "秘密專案", alias: "PROJ_X" }] },
  });
  const json = exportConfigJson(custom);
  const parsed = parseConfigJson(json);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.config.appearance.faceStyle, "ditto");
  assert.equal(parsed.config.appearance.accessory, "bow");
  assert.equal(parsed.config.guard.customWords[0].alias, "PROJ_X");

  assert.equal(parseConfigJson("{bad json").ok, false);
  assert.equal(parseConfigJson("[]").ok, false);

  const token = encodeConfigHash(custom);
  const decoded = decodeConfigHash(`#preset=${token}`);
  assert.equal(decoded.appearance.coat, "custom");
  assert.equal(decoded.appearance.customFur, "#223366");
  assert.equal(decoded.behaviour.pointerColor, "red");

  const coat = resolveCoat(custom.appearance);
  assert.equal(coat.fur, "#223366");
  assert.ok(coat.innerStroke && coat.furShade && coat.earInner);
  assert.equal(deriveCustomCoat("not-a-hex").fur, "#3B4A8B");

  const snippet = buildEmbedSnippet(custom, "https://example.com/keycat-embed.js");
  assert.match(snippet, /data-coat="custom"/);
  assert.match(snippet, /data-face="ditto"/);
  assert.match(snippet, /data-accessory="bow"/);
  assert.match(snippet, /data-pointer="laser"/);
  assert.match(snippet, /data-pointer-color="red"/);
});

test("Chrome MV3 extension manifest uses minimal permissions and references valid assets", () => {
  const extDir = path.resolve(import.meta.dirname, "..", "extension");
  const manifest = JSON.parse(fs.readFileSync(path.join(extDir, "manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ["storage", "contextMenus"]);
  assert.equal(manifest.host_permissions, undefined, "不應申請額外寬鬆 host_permissions");
  const matches = manifest.content_scripts[0].matches;
  assert.ok(matches.includes("https://chatgpt.com/*"));
  assert.ok(matches.includes("https://claude.ai/*"));
  assert.ok(matches.includes("https://gemini.google.com/*"));
  assert.ok(!matches.includes("<all_urls>"), "不應要求 <all_urls>");
  for (const sz of ["16", "48", "128"]) {
    assert.ok(fs.existsSync(path.join(extDir, manifest.icons[sz])), `缺少圖示 ${manifest.icons[sz]}`);
  }
});
