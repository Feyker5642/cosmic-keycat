// KeyCat 零外部音檔程序化 Web Audio 擬音器（預設靜音，使用者點擊開啟後才初始化 AudioContext）。
// 由 main.js 依互動狀態呼叫（警戒提醒、咬碎金鑰、摸頭打呼、拍毛線球、確認去敏）。
// 所有音色皆用短包絡低通濾波塑造溫潤手感，避免刺耳蜂鳴。

let ctx = null;
let enabled = false;

function ensureCtx() {
  if (!enabled || typeof window === "undefined") return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!ctx) ctx = new AudioCtor();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  if (enabled) ensureCtx();
  return enabled;
}

export function isSoundEnabled() {
  return enabled;
}

let masterVolume = 0.65;

export function setMasterVolume(v) {
  masterVolume = Math.max(0.05, Math.min(1, Number(v) || 0.65));
  return masterVolume;
}

export function playMeow(volumeRatio = masterVolume) {
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime;
  const v = Math.max(0.08, Math.min(1, volumeRatio));
  const baseFreq = 460 + v * 320;
  const osc = ac.createOscillator();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(baseFreq * 0.92, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, now + 0.08);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.76, now + 0.27);
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(baseFreq * 1.8, now);
  filter.Q.value = 1.6;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.06 + v * 0.14, now + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(filter).connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.3);
}

export function playFoley(kind) {
  const ac = ensureCtx();
  if (!ac) return;
  const now = ac.currentTime;

  if (kind === "alarm") {
    // 兩聲短促機警「喵！喵！」
    [0, 0.11].forEach((offset, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(i === 0 ? 640 : 780, now + offset);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 960 : 580, now + offset + 0.08);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.11, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.095);
    });
  } else if (kind === "chomp") {
    // 短噪訊低通塑形出「喀嚓！」咬碎晶片感
    const len = Math.floor(ac.sampleRate * 0.14);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.value = 1.4;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(now);
  } else if (kind === "purr") {
    const osc = ac.createOscillator();
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, now);
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(0.035, now);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    lfo.connect(lfoGain).connect(gain.gain);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.44);
    lfo.stop(now + 0.44);
  } else if (kind === "boop" || kind === "swipe") {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(kind === "boop" ? 390 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(kind === "boop" ? 620 : 280, now + 0.09);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (kind === "approve") {
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.08, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.16);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.18);
    });
  }
}
