// 宇宙貓貓（Cosmic KeyCat）22 組 60fps 3D 骨骼動作片段定義（純數學評估器，無 DOM 依賴）。
// 黃金剪影比例：圓潤大頭＋飽滿微圓尖貓耳＋腹下留空短萌四肢＋梨形端坐身段＋生活感小劇場動作。
// 座標系：+X 朝貓前方、+Y 朝下、+Z 朝貓右側；原點 (0,0,0) 為地面接觸中心。

const TAU = Math.PI * 2;
const sin = Math.sin;
const cos = Math.cos;

export const CLIPS = [
  { id: "idle", label: "待機", duration: 3.2, frames: 32 },
  { id: "walk", label: "漫步", duration: 0.72, frames: 16 },
  { id: "run", label: "奔跑", duration: 0.44, frames: 12 },
  { id: "sit", label: "端坐", duration: 2.6, frames: 24 },
  { id: "loaf", label: "吐司趴", duration: 3.4, frames: 32 },
  { id: "wash", label: "舔爪洗臉", duration: 1.9, frames: 28 },
  { id: "yawn", label: "打大哈欠", duration: 2.2, frames: 28 },
  { id: "stretch", label: "伸懶腰", duration: 1.8, frames: 24 },
  { id: "leftPaw", label: "左爪拍", duration: 0.65, frames: 14 },
  { id: "rightPaw", label: "右爪拍", duration: 0.65, frames: 14 },
  { id: "bothPaws", label: "雙爪拍", duration: 0.75, frames: 16 },
  { id: "purrTurn", label: "呼嚕轉圈", duration: 1.9, frames: 32 },
  { id: "chaseTail", label: "追尾巴", duration: 1.35, frames: 24 },
  { id: "spinFall", label: "暈眩翻倒", duration: 2.4, frames: 36 },
  { id: "roll", label: "翻肚打滾", duration: 1.7, frames: 28 },
  { id: "sleep", label: "捲尾小睡", duration: 3.0, frames: 24 },
  { id: "meow", label: "喵叫互動", duration: 0.9, frames: 16 },
  { id: "startled", label: "嚇一跳", duration: 0.95, frames: 18 },
  { id: "alarm", label: "炸毛警戒", duration: 0.7, frames: 14 },
  { id: "pounce", label: "飛撲攔截", duration: 0.55, frames: 12 },
  { id: "chomp", label: "咬碎金鑰", duration: 0.62, frames: 14 },
  { id: "inspect", label: "眼鏡查庫", duration: 2.2, frames: 24 },
];

export const CLIP_MAP = Object.fromEntries(CLIPS.map((c) => [c.id, c]));

// 抬高腹線露出前後腳之間可愛空隙；耳尖高出頭心 24 單位並略向外開，呈現飽滿幼貓耳型
function baseStand(t) {
  const breath = sin(t * TAU) * 0.75;
  return {
    pelvis: { x: -13, y: -17.5 + breath * 0.35, z: 0 },
    spine: { x: -1, y: -18.5 + breath * 0.45, z: 0 },
    chest: { x: 10, y: -18.5 + breath * 0.55, z: 0 },
    neck: { x: 12.5, y: -25 + breath * 0.5, z: 0 },
    head: { x: 14.5, y: -32 + breath * 0.55, z: 0 },
    earL: { x: 14, y: -56 + breath * 0.55, z: -12 },
    earR: { x: 14, y: -56 + breath * 0.55, z: 12 },
    shoulderFL: { x: 10, y: -14.5, z: -6.2 },
    shoulderFR: { x: 10, y: -14.5, z: 6.2 },
    pawFL: { x: 11.5, y: -2.6, z: -6.2 },
    pawFR: { x: 11.5, y: -2.6, z: 6.2 },
    hipBL: { x: -13, y: -14, z: -6.4 },
    hipBR: { x: -13, y: -14, z: 6.4 },
    pawBL: { x: -14, y: -2.6, z: -6.4 },
    pawBR: { x: -14, y: -2.6, z: 6.4 },
    tail: [
      { x: -17, y: -18, z: 1.5 },
      { x: -24.5, y: -23, z: 5.5 + sin(t * TAU) * 3.2 },
      { x: -28.5, y: -34, z: 9.5 + sin(t * TAU - 0.7) * 5 },
      { x: -27.5, y: -45, z: 10.5 + sin(t * TAU - 1.4) * 6 },
      { x: -22.5, y: -52, z: 8.5 + sin(t * TAU - 2.1) * 6.5 },
    ],
    eyeMode: "normal",
    mouthMode: "closed",
    jawOpen: 0,
    tailPuff: 0,
    yawSpin: 0,
    bodyRoll: 0,
    airLift: 0,
    sitPlump: 0, // >0 時屁股略圓潤成討喜梨形坐姿
    blush: false,
  };
}

