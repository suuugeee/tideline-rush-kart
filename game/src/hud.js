// 更新四角紧凑 HUD、道具图标 SVG、小地图与标题/冲线轻量横幅。

import { TRACK_CONFIG } from "./constants.js";
import { displayLap, playerKart, playerPlace } from "./physics.js";
import { landmarkAt, track } from "./track.js";
import { drawMiniMap } from "./renderer.js";
import { getBestSectorTimes, getRacePaceSummary, getSectorSplitReadout } from "./race-telemetry.js";

const byId = (id) => document.getElementById(id);

const el = {
  status: byId("raceStatus"),
  lap: byId("lapCounter"),
  lapProgress: byId("lapProgress"),
  splitLabel: byId("splitLabel"),
  splitValue: byId("splitValue"),
  position: byId("positionCounter"),
  positionSuffix: byId("positionSuffix"),
  timer: byId("raceTimer"),
  bestLap: byId("bestLap"),
  landmark: byId("landmarkName"),
  speed: byId("speedValue"),
  speedArc: byId("speedArc"),
  driftFill: byId("driftFill"),
  driftLabel: byId("driftLabel"),
  itemCard: byId("itemCard"),
  itemIcon: byId("itemIcon"),
  itemName: byId("itemName"),
  itemHint: byId("itemHint"),
  readyBanner: byId("readyBanner"),
  countdownCard: byId("countdownCard"),
  countdownWord: byId("countdownWord"),
  finishBanner: byId("finishBanner"),
  finishTitle: byId("finishTitle"),
  finishSplitSummary: byId("finishSplitSummary"),
  finishPlace: byId("finishPlace"),
  finishTime: byId("finishTime"),
  finishBest: byId("finishBest"),
  soundButton: byId("soundButton"),
  toast: byId("toast"),
};

const ITEM_SVGS = {
  none: `<svg viewBox="0 0 40 40"><polygon points="20,4 34,20 20,36 6,20" fill="none" stroke="rgba(162,216,214,0.45)" stroke-width="2" stroke-dasharray="3 3"/><text x="20" y="25" text-anchor="middle" fill="rgba(162,216,214,0.55)" font-size="14" font-weight="900">?</text></svg>`,
  boost: `<svg viewBox="0 0 40 40"><polygon points="20,4 33,21 23,21 27,36 9,18 19,18" fill="#ffc86b" stroke="#fff4cf" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  shield: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="rgba(108,238,255,0.28)" stroke="#6ceeff" stroke-width="2.5"/><path d="M13 15a9 9 0 0 1 11-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
  mine: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="8" fill="#ff705d" stroke="#ffe082" stroke-width="2"/><path d="M20 5v6M20 29v6M5 20h6M29 20h6M9 9l4 4M27 27l4 4M31 9l-4 4M13 27l-4 4" stroke="#ffe082" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  dart: `<svg viewBox="0 0 40 40"><polygon points="20,4 32,31 20,25 8,31" fill="#ff8f5c" stroke="#d9fbff" stroke-width="1.8" stroke-linejoin="round"/><circle cx="20" cy="18" r="3" fill="#fff"/></svg>`,
  surge: `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(102,255,208,0.2)" stroke="#66ffd0" stroke-width="2"/><polygon points="20,7 30,21 22,21 25,33 11,19 19,19" fill="#ffd470" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
};

function formatClock(seconds) {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.floor((safe % 1) * 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export function bindHudActions(callbacks) {
  byId("startButton").addEventListener("click", callbacks.start);
  byId("restartButton").addEventListener("click", callbacks.restart);
  el.itemCard.addEventListener("click", callbacks.useItem);
  el.soundButton.addEventListener("click", callbacks.toggleSound);
}

export function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => el.toast.classList.remove("show"), 1350);
}

