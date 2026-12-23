// Web Audio 合成引擎声浪、漂移提示、棱晶拾取、道具发射、受击眩晕与冲线号角。

let audioCtx = null;
let engineOsc = null;
let engineGain = null;
let enabled = true;

function ensureContext() {
  if (audioCtx) return audioCtx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  engineOsc = audioCtx.createOscillator();
  engineOsc.type = "triangle";
  engineGain = audioCtx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc.start();
  return audioCtx;
}

export function enableSound() {
  if (!enabled) return;
  const ctx = ensureContext();
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
}

export function setSoundEnabled(next) {
  enabled = next;
  if (!enabled && engineGain && audioCtx) {
    engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04);
  }
}

export function updateEngine(speed, active, boosting) {
  if (!enabled || !audioCtx || audioCtx.state !== "running") return;
  const base = 58 + (speed / 2200) * 165 + (boosting ? 42 : 0);
  engineOsc.frequency.setTargetAtTime(base, audioCtx.currentTime, 0.06);
  const gain = active ? 0.016 + Math.min(1, speed / 2200) * 0.028 : 0;
  engineGain.gain.setTargetAtTime(gain, audioCtx.currentTime, 0.06);
}

function tone(freq, endFreq, duration, type = "sine", volume = 0.06, delay = 0) {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== "running") return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playEvent(name) {
  if (!enabled) return;
  if (name === "countdown") tone(440, 440, 0.14, "square", 0.03);
  else if (name === "go") { tone(660, 880, 0.24, "triangle", 0.06); }
  else if (name === "hop") tone(210, 320, 0.08, "triangle", 0.03);
  else if (name === "pickup") { tone(620, 930, 0.12, "sine", 0.06); tone(930, 1240, 0.18, "triangle", 0.05, 0.07); }
  else if (name === "boost") tone(140, 420, 0.34, "sawtooth", 0.045);
  else if (name === "shield") { tone(480, 740, 0.18, "sine", 0.05); tone(720, 1080, 0.22, "sine", 0.04, 0.08); }
  else if (name === "mine") tone(180, 90, 0.18, "square", 0.04);
  else if (name === "dart") tone(760, 260, 0.22, "sawtooth", 0.04);
  else if (name === "hit") tone(280, 72, 0.42, "sawtooth", 0.06);
  else if (name === "bump") tone(120, 68, 0.08, "triangle", 0.045);
  else if (name === "lap") { tone(523, 659, 0.16, "triangle", 0.06); tone(784, 987, 0.24, "sine", 0.06, 0.12); }
  else if (name === "finish") {
    tone(523, 523, 0.16, "triangle", 0.07, 0);
    tone(659, 659, 0.16, "triangle", 0.07, 0.14);
    tone(784, 784, 0.18, "triangle", 0.07, 0.28);
    tone(1046, 1046, 0.48, "sine", 0.08, 0.44);
  }
}
