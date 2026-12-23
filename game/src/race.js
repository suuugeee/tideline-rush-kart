import { CONTROL, LAPS_TO_WIN, ROAD_WIDTH, locationAt, pickupFractions, track, wrapDistance } from "./track.js";

export const ITEM_TYPES = [
  { name: "SUNSPARK", hint: "BURST OF COASTLINE SPEED", tint: "#ffc879", kind: "boost" },
  { name: "PEARL VEIL", hint: "A SOFT SHELL OF LIGHT", tint: "#89eaff", kind: "shield" },
  { name: "WAKE MINE", hint: "CATCH THE KART BEHIND", tint: "#ff7b68", kind: "mine" },
];

const driverLineup = [
  { id: "you", name: "NYX", color: "#78f1c5", trim: "#edfff3", lane: -25, progress: 0, player: true },
  { id: "mara", name: "MARA", color: "#ff795f", trim: "#ffcf9e", lane: 25, progress: -32 },
  { id: "sol", name: "SOL", color: "#ffcb70", trim: "#fff0b5", lane: -25, progress: -94 },
  { id: "ibo", name: "IBO", color: "#8ecbff", trim: "#e7f4ff", lane: 25, progress: -156 },
  { id: "cove", name: "COVE", color: "#d699ff", trim: "#f6ddff", lane: -25, progress: -218 },
  { id: "kai", name: "KAI", color: "#ff9f9f", trim: "#fff0ef", lane: 25, progress: -280 },
  { id: "tavi", name: "TAVI", color: "#9ee17e", trim: "#f1ffd8", lane: -25, progress: -342 },
  { id: "reef", name: "REEF", color: "#9cafff", trim: "#ebefff", lane: 25, progress: -404 },
];

function makePickups() {
  return pickupFractions.map((fraction, index) => ({
    id: "prism-" + index,
    distance: Math.round(track.length * fraction),
    lane: index % 2 === 0 ? 34 : -32,
    readyAt: 0,
    phase: index * 1.17,
  }));
}

export function createRace() {
  return {
    phase: "ready", elapsed: 0, raceTime: 0, countdown: 0, bestLap: null, lapStart: 0, lapTimes: [],
    karts: driverLineup.map((driver) => Object.assign({}, driver, { speed: 0, drift: 0, boost: 0, shield: 0, wobble: 0, previousProgress: driver.progress })),
    pickups: makePickups(), playerItem: null, itemsCollected: 0, itemsUsed: 0, sparks: [], itemEffects: [],
    lastLandmark: -1, eventText: "", eventTimer: 0, finishPlace: null, finishTime: 0, mouseDrive: false, cameraPunch: 0,
  };
}

export function playerKart(race) { return race.karts[0]; }
export function standings(race) { return [...race.karts].sort((a, b) => b.progress - a.progress); }
export function playerPlace(race) { return standings(race).findIndex((kart) => kart.player) + 1; }

export function beginCountdown(race) {
  if (race.phase !== "ready" && race.phase !== "finished") return false;
  if (race.phase === "finished") Object.assign(race, createRace());
  race.phase = "countdown";
  race.countdown = 3.15;
  race.elapsed = 0;
  race.eventText = "";
  return true;
}

export function useHeldItem(race) {
  if (race.phase !== "racing" || !race.playerItem) return null;
  const item = race.playerItem;
  const player = playerKart(race);
  if (item.kind === "boost") {
    player.boost = Math.max(player.boost, 2.35);
    const point = locationAt(player.progress, player.lane);
    race.itemEffects.push({ type: "burst", x: point.x, y: point.y, age: 0, color: item.tint });
    race.eventText = "SUNSPARK · SLINGSHOT";
  } else if (item.kind === "shield") {
    player.shield = 3.3;
    race.eventText = "PEARL VEIL · SEALED";
  } else {
    const target = standings(race).filter((kart) => !kart.player && kart.progress < player.progress + 140)[0] || race.karts[1];
    target.wobble = 1.7;
    target.progress -= 85;
    const point = locationAt(target.progress, target.lane);
    race.itemEffects.push({ type: "mine", x: point.x, y: point.y, age: 0, color: item.tint });
    race.eventText = "WAKE MINE · WASHED OUT";
  }
  race.eventTimer = 1.25;
  race.itemsUsed++;
  race.playerItem = null;
  race.cameraPunch = .22;
  return item;
}