export function evaluateClip(clipId, u) {
  const t = ((u % 1) + 1) % 1;
  const p = baseStand(t);

  if (clipId === "idle") {
    const br = sin(t * TAU) * 0.8;
    p.sitPlump = 1;
    p.pelvis = { x: -8, y: -11.5, z: 0 };
    p.spine = { x: -2, y: -17.5, z: 0 };
    p.chest = { x: 4.5, y: -22.5 + br, z: 0 };
    p.neck = { x: 7, y: -28.5 + br, z: 0 };
    p.head = { x: 8.5, y: -35 + br, z: sin(t * TAU * 0.5) * 1.0 };
    p.earL = { x: 8, y: -59 + br, z: -12 };
    p.earR = { x: 8, y: -59 + br, z: 12 };
    p.shoulderFL = { x: 6.5, y: -19, z: -5.8 };
    p.shoulderFR = { x: 6.5, y: -19, z: 5.8 };
    p.pawFL = { x: 11.5, y: -2.6, z: -4.8 };
    p.pawFR = { x: 11.5, y: -2.6, z: 4.8 };
    p.hipBL = { x: -8, y: -9.5, z: -8.2 };
    p.hipBR = { x: -8, y: -9.5, z: 8.2 };
    p.pawBL = { x: -1, y: -2.6, z: -9.2 };
    p.pawBR = { x: -1, y: -2.6, z: 9.2 };
    p.tail = [
      { x: -13, y: -10.5, z: 2 },
      { x: -22, y: -14, z: 8 + sin(t * TAU) * 3 },
      { x: -26, y: -24, z: 12.5 + sin(t * TAU - 0.6) * 4.2 },
      { x: -24, y: -35, z: 13.5 + sin(t * TAU - 1.2) * 5 },
      { x: -19.5, y: -43, z: 11 + sin(t * TAU - 1.8) * 5 },
    ];
    if (t > 0.86 && t < 0.93) p.eyeMode = "blink";
    return p;
  }

  if (clipId === "sit") {
    const s = evaluateClip("idle", t);
    s.tail = [
      { x: -13, y: -9.5, z: 2 },
      { x: -18, y: -6, z: 11 },
      { x: -10, y: -4, z: 17 },
      { x: 1, y: -3.5, z: 16 },
      { x: 10.5, y: -3.5, z: 10 + sin(t * TAU) * 2 },
    ];
    return s;
  }

  if (clipId === "walk") {
    const a = t * TAU;
    const bounce = Math.abs(sin(a)) * 2.0;
    const fl = sin(a);
    const fr = sin(a + Math.PI);
    const bl = sin(a + Math.PI * 0.55);
    const br = sin(a + Math.PI * 1.55);

    p.pelvis.y -= bounce * 0.65;
    p.spine.y -= bounce * 0.9;
    p.chest.y -= bounce * 0.75;
    p.head.y -= bounce * 0.55;
    p.head.x += cos(a) * 1.1;
    p.earL.y -= bounce * 0.55;
    p.earR.y -= bounce * 0.55;

    p.pawFL = { x: 11.5 + fl * 9.2, y: -2.6 - Math.max(0, cos(a)) * 5.8, z: -6.2 };
    p.pawFR = { x: 11.5 + fr * 9.2, y: -2.6 - Math.max(0, cos(a + Math.PI)) * 5.8, z: 6.2 };
    p.pawBL = { x: -14 + bl * 9.2, y: -2.6 - Math.max(0, cos(a + Math.PI * 0.55)) * 5.8, z: -6.4 };
    p.pawBR = { x: -14 + br * 9.2, y: -2.6 - Math.max(0, cos(a + Math.PI * 1.55)) * 5.8, z: 6.4 };
    p.tail = [
      { x: -17, y: -18 - bounce * 0.6, z: 1.5 },
      { x: -24.5, y: -24, z: 7 + sin(a) * 4 },
      { x: -28.5, y: -36, z: 11 + sin(a - 0.7) * 6.5 },
      { x: -26.5, y: -46, z: 12 + sin(a - 1.4) * 7.5 },
      { x: -21.5, y: -53, z: 10 + sin(a - 2.0) * 8 },
    ];
    return p;
  }

  if (clipId === "run") {
    const a = t * TAU;
    const stretch = sin(a);
    p.airLift = Math.max(0, sin(a + 0.5)) * 8.5;
    p.pelvis = { x: -14.5 - stretch * 3.5, y: -17 + stretch * 1.8, z: 0 };
    p.spine = { x: -1, y: -18 - stretch * 2.2, z: 0 };
    p.chest = { x: 11.5 + stretch * 3.5, y: -18.5 - stretch * 1.8, z: 0 };
    p.neck = { x: 15.5 + stretch * 3.5, y: -24 - stretch * 1.4, z: 0 };
    p.head = { x: 18.5 + stretch * 3.5, y: -30.5 - stretch * 1.1, z: 0 };
    p.earL = { x: 16 + stretch * 3, y: -53.5, z: -12 };
    p.earR = { x: 16 + stretch * 3, y: -53.5, z: 12 };

    const fSwing = sin(a);
    const bSwing = sin(a + Math.PI * 0.85);
    p.pawFL = { x: 13.5 + fSwing * 13.5, y: -4 - Math.max(0, fSwing) * 7.5, z: -6 };
    p.pawFR = { x: 11.5 + sin(a - 0.35) * 13.5, y: -4 - Math.max(0, sin(a - 0.35)) * 7.5, z: 6 };
    p.pawBL = { x: -14.5 + bSwing * 13.5, y: -4 - Math.max(0, -bSwing) * 7.5, z: -6 };
    p.pawBR = { x: -12.5 + sin(a + Math.PI * 0.85 - 0.35) * 13.5, y: -4 - Math.max(0, -sin(a + Math.PI * 0.85 - 0.35)) * 7.5, z: 6 };
    p.tail = [
      { x: -18 - stretch * 2.5, y: -17.5, z: 1 },
      { x: -28, y: -20.5 + sin(a) * 2.5, z: 5 + sin(a) * 3.5 },
      { x: -37.5, y: -23.5 + sin(a - 0.6) * 4.5, z: 8 + sin(a - 0.6) * 5.5 },
      { x: -44.5, y: -27 + sin(a - 1.2) * 5.5, z: 9 + sin(a - 1.2) * 6.5 },
      { x: -49.5, y: -31.5 + sin(a - 1.8) * 5.5, z: 8 + sin(a - 1.8) * 6.5 },
    ];
    return p;
  }

  if (clipId === "stretch") {
    const s = sin(t * Math.PI);
    p.pelvis = { x: -14.5, y: -17.5 - s * 10, z: 0 };
    p.spine = { x: -2, y: -17 - s * 1.5, z: 0 };
    p.chest = { x: 10.5 + s * 5, y: -17.5 + s * 8.5, z: 0 };
    p.neck = { x: 14.5 + s * 6, y: -22.5 + s * 10, z: 0 };
    p.head = { x: 17.5 + s * 6, y: -29 + s * 10.5, z: 0 };
    p.earL = { x: 15.5 + s * 5, y: -52 + s * 10.5, z: -12 };
    p.earR = { x: 15.5 + s * 5, y: -52 + s * 10.5, z: 12 };
    p.pawFL = { x: 13.5 + s * 16, y: -2.6, z: -6 };
    p.pawFR = { x: 13.5 + s * 16, y: -2.6, z: 6 };
    p.pawBL = { x: -14.5, y: -2.6, z: -6.4 };
    p.pawBR = { x: -14.5, y: -2.6, z: 6.4 };
    p.tail = [
      { x: -18.5, y: -18.5 - s * 10, z: 1 },
      { x: -22.5, y: -28.5 - s * 10, z: 5 + sin(t * TAU * 4) * s * 2.2 },
      { x: -23.5, y: -40 - s * 10, z: 8 + sin(t * TAU * 4 - 0.5) * s * 3.2 },
      { x: -21.5, y: -50 - s * 10, z: 9 + sin(t * TAU * 4 - 1.0) * s * 4 },
      { x: -17.5, y: -56 - s * 10, z: 7 + sin(t * TAU * 4 - 1.5) * s * 4.5 },
    ];
    p.eyeMode = s > 0.35 ? "happy" : "normal";
    return p;
  }

  if (clipId === "leftPaw" || clipId === "rightPaw" || clipId === "bothPaws") {
    const s = evaluateClip("idle", t);
    const swat = sin(t * Math.PI);
    const swipeOut = sin(t * TAU) * 3.5;
    if (clipId === "leftPaw" || clipId === "bothPaws") {
      s.pawFL = { x: 13 + swat * 19, y: -4 - swat * 24 + swipeOut, z: -7 - swat * 4 };
    }
    if (clipId === "rightPaw" || clipId === "bothPaws") {
      s.pawFR = { x: 13 + swat * 19, y: -4 - swat * 24 - swipeOut, z: 7 + swat * 4 };
    }
    s.chest.x += swat * 2.2;
    s.head.x += swat * 2.2;
    s.mouthMode = swat > 0.4 ? "smile" : "closed";
    return s;
  }

  if (clipId === "purrTurn") {
    const s = evaluateClip("idle", t);
    s.yawSpin = t * TAU;
    s.eyeMode = "happy";
    s.mouthMode = "smile";
    s.blush = true;
    s.airLift = Math.abs(sin(t * TAU * 2)) * 3.0;
    return s;
  }

  if (clipId === "loaf") {
    // 趴成圓鼓鼓貓咪吐司麵包：四肢全收進腹下，偶爾滿足瞇眼輕呼吸
    const br = sin(t * TAU) * 0.9;
    p.sitPlump = 1.35;
    p.pelvis = { x: -11, y: -11.5 + br * 0.35, z: 0 };
    p.spine = { x: -1, y: -14 + br * 0.5, z: 0 };
    p.chest = { x: 9, y: -13.5 + br * 0.5, z: 0 };
    p.neck = { x: 11.5, y: -19.5 + br * 0.45, z: 0 };
    p.head = { x: 13.5, y: -25 + br * 0.5, z: sin(t * TAU * 0.5) * 0.8 };
    p.earL = { x: 12.5, y: -48.5 + br * 0.5, z: -12 };
    p.earR = { x: 12.5, y: -48.5 + br * 0.5, z: 12 };
    p.shoulderFL = { x: 8, y: -9.5, z: -5 };
    p.shoulderFR = { x: 8, y: -9.5, z: 5 };
    p.pawFL = { x: 6.5, y: -2.4, z: -4.2 };
    p.pawFR = { x: 6.5, y: -2.4, z: 4.2 };
    p.hipBL = { x: -10, y: -9, z: -6.5 };
    p.hipBR = { x: -10, y: -9, z: 6.5 };
    p.pawBL = { x: -7, y: -2.4, z: -5.5 };
    p.pawBR = { x: -7, y: -2.4, z: 5.5 };
    p.tail = [
      { x: -15, y: -9.5, z: 2 },
      { x: -19, y: -6.5, z: 10.5 },
      { x: -10, y: -4.5, z: 16.5 },
      { x: 1, y: -4, z: 16 },
      { x: 9.5, y: -4, z: 10.5 + sin(t * TAU) * 1.4 },
    ];
    p.eyeMode = t > 0.18 && t < 0.82 ? "happy" : "blink";
    p.mouthMode = "smile";
    p.blush = true;
    return p;
  }

  if (clipId === "wash") {
    // 坐姿抬起右前爪反覆沾臉畫圓洗臉
    const s = evaluateClip("idle", t);
    const rub = sin(t * TAU * 2);
    const lift = 0.5 - 0.5 * cos(t * TAU);
    s.head.y += 2.2 * lift;
    s.head.z += 2.8 * lift + rub * 1.2;
    s.earL.y += 2.2 * lift;
    s.earR.y += 2.2 * lift;
    s.pawFR = {
      x: 13 + lift * 6.5 + rub * 2.2,
      y: -14 - lift * 16.5 + cos(t * TAU * 2) * 3.2,
      z: 6.5 - lift * 2.5,
    };
    s.eyeMode = "happy";
    s.mouthMode = "smile";
    s.blush = true;
    return s;
  }

  if (clipId === "yawn") {
    // 端坐仰頭打大哈欠，雙耳微向外壓平
    const s = evaluateClip("idle", t);
    const curve = t > 0.15 && t < 0.8 ? sin(((t - 0.15) / 0.65) * Math.PI) : 0;
    s.chest.y -= curve * 2.5;
    s.head.y -= curve * 4.2;
    s.head.x -= curve * 1.6;
    s.earL = { x: 6.5 - curve * 2, y: -57 + curve * 5.5, z: -12 - curve * 5 };
    s.earR = { x: 6.5 - curve * 2, y: -57 + curve * 5.5, z: 12 + curve * 5 };
    s.pawFL.x += curve * 4.5;
    s.pawFR.x += curve * 4.5;
    s.eyeMode = curve > 0.25 ? "happy" : t > 0.86 ? "blink" : "normal";
    s.mouthMode = curve > 0.2 ? "yawn" : "closed";
    s.jawOpen = curve * 0.82;
    return s;
  }

  if (clipId === "chaseTail") {
    // 開心原地打轉追自己的尾巴
    const a = t * TAU * 2;
    p.yawSpin = t * TAU * 2;
    p.airLift = Math.abs(sin(a * 2)) * 4.8;
    p.head = { x: 13.5, y: -30.5, z: 6.5 };
    p.earL = { x: 12, y: -53.5, z: -5 };
    p.earR = { x: 13, y: -53.5, z: 18 };
    p.pawFL = { x: 12 + sin(a) * 8, y: -3.5 - Math.max(0, cos(a)) * 6, z: -5.5 };
    p.pawFR = { x: 12 - sin(a) * 8, y: -3.5 - Math.max(0, -cos(a)) * 6, z: 6.5 };
    p.pawBL = { x: -13 - sin(a) * 7, y: -3.5, z: -6 };
    p.pawBR = { x: -13 + sin(a) * 7, y: -3.5, z: 6 };
    p.tail = [
      { x: -16, y: -17, z: 4 },
      { x: -19, y: -20, z: 15 },
      { x: -12, y: -26, z: 24 + sin(a) * 3 },
      { x: -2, y: -32, z: 25 + cos(a) * 3 },
      { x: 6, y: -34, z: 20 + sin(a) * 4 },
    ];
    p.eyeMode = "wide";
    p.mouthMode = "smile";
    return p;
  }

  if (clipId === "startled") {
    // 嚇一跳高高彈起、拱背炸尾＋驚訝大眼
    const hop = sin(t * Math.PI);
    p.airLift = hop * 34;
    p.pelvis = { x: -11, y: -19.5, z: 0 };
    p.spine = { x: -1, y: -29 - hop * 3, z: 0 };
    p.chest = { x: 9.5, y: -20.5, z: 0 };
    p.head = { x: 14.5, y: -32.5 - hop * 2, z: 0 };
    p.earL = { x: 12.5, y: -49, z: -21 };
    p.earR = { x: 12.5, y: -49, z: 21 };
    p.pawFL = { x: 13, y: -6 + hop * 5, z: -9.5 };
    p.pawFR = { x: 13, y: -6 + hop * 5, z: 9.5 };
    p.pawBL = { x: -14, y: -5 + hop * 5, z: -9.5 };
    p.pawBR = { x: -14, y: -5 + hop * 5, z: 9.5 };
    p.tail = [
      { x: -15, y: -21, z: 1 },
      { x: -21, y: -32, z: 4 },
      { x: -24, y: -45, z: 6 },
      { x: -23, y: -56, z: 5 },
      { x: -20, y: -64, z: 4 },
    ];
    p.tailPuff = 1;
    p.eyeMode = "wide";
    p.mouthMode = "gasp";
    return p;
  }

  if (clipId === "spinFall") {
    if (t < 0.55) {
      const k = t / 0.55;
      p.yawSpin = k * TAU * 2;
      p.airLift = sin(k * Math.PI) * 12;
      p.eyeMode = "dizzy";
      p.mouthMode = "gasp";
    } else {
      // 順勢可愛地往側面軟倒（~62°），不整個倒栽蔥插進地裡
      const k = (t - 0.55) / 0.45;
      p.bodyRoll = sin(Math.min(1, k * 1.5) * Math.PI * 0.5) * 1.08;
      p.eyeMode = "dizzy";
      p.mouthMode = "gasp";
      p.pawFL = { x: 15, y: -11, z: -10 };
      p.pawFR = { x: 15, y: -13, z: 8 };
      p.pawBL = { x: -13, y: -10, z: -10 };
      p.pawBR = { x: -13, y: -12, z: 8 };
    }
    return p;
  }

  if (clipId === "roll") {
    // 真正可愛的「翻肚打滾」：躺低左右搖擺搓背（±30°）、四隻小短腳朝天開心亂蹬、笑眼彎彎，絕不倒栽蔥！
    const rock = sin(t * TAU);
    const kick = sin(t * TAU * 2);
    p.sitPlump = 0.6;
    p.bodyRoll = rock * 0.52;
    p.pelvis = { x: -12, y: -11, z: rock * 2.5 };
    p.spine = { x: -1, y: -11.5, z: rock * 2 };
    p.chest = { x: 9.5, y: -13, z: rock * 1.5 };
    p.neck = { x: 12, y: -18, z: rock };
    p.head = { x: 14, y: -23.5, z: rock * 1.5 };
    p.earL = { x: 13, y: -46, z: -12.5 + rock * 2 };
    p.earR = { x: 13, y: -46, z: 12.5 + rock * 2 };
    // 四隻小貓爪抬離地面在胸前可愛交替踢空氣！
    p.pawFL = { x: 14 + kick * 3, y: -18 - Math.max(0, kick) * 5, z: -12 };
    p.pawFR = { x: 14 - kick * 3, y: -18 - Math.max(0, -kick) * 5, z: 12 };
    p.pawBL = { x: -13 - kick * 3, y: -16 - Math.max(0, -kick) * 4.5, z: -12 };
    p.pawBR = { x: -13 + kick * 3, y: -16 - Math.max(0, kick) * 4.5, z: 12 };
    p.tail = [
      { x: -16, y: -11, z: 3 },
      { x: -24, y: -14, z: 10 + rock * 5 },
      { x: -27, y: -22, z: 14 + rock * 6 },
      { x: -24, y: -30, z: 13 + rock * 7 },
      { x: -18, y: -35, z: 10 + rock * 6 },
    ];
    p.eyeMode = "happy";
    p.mouthMode = "smile";
    p.blush = true;
    return p;
  }

  if (clipId === "sleep") {
    const br = sin(t * TAU) * 1.05;
    p.sitPlump = 0.8;
    p.pelvis = { x: -9, y: -10.5 + br * 0.4, z: -3.5 };
    p.spine = { x: 0, y: -12 + br * 0.55, z: -5.5 };
    p.chest = { x: 9, y: -11 + br * 0.55, z: -1.5 };
    p.neck = { x: 11, y: -12.5 + br * 0.45, z: 3.5 };
    p.head = { x: 9.5, y: -15 + br * 0.45, z: 7.5 };
    p.earL = { x: 8.5, y: -37.5 + br * 0.45, z: -2 };
    p.earR = { x: 10.5, y: -37.5 + br * 0.45, z: 17 };
    p.pawFL = { x: 13, y: -2.6, z: 4 };
    p.pawFR = { x: 7, y: -2.6, z: 12 };
    p.pawBL = { x: -8, y: -2.6, z: 4 };
    p.pawBR = { x: -3, y: -2.6, z: 9.5 };
    p.tail = [
      { x: -13, y: -9.5, z: -1 },
      { x: -16, y: -6, z: 8.5 },
      { x: -7, y: -4, z: 15 },
      { x: 4, y: -4, z: 15 },
      { x: 12, y: -4, z: 11 },
    ];
    p.eyeMode = "sleep";
    return p;
  }

  if (clipId === "meow") {
    const s = evaluateClip("idle", t);
    const m = sin(t * Math.PI);
    s.head.y -= m * 2.8;
    s.earL.y -= m * 2.8;
    s.earR.y -= m * 2.8;
    s.mouthMode = m > 0.18 ? "meow" : "closed";
    s.jawOpen = m > 0.15 ? m * 0.52 : 0;
    s.eyeMode = m > 0.45 ? "happy" : "normal";
    return s;
  }

  if (clipId === "alarm") {
    const jit = sin(t * TAU * 3) * 1.3;
    p.pelvis = { x: -12, y: -20, z: 0 };
    p.spine = { x: -1, y: -29, z: 0 };
    p.chest = { x: 10, y: -20.5, z: 0 };
    p.neck = { x: 13, y: -25.5, z: 0 };
    p.head = { x: 15.5 + jit, y: -31, z: 0 };
    p.earL = { x: 13 + jit, y: -47, z: -22 };
    p.earR = { x: 13 + jit, y: -47, z: 22 };
    p.tail = [
      { x: -15, y: -21, z: 2 },
      { x: -20, y: -32, z: 6 + jit },
      { x: -22, y: -43, z: 8 - jit },
      { x: -21, y: -54, z: 9 + jit },
      { x: -18, y: -62, z: 7 - jit },
    ];
    p.tailPuff = 1;
    p.eyeMode = "wide";
    p.mouthMode = "gasp";
    p.airLift = Math.abs(sin(t * TAU * 2)) * 3.8;
    return p;
  }

  if (clipId === "pounce") {
    const arc = sin(t * Math.PI);
    p.airLift = 10 + arc * 14;
    p.pelvis = { x: -17.5, y: -17.5 + arc * 2.5, z: 0 };
    p.spine = { x: -1, y: -19, z: 0 };
    p.chest = { x: 14.5, y: -18 - arc * 1.8, z: 0 };
    p.neck = { x: 19, y: -23.5, z: 0 };
    p.head = { x: 22, y: -29, z: 0 };
    p.earL = { x: 18, y: -50.5, z: -13.5 };
    p.earR = { x: 18, y: -50.5, z: 13.5 };
    p.pawFL = { x: 30, y: -12, z: -8 };
    p.pawFR = { x: 30, y: -12, z: 8 };
    p.pawBL = { x: -28, y: -8, z: -7 };
    p.pawBR = { x: -28, y: -8, z: 7 };
    p.tail = [
      { x: -21.5, y: -18, z: 1 },
      { x: -30.5, y: -22, z: 4 },
      { x: -39.5, y: -25, z: 6 },
      { x: -46.5, y: -27, z: 5 },
      { x: -51.5, y: -28, z: 4 },
    ];
    p.tailPuff = 0.65;
    p.eyeMode = "fierce";
    p.mouthMode = "chomp";
    p.jawOpen = 0.72 + arc * 0.28;
    return p;
  }

  if (clipId === "chomp") {
    const bite = Math.abs(sin(t * TAU * 2));
    p.chest.x = 12.5;
    p.head = { x: 18 + bite * 2.2, y: -31 + bite * 2.0, z: 0 };
    // 雙耳對齊略後傾（側面看俐落不階梯交錯！）
    p.earL = { x: 15.5, y: -53.5, z: -12.5 };
    p.earR = { x: 15.5, y: -53.5, z: 12.5 };
    p.pawFL = { x: 17.5, y: -3.2, z: -7.5 };
    p.pawFR = { x: 17.5, y: -3.2, z: 7.5 };
    p.eyeMode = "fierce";
    p.mouthMode = "chomp";
    p.jawOpen = 0.35 + bite * 0.65; // 側面小精靈式張嘴大咬開合動畫！
    p.tailPuff = 0.45;
    return p;
  }

  if (clipId === "inspect") {
    const s = evaluateClip("idle", t);
    s.pawFL = { x: 14, y: -20.5 + sin(t * TAU) * 1.4, z: -4 };
    s.eyeMode = "glasses";
    s.showVisor = true;
    return s;
  }

  return p;
}
