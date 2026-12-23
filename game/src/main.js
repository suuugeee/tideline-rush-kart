import { renderGame } from "./draw.js";
import { bindHudActions, showToast, updateHud } from "./hud.js";
import { beginCountdown, createRace, playerKart, updateRace, useHeldItem } from "./race.js";
import { enableSound, playEvent, setSoundEnabled, updateEngine } from "./sound.js";

const canvas = document.getElementById("track");
const context = canvas.getContext("2d", { alpha: false });
const miniMap = document.getElementById("miniMap").getContext("2d");
const input = { throttle: false, brake: false, steer: 0, drift: false };
let race = createRace();
let previousFrame = performance.now();
let hudClock = 0;
let soundEnabled = true;
let pointerActive = false;
let pointerAnchor = 0;
let displayWidth = 0;
let displayHeight = 0;
let lastEventText = "";

const keyMap = new Map([
  ["ArrowUp", "throttle"], ["KeyW", "throttle"], ["ArrowDown", "brake"], ["KeyS", "brake"],
  ["ArrowLeft", "left"], ["KeyA", "left"], ["ArrowRight", "right"], ["KeyD", "right"], ["Space", "drift"],
]);

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  displayWidth = window.innerWidth;
  displayHeight = window.innerHeight;
  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function activateItem() {
  enableSound();
  const item = useHeldItem(race);
  if (!item) {
    showToast(race.phase === "ready" ? "THE PRISMS ARE ON THE COURSE" : "NO PICKUP IN HAND");
    return;
  }
  playEvent(item.kind === "boost" || item.kind === "shield" ? "boost" : "pickup");
}

function startRace() {
  enableSound();
  if (beginCountdown(race)) {
    playEvent("countdown");
    showToast("THREE LIGHTS · ONE COAST");
  }
}

function restartRace() {
  race = createRace();
  startRace();
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  setSoundEnabled(soundEnabled);
  if (soundEnabled) { enableSound(); playEvent("pickup"); }
}

bindHudActions({ start: startRace, restart: restartRace, useItem: activateItem, toggleSound });
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

window.addEventListener("keydown", (event) => {
  const action = keyMap.get(event.code);
  if (action) {
    event.preventDefault();
    enableSound();
    if (action === "left" || action === "right") input.steer = action === "left" ? -1 : 1;
    else input[action] = true;
  }
  if (event.code === "KeyX") activateItem();
  if (event.code === "Enter" && race.phase === "ready") startRace();
  if (event.code === "KeyR" && race.phase === "finished") restartRace();
});

window.addEventListener("keyup", (event) => {
  const action = keyMap.get(event.code);
  if (action === "left" && input.steer < 0) input.steer = 0;
  if (action === "right" && input.steer > 0) input.steer = 0;
  if (action && action !== "left" && action !== "right") input[action] = false;
});

canvas.addEventListener("pointerdown", (event) => {
  if (race.phase === "ready") {
    startRace();
    return;
  }
  if (race.phase === "finished") { restartRace(); return; }
  pointerActive = true;
  pointerAnchor = event.clientX;
  input.throttle = true;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!pointerActive) return;
  const delta = (event.clientX - pointerAnchor) / Math.max(110, displayWidth * .22);
  input.steer = Math.max(-1, Math.min(1, delta));
});

canvas.addEventListener("pointerup", (event) => {
  pointerActive = false;
  input.throttle = false;
  input.steer = 0;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
});

canvas.addEventListener("pointercancel", () => {
  pointerActive = false;
  input.throttle = false;
  input.steer = 0;
});

function announceEvent() {
  if (!race.eventText || race.eventText === lastEventText) return;
  lastEventText = race.eventText;
  if (race.eventText.startsWith("PRISM")) playEvent("pickup");
  else if (race.eventText.startsWith("FIRST")) playEvent("finish");
}

function frame(now) {
  const delta = Math.min(.04, (now - previousFrame) / 1000);
  previousFrame = now;
  updateRace(race, input, delta);
  renderGame(context, race, displayWidth, displayHeight, now / 1000);
  hudClock += delta;
  if (hudClock > .08) {
    updateHud(race, miniMap, soundEnabled);
    hudClock = 0;
  }
  announceEvent();
  updateEngine(playerKart(race).speed, race.phase === "racing");
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