function updatePlayer(race, input, dt) {
  const player = playerKart(race);
  const throttle = input.throttle || race.mouseDrive ? 1 : 0;
  const steering = Math.max(-1, Math.min(1, input.steer));
  const targetSpeed = throttle ? CONTROL.playerSpeed : 72;
  const acceleration = throttle ? CONTROL.acceleration : 220;
  player.speed += (targetSpeed - player.speed) * Math.min(1, acceleration / 180 * dt);
  if (input.brake) player.speed = Math.max(0, player.speed - CONTROL.braking * dt);
  const driftHeld = input.drift && player.speed > 110;
  if (driftHeld && Math.abs(steering) > .08) {
    player.drift = Math.min(1, player.drift + dt * (.34 + Math.abs(steering) * .48));
    if (Math.random() < dt * 23) {
      const point = locationAt(player.progress - 14, player.lane);
      race.sparks.push({ x: point.x + (Math.random() - .5) * 28, y: point.y + (Math.random() - .5) * 28, age: 0, life: .34 + Math.random() * .25, color: player.drift > .72 ? "#ffc879" : "#83f9d5", size: 2 + Math.random() * 4 });
    }
  }
  if (!driftHeld && player.drift > .12) {
    const charge = player.drift;
    player.boost = Math.max(player.boost, .52 + charge * 1.12);
    player.drift = 0;
    race.eventText = charge > .72 ? "PERFECT DRIFT · CLEAN AIR" : "DRIFT SNAP · EXTRA KICK";
    race.eventTimer = 1.3;
  } else if (!driftHeld) player.drift = Math.max(0, player.drift - dt * 1.8);
  if (player.boost > 0) {
    player.boost = Math.max(0, player.boost - dt);
    player.speed = Math.min(CONTROL.playerSpeed + 118, player.speed + dt * 235);
  }
  if (player.shield > 0) player.shield = Math.max(0, player.shield - dt);
  player.lane += steering * dt * (92 + player.speed * .16);
  player.lane *= Math.pow(.34, dt);
  player.lane = Math.max(-ROAD_WIDTH * .36, Math.min(ROAD_WIDTH * .36, player.lane));
  player.progress += player.speed * dt;
}

function updateRivals(race, dt) {
  for (const kart of race.karts) {
    if (kart.player) continue;
    const pace = CONTROL.aiSpeed + 6 * Math.sin(race.elapsed * .22 + kart.lane * .02) + (kart.id === "mara" ? 10 : 0);
    const surge = Math.sin(race.elapsed * .74 + kart.progress * .002) > .88 ? 31 : 0;
    kart.speed += (pace + surge - kart.speed) * Math.min(1, dt * 2.4);
    if (kart.wobble > 0) { kart.wobble = Math.max(0, kart.wobble - dt); kart.speed *= 1 - dt * .85; }
    kart.progress += kart.speed * dt;
    kart.lane += Math.sin(race.elapsed * .95 + kart.progress * .003) * dt * 17;
    kart.lane = Math.max(-ROAD_WIDTH * .33, Math.min(ROAD_WIDTH * .33, kart.lane));
  }
}

function updatePickups(race) {
  const player = playerKart(race);
  if (race.playerItem) return;
  for (const pickup of race.pickups) {
    if (race.elapsed < pickup.readyAt) continue;
    const ahead = wrapDistance(pickup.distance - wrapDistance(player.progress));
    const behind = wrapDistance(wrapDistance(player.progress) - pickup.distance);
    if (Math.min(ahead, behind) > 45 || Math.abs(player.lane - pickup.lane) > 84) continue;
    const item = ITEM_TYPES[race.itemsCollected % ITEM_TYPES.length];
    race.playerItem = item;
    race.itemsCollected++;
    pickup.readyAt = race.elapsed + 9.5;
    race.eventText = "PRISM CAUGHT · " + item.name;
    race.eventTimer = 1.4;
    race.cameraPunch = .15;
    const point = locationAt(pickup.distance, pickup.lane);
    race.itemEffects.push({ type: "pickup", x: point.x, y: point.y, age: 0, color: item.tint });
    break;
  }
}

function updateLapClock(race, player) {
  const previousLap = Math.floor(player.previousProgress / track.length);
  const nextLap = Math.floor(player.progress / track.length);
  if (nextLap <= previousLap) return;
  const lapTime = race.raceTime - race.lapStart;
  race.lapTimes.push(lapTime);
  if (race.bestLap === null || lapTime < race.bestLap) race.bestLap = lapTime;
  race.lapStart = race.raceTime;
  if (nextLap >= LAPS_TO_WIN) {
    race.phase = "finished";
    race.finishTime = race.raceTime;
    race.finishPlace = playerPlace(race);
    race.eventText = race.finishPlace === 1 ? "FIRST TO THE LIGHT" : "FINISH LINE";
    race.eventTimer = 4;
  } else {
    race.eventText = "LAP " + (nextLap + 1) + " · KEEP THE LINE";
    race.eventTimer = 1.7;
  }
}

function updateEffects(race, dt) {
  race.sparks.forEach((effect) => { effect.age += dt; });
  race.sparks = race.sparks.filter((effect) => effect.age < effect.life);
  race.itemEffects.forEach((effect) => { effect.age += dt; });
  race.itemEffects = race.itemEffects.filter((effect) => effect.age < 1.1);
  race.eventTimer = Math.max(0, race.eventTimer - dt);
  race.cameraPunch = Math.max(0, race.cameraPunch - dt);
}

export function updateRace(race, input, dt) {
  const step = Math.min(.04, Math.max(0, dt));
  if (race.phase === "ready" || race.phase === "finished") return;
  race.elapsed += step;
  if (race.phase === "countdown") {
    race.countdown -= step;
    if (race.countdown <= 0) {
      race.phase = "racing";
      race.raceTime = 0;
      race.lapStart = 0;
      race.eventText = "LIGHTS OUT · FIND THE CURRENT";
      race.eventTimer = 1.75;
    }
    updateEffects(race, step);
    return;
  }
  race.raceTime += step;
  const player = playerKart(race);
  player.previousProgress = player.progress;
  updatePlayer(race, input, step);
  updateRivals(race, step);
  updatePickups(race);
  updateLapClock(race, player);
  updateEffects(race, step);
}

export function displayLap(race) {
  return Math.min(LAPS_TO_WIN, Math.floor(playerKart(race).progress / track.length) + 1);
}