export function updateHud(race, minimapCtx, soundEnabled) {
  const player = playerKart(race);
  const place = playerPlace(race);
  const lap = displayLap(race);
  const totalLen = Math.max(1, race.karts.length);
  const lm = race.phase === "ready" || race.phase === "countdown" ? { name: "TIDE GATE" } : landmarkAt(player.z);

  el.lap.innerHTML = `${String(lap).padStart(2, "0")}<span> / ${String(TRACK_CONFIG.lapsToWin).padStart(2, "0")}</span>`;
  el.lapProgress.style.width = `${Math.min(100, Math.max(0, (player.totalProgress % track.length) / track.length) * 100)}%`;
  const split = getSectorSplitReadout(race);
  el.splitLabel.textContent = split.label;
  el.splitValue.textContent = split.value;
  el.splitValue.dataset.tone = split.tone;
  el.position.textContent = String(place);
  el.positionSuffix.textContent = `/ ${totalLen}`;
  el.timer.textContent = formatClock(race.raceTime);
  el.bestLap.textContent = race.bestLap === null ? "BEST --:--.--" : `BEST ${formatClock(race.bestLap)}`;
  el.landmark.textContent = lm.name;

  const kmh = race.phase === "finished" ? 0 : Math.round(player.speed * 0.132);
  el.speed.textContent = String(kmh).padStart(3, "0");
  const speedFrac = Math.min(1, kmh / 285);
  el.speedArc.style.strokeDasharray = `${(speedFrac * 247).toFixed(1)} 327`;
  el.speedArc.style.stroke = player.boostTimer > 0 ? "#ffd166" : "#38f2be";

  const driftPct = Math.min(100, (player.driftCharge / 1.35) * 100);
  el.driftFill.style.width = `${driftPct}%`;
  const driftColors = ["#526f7a", "#6bf7ff", "#ffd258", "#ff5c8f"];
  el.driftFill.style.background = driftColors[player.driftTier] || driftColors[0];
  el.driftLabel.textContent = player.driftTier === 3 ? "ULTRA" : player.driftTier === 2 ? "GOLD" : player.driftTier === 1 ? "BLUE" : "DRIFT";

  const item = race.karts[0].heldItem;
  if (item) {
    el.itemCard.classList.add("has-item");
    el.itemCard.classList.remove("no-item");
    el.itemIcon.innerHTML = ITEM_SVGS[item.kind] || ITEM_SVGS.none;
    el.itemName.textContent = item.name;
    el.itemHint.textContent = item.hint;
    el.itemCard.style.borderColor = item.tint;
  } else {
    el.itemCard.classList.remove("has-item");
    el.itemCard.classList.add("no-item");
    el.itemIcon.innerHTML = ITEM_SVGS.none;
    el.itemName.textContent = "PRISM SLOT";
    el.itemHint.textContent = race.phase === "ready" ? "AHEAD ON TRACK" : "HIT A PRISM";
    el.itemCard.style.borderColor = "";
  }

  el.readyBanner.classList.toggle("is-hidden", race.phase !== "ready");
  el.countdownCard.classList.toggle("is-hidden", race.phase !== "countdown");
  el.finishBanner.classList.toggle("is-hidden", race.phase !== "finished");

  if (race.phase === "countdown") {
    el.countdownWord.textContent = race.countdown > 0 ? String(Math.ceil(race.countdown)) : "GO!";
  }
  if (race.phase === "finished") {
    const won = race.finishPlace === 1;
    const pace = getRacePaceSummary(race);
    const recordedSectors = getBestSectorTimes(race).filter((split) => split.recorded);
    el.finishTitle.textContent = won ? "1ST / FINISH" : `FINISHED P${race.finishPlace}`;
    el.finishSplitSummary.textContent = `${pace.bestSectors}/${pace.sectors} SECTOR PB`;
    el.finishSplitSummary.title = recordedSectors.map((split) => `S${split.sector} ${split.text}`).join(" · ");
    el.finishPlace.textContent = `${String(race.finishPlace).padStart(2, "0")} / ${String(totalLen).padStart(2, "0")}`;
    el.finishTime.textContent = formatClock(race.finishTime);
    el.finishBest.textContent = race.bestLap ? formatClock(race.bestLap) : "--:--.--";
  }

  el.status.textContent = race.phase === "ready" ? "GRID OPEN" : race.phase === "countdown" ? "LIGHTS ON" : race.phase === "finished" ? "CHECKERED FLAG" : "RACE LIVE";
  el.soundButton.innerHTML = `SFX <b>${soundEnabled ? "ON" : "OFF"}</b>`;
  drawMiniMap(minimapCtx, race);
}
