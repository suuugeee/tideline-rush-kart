// 游戏主循环、键盘与鼠标拖拽操作绑定、音效队列消费与自适应画布。

import { createCamera, updateCamera } from "./camera.js";
import { bindHudActions, showToast, updateHud } from "./hud.js";
import { useHeldItem } from "./items.js";
import { beginCountdown, createRace, playerKart, updateRace } from "./physics.js";
import { renderGame } from "./renderer.js";
import { enableSound, playEvent, setSoundEnabled, updateEngine } from "./sound.js";

const canvas = document.getElementById("track");
const ctx = canvas.getContext("2d", { alpha: false });
const miniMapCtx = document.getElementById("miniMap").getContext("2d");

const input = { throttle: false, brake: false, steer: 0, drift: false };
const heldKeys = new Set();
let race = createRace();
let camera = createCamera();
let soundEnabled = true;
let pointerActive = false;
let pointerAnchorX = 0;
let displayWidth = 1280;
let displayHeight = 800;
let lastFrame = performance.now();
let hudAccum = 0;

function syncKeyInput() {
  const left = heldKeys.has("ArrowLeft") || heldKeys.has("KeyA");
  const right = heldKeys.has("ArrowRight") || heldKeys.has("KeyD");
  if (!pointerActive) {
    input.throttle = heldKeys.has("ArrowUp") || heldKeys.has("KeyW");
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
  }
  input.brake = heldKeys.has("ArrowDown") || heldKeys.has("KeyS");
  input.drift = heldKeys.has("Space") || heldKeys.has("ShiftLeft") || heldKeys.has("ShiftRight");
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  displayWidth = window.innerWidth;
  displayHeight = window.innerHeight;
  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function startRace() {
  enableSound();
  if (beginCountdown(race)) {
    showToast("LIGHTS ON · FULL THROTTLE");
  }
}

function restartRace() {
  enableSound();
  race = createRace();
  camera = createCamera();
  beginCountdown(race);
  showToast("NEW HEAT · LUMEN LOOP");
}

function activateItem() {
  enableSound();
  const used = useHeldItem(race);
  if (!used) {
    showToast(race.phase === "ready" ? "GRAB A PRISM ON THE COURSE" : "NO ITEM HELD");
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  setSoundEnabled(soundEnabled);
  if (soundEnabled) {
    enableSound();
    playEvent("pickup");
  }
}

bindHudActions({ start: startRace, restart: restartRace, useItem: activateItem, toggleSound });
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  enableSound();
  heldKeys.add(event.code);
  syncKeyInput();
  if (event.code === "KeyX" || event.code === "KeyE") activateItem();
  if (event.code === "Enter" && race.phase === "ready") startRace();
  if (event.code === "KeyR" && race.phase === "finished") restartRace();
});

window.addEventListener("keyup", (event) => {
  heldKeys.delete(event.code);
  syncKeyInput();
});

window.addEventListener("blur", () => {
  heldKeys.clear();
  pointerActive = false;
  syncKeyInput();
});

canvas.addEventListener("pointerdown", (event) => {
  enableSound();
  if (race.phase === "ready") { startRace(); return; }
  if (race.phase === "finished") { restartRace(); return; }
  pointerActive = true;
  pointerAnchorX = event.clientX;
  input.throttle = true;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!pointerActive) return;
  const delta = (event.clientX - pointerAnchorX) / Math.max(100, displayWidth * 0.2);
  input.steer = Math.max(-1, Math.min(1, delta));
});

canvas.addEventListener("pointerup", (event) => {
  pointerActive = false;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  syncKeyInput();
});

canvas.addEventListener("pointercancel", () => {
  pointerActive = false;
  syncKeyInput();
});

function drainAudio() {
  while (race.audioQueue.length > 0) {
    playEvent(race.audioQueue.shift());
  }
}

function frame(now) {
  const dt = Math.min(0.04, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  updateRace(race, input, dt);
  updateCamera(camera, race, dt);
  renderGame(ctx, race, camera, displayWidth, displayHeight, now / 1000);
  drainAudio();

  hudAccum += dt;
  if (hudAccum >= 0.05) {
    updateHud(race, miniMapCtx, soundEnabled);
    hudAccum = 0;
  }

  const player = playerKart(race);
  updateEngine(player.speed, race.phase === "racing", player.boostTimer > 0);
  requestAnimationFrame(frame);
}

updateCamera(camera, race, 0.016);
updateHud(race, miniMapCtx, soundEnabled);
requestAnimationFrame(frame);
