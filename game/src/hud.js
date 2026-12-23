import { LAPS_TO_WIN, landmarkFractions, nearestLandmark, track } from "./track.js";
import { displayLap, playerPlace, standings } from "./race.js";
import { drawMiniMap } from "./draw.js";

const byId = (id) => document.getElementById(id);
const el = {
  status: byId("raceStatus"), lap: byId("lapCounter"), lapProgress: byId("lapProgress"),
  position: byId("positionCounter"), positionDelta: byId("positionDelta"), timer: byId("raceTimer"),
  bestLap: byId("bestLap"), raceProgress: byId("raceProgress"), speed: byId("speedValue"),
  speedArc: byId("speedArc"), powerBar: byId("powerBar"), powerLabel: byId("powerLabel"),
  itemCard: byId("itemCard"), itemName: byId("itemName"), itemHint: byId("itemHint"),
  itemCount: byId("itemCount"), itemArt: document.querySelector(".item-art"),
  driftCharge: byId("driftCharge"), driftLabel: byId("driftLabel"), readyCard: byId("readyCard"),
  countdownCard: byId("countdownCard"), countdownWord: byId("countdownWord"), finishCard: byId("finishCard"),
  finishTitle: byId("finishTitle"), finishMessage: byId("finishMessage"), finishPlace: byId("finishPlace"),
  finishTime: byId("finishTime"), miniMap: byId("miniMap"), courseNote: byId("courseNote"), toast: byId("toast"),
};

function formatTime(time, decimals = true) {
  const safe = Math.max(0, time);
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  const centiseconds = Math.floor((safe % 1) * 100);
  const base = String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  return decimals ? base + "<span>." + String(centiseconds).padStart(2, "0") + "</span>" : base;
}

function updateCourseNote(race) {
  const landmark = nearestLandmark(race.karts[0].progress);
  const index = landmarkFractions.indexOf(landmark);
  if (race.lastLandmark === index) return;
  race.lastLandmark = index;
  el.courseNote.querySelector(".note-index b").textContent = String(index + 1).padStart(2, "0");
  el.courseNote.querySelector("strong").textContent = landmark.name;
  el.courseNote.querySelector("span:last-child").textContent = landmark.note;
}

function updateItem(race) {
  const item = race.playerItem;
  if (item) {
    el.itemName.textContent = item.name;
    el.itemHint.textContent = item.hint;
    el.itemCard.classList.add("has-item");
    el.itemCard.classList.remove("no-item");
    el.itemArt.style.borderColor = item.tint;
  } else {
    el.itemName.textContent = "NO ITEM";
    el.itemHint.textContent = race.phase === "ready" ? "PRISMS WAIT ON THE COURSE" : "DRIVE THROUGH A PRISM";
    el.itemCard.classList.remove("has-item");
    el.itemCard.classList.add("no-item");
    el.itemArt.style.borderColor = "";
  }
  el.itemCount.textContent = String(race.itemsCollected).padStart(2, "0");
}

function updateFinishCard(race) {
  if (race.phase !== "finished") return;
  const won = race.finishPlace === 1;
  el.finishTitle.innerHTML = won ? "FIRST<br><span>TO THE LIGHT.</span>" : "STILL<br><span>ON THE TIDE.</span>";
  el.finishMessage.textContent = won ? "A clean run around the Lumen Loop." : "The coast is calling. Take another line.";
  el.finishPlace.innerHTML = String(race.finishPlace).padStart(2, "0") + " <i>/ 08</i>";
  el.finishTime.innerHTML = formatTime(race.finishTime);
}

export function bindHudActions(callbacks) {
  byId("startButton").addEventListener("click", callbacks.start);
  byId("restartButton").addEventListener("click", callbacks.restart);
  el.itemCard.addEventListener("click", callbacks.useItem);
  byId("soundButton").addEventListener("click", callbacks.toggleSound);
}

export function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => el.toast.classList.remove("show"), 1400);
}

export function updateHud(race, minimapContext, soundEnabled) {
  const player = race.karts[0];
  const place = playerPlace(race);
  const lap = displayLap(race);
  const lapDistance = ((player.progress % track.length) + track.length) % track.length;
  const progress = Math.max(0, player.progress) / (track.length * LAPS_TO_WIN) * 100;
  el.lap.innerHTML = String(lap).padStart(2, "0") + "<span> / 03</span>";
  el.lapProgress.style.width = Math.min(100, lapDistance / track.length * 100) + "%";
  el.position.innerHTML = "P<span>" + String(place).padStart(2, "0") + "</span>";
  el.positionDelta.textContent = race.phase === "ready" ? "POLE START" : place === 1 ? "CLEAN AIR" : (place - 1) + " KARTS AHEAD";
  el.timer.innerHTML = formatTime(race.raceTime);
  el.bestLap.textContent = race.bestLap === null ? "BEST —:——" : "BEST " + formatTime(race.bestLap, false);
  el.raceProgress.style.width = Math.min(100, progress) + "%";
  el.speed.textContent = String(Math.round(player.speed * .39)).padStart(3, "0");
  const speedFraction = Math.min(1, player.speed / (player.boost > 0 ? 460 : 360));
  el.speedArc.style.strokeDasharray = speedFraction * 247 + " 327";
  el.powerBar.style.width = speedFraction * 100 + "%";
  el.powerLabel.textContent = player.boost > 0 ? "BOOST" : player.speed > 230 ? "PUSH" : player.speed > 30 ? "ROLL" : "IDLE";
  el.driftCharge.style.width = player.drift * 100 + "%";
  el.driftLabel.textContent = player.drift > .72 ? "GOLD" : player.drift > .1 ? "HOLD" : "READY";
  updateItem(race);
  updateCourseNote(race);
  el.readyCard.classList.toggle("is-hidden", race.phase !== "ready");
  el.countdownCard.classList.toggle("is-hidden", race.phase !== "countdown");
  el.finishCard.classList.toggle("is-hidden", race.phase !== "finished");
  el.countdownWord.textContent = race.countdown > 0 ? String(Math.ceil(race.countdown)) : "GO!";
  el.status.textContent = race.phase === "ready" ? "GRID OPEN" : race.phase === "countdown" ? "LIGHTS ON" : race.phase === "finished" ? "CHECKERED FLAG" : "RACE LIVE";
  el.status.style.color = race.phase === "finished" ? "#ffc879" : race.phase === "racing" ? "#74f4c5" : "";
  updateFinishCard(race);
  drawMiniMap(minimapContext, race);
  byId("soundButton").innerHTML = "SOUND <b>" + (soundEnabled ? "ON" : "OFF") + "</b>";
  byId("soundButton").style.color = soundEnabled ? "" : "#ff9b86";
}
