let context = null;
let engineTone = null;
let engineGain = null;
let enabled = true;

function getContext() {
  if (context) return context;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  context = new AudioContext();
  engineTone = context.createOscillator();
  engineTone.type = "triangle";
  engineGain = context.createGain();
  engineGain.gain.value = 0;
  engineTone.connect(engineGain);
  engineGain.connect(context.destination);
  engineTone.start();
  return context;
}

export function enableSound() {
  if (!enabled) return;
  const audio = getContext();
  if (audio && audio.state === "suspended") audio.resume();
}

export function setSoundEnabled(value) {
  enabled = value;
  if (!enabled && engineGain && context) engineGain.gain.setTargetAtTime(0, context.currentTime, .05);
}

export function updateEngine(speed, active) {
  if (!enabled || !context) return;
  const audio = context;
  if (!audio || audio.state !== "running") return;
  engineTone.frequency.setTargetAtTime(54 + speed * .57, audio.currentTime, .08);
  engineGain.gain.setTargetAtTime(active ? .018 + Math.min(speed / 450, 1) * .034 : 0, audio.currentTime, .08);
}

export function playTone(frequency, duration = .15, shape = "sine", volume = .065) {
  if (!enabled) return;
  const audio = getContext();
  if (!audio) return;
  if (audio.state === "suspended") audio.resume();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(42, frequency * .68), audio.currentTime + duration);
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

export function playEvent(name) {
  if (!enabled) return;
  if (name === "pickup") {
    playTone(690, .16, "sine", .08);
    setTimeout(() => playTone(1030, .2, "triangle", .045), 70);
  } else if (name === "boost") playTone(150, .36, "sawtooth", .045);
  else if (name === "finish") {
    playTone(520, .32, "triangle", .08);
    setTimeout(() => playTone(780, .42, "sine", .065), 130);
  } else if (name === "countdown") playTone(440, .11, "square", .025);
}
