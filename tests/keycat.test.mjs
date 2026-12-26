import assert from "node:assert/strict";
import test from "node:test";
import { isValidTaiwanId, restoreRedacted, scanText } from "../src/secretGuard.js";
import { CLIPS } from "../src/cosmicClips.js";
import { createCatState, DIRECTIONS_8, projectPose, setPointer, stepCat, triggerAction } from "../src/cosmicRig.js";
import { lookupCompanyKb } from "../src/companyKb.js";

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

test("cosmicRig projects all 17 clips across all 8 directions with 18 finite bones", () => {
  assert.equal(CLIPS.length, 17);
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

test("companyKb returns cited internal docs on match and refuses cleanly on unknown queries", () => {
  const hit = lookupCompanyKb("SIEM 4719 告警與日報查詢 0 筆靜默失敗");
  assert.equal(hit.matched, true);
  assert.ok(hit.hits.some((h) => h.id === "SIEM-4719"));
  assert.ok(hit.hits.some((h) => h.id === "PITFALL-P01"));

  const miss = lookupCompanyKb("尾牙抽獎餐廳訂位預算");
  assert.equal(miss.matched, false);
  assert.equal(miss.hits.length, 0);
});
