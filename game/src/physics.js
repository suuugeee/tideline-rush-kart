// 赛车物理、漂移三段蓄力、近道判定、轮胎印、碰撞与圈数计时。

import { DRIVER_LINEUP, PHYSICS, TRACK_CONFIG } from "./constants.js";
import { clearTrackEffects, isOnShortcut, segmentAt, track, wrapZ } from "./track.js";
import { updateItems } from "./items.js";
import { updateRivals } from "./ai.js";

function makeKart(driver) {
  const startZ = track.length - 420 - driver.gridRow * 460;
  return {
    id: driver.id,
    name: driver.name,
    number: driver.number,
    color: driver.color,
    shade: driver.shade,
    trim: driver.trim,
    helmet: driver.helmet,
    visor: driver.visor,
    player: Boolean(driver.player),
    x: driver.gridOffset,
    z: startZ,
    totalProgress: -420 - driver.gridRow * 460,
    prevProgress: -420 - driver.gridRow * 460,
    speed: 0,
    steerInput: 0,
    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    driftTier: 0,
    driftAngle: 0,
    hopY: 0,
    hopVel: 0,
    boostTimer: 0,
    boostPower: 0,
    shieldTimer: 0,
    spinTimer: 0,
    spinAngle: 0,
    bumpCooldown: 0,
    onShortcut: false,
    offRoad: false,
    heldItem: null,
    itemUses: 0,
    itemsCollected: 0,
    aiSkill: 0.84 + Math.random() * 0.11,
    aiLaneTarget: driver.gridOffset,
    aiDecisionTimer: 0.5 + Math.random() * 1.4,
    aiWantsShortcut: Math.random() < 0.35,
  };
}

export function createRace() {
  clearTrackEffects();
  return {
    phase: "ready",
    elapsed: 0,
    raceTime: 0,
    countdown: 0,
    lastCountdownBeep: 4,
    karts: DRIVER_LINEUP.map(makeKart),
    prisms: track.prisms.map((p) => ({ ...p, readyAt: 0 })),
    hazards: [],
    projectiles: [],
    particles: [],
    confetti: [],
    bestLap: null,
    lapStart: 0,
    lapTimes: [],
    lastLandmark: -1,
    bannerText: "",
    bannerSub: "",
    bannerTimer: 0,
    bannerTone: "mint",
    cameraShake: 0,
    finishPlace: null,
    finishTime: 0,
    audioQueue: [],
    shortcutCount: 0,
    maxSpeedKmh: 0,
  };
}

export function playerKart(race) {
  return race.karts[0];
}

export function standings(race) {
  return [...race.karts].sort((a, b) => b.totalProgress - a.totalProgress);
}

export function playerPlace(race) {
  return standings(race).findIndex((kart) => kart.player) + 1;
}

export function displayLap(race) {
  const player = playerKart(race);
  return Math.min(TRACK_CONFIG.lapsToWin, Math.max(1, Math.floor(player.totalProgress / track.length) + 1));
}

export function pushAudio(race, name) {
  if (race.audioQueue.length < 8) race.audioQueue.push(name);
}

export function showBanner(race, text, sub = "", tone = "mint", duration = 1.4) {
  race.bannerText = text;
  race.bannerSub = sub;
  race.bannerTone = tone;
  race.bannerTimer = duration;
}

export function beginCountdown(race) {
  if (race.phase !== "ready" && race.phase !== "finished") return false;
  if (race.phase === "finished") {
    const fresh = createRace();
    Object.assign(race, fresh);
  }
  race.phase = "countdown";
  race.countdown = 3.0;
  race.lastCountdownBeep = 4;
  race.elapsed = 0;
  pushAudio(race, "countdown");
  return true;
}

export function triggerSpinOut(race, kart, sourceText = "") {
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    spawnBurst(race, kart.x, kart.z, "#6ceeff", 14, 1.0);
    if (kart.player) {
      showBanner(race, "PEARL VEIL BLOCKED!", "HIT ABSORBED", "cyan", 1.25);
      race.cameraShake = 0.14;
    }
    pushAudio(race, "shield");
    return false;
  }
  // 正在旋转时避免连续叠加，确保单次受击只完整旋转一次。
  if (kart.spinTimer > 0.1) return false;
  kart.spinTimer = PHYSICS.spinDuration;
  kart.spinAngle = 0;
  kart.drifting = false;
  kart.driftCharge = 0;
  kart.driftTier = 0;
  kart.boostTimer = 0;
  kart.hopVel = 240;
  kart.speed *= 0.42;
  spawnBurst(race, kart.x, kart.z, "#ff7b61", 16, 1.15);
  if (kart.player) {
    race.cameraShake = 0.32;
    showBanner(race, sourceText || "WASHED OUT!", "SPIN RECOVERY", "coral", 1.2);
  }
  pushAudio(race, "hit");
  return true;
}

export function spawnBurst(race, x, z, color, count = 10, scale = 1) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = (0.35 + Math.random() * 0.8) * scale;
    race.particles.push({
      kind: "spark",
      x,
      y: 90 + Math.random() * 55,
      z,
      vx: Math.cos(angle) * speed * 1.1,
      vy: 120 + Math.random() * 240,
      vz: Math.sin(angle) * speed * 180,
      age: 0,
      life: 0.42 + Math.random() * 0.36,
      color,
      size: 6 + Math.random() * 8,
    });
  }
}

function addSkidMark(seg, x, color) {
  if (seg.skids.length >= 6) seg.skids.shift();
  seg.skids.push({ x, color, life: 1 });
}

function spawnDriftSpark(race, kart, side) {
  const tierColor = kart.driftTier >= 3 ? "#ff5c8f" : kart.driftTier === 2 ? "#ffd258" : "#6bf7ff";
  race.particles.push({
    kind: "drift",
    x: kart.x + side * 0.14 + (Math.random() - 0.5) * 0.08,
    y: 44 + Math.random() * 35,
    z: kart.z - 55,
    vx: side * (0.45 + Math.random() * 0.65),
    vy: 150 + Math.random() * 190,
    vz: -180 - Math.random() * 220,
    age: 0,
    life: 0.25 + Math.random() * 0.2,
    color: tierColor,
    size: 5 + kart.driftTier * 2.5,
  });
}

function updateKartMotion(race, kart, input, dt) {
  const seg = segmentAt(kart.z);
  const shortcut = isOnShortcut(seg, kart.x);
  if (shortcut && !kart.onShortcut && kart.player) {
    race.shortcutCount++;
    showBanner(race, "MOON POOL SHORTCUT!", "SECRET SANDBAR LINE", "gold", 1.35);
    pushAudio(race, "boost");
  }
  kart.onShortcut = shortcut;
  kart.offRoad = !shortcut && Math.abs(kart.x) > TRACK_CONFIG.roadEdge;

  if (kart.bumpCooldown > 0) kart.bumpCooldown = Math.max(0, kart.bumpCooldown - dt);
  if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
  if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);

  if (kart.hopY > 0 || kart.hopVel > 0) {
    kart.hopY += kart.hopVel * dt;
    kart.hopVel -= 980 * dt;
    if (kart.hopY <= 0) {
      kart.hopY = 0;
      kart.hopVel = 0;
    }
  }

  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    const done = 1 - kart.spinTimer / PHYSICS.spinDuration;
    kart.spinAngle = done * Math.PI * 2;
    kart.speed = Math.max(0, kart.speed - 900 * dt);
    const dz = kart.speed * dt;
    kart.z = wrapZ(kart.z + dz);
    kart.totalProgress += dz;
    return;
  }
  kart.spinAngle = 0;

  const steer = Math.max(-1, Math.min(1, input.steer));
  kart.steerInput = steer;

  const wantsDrift = input.drift && kart.speed > 560 && !kart.offRoad;
  if (wantsDrift && !kart.drifting && Math.abs(steer) > 0.1) {
    kart.drifting = true;
    kart.driftDir = Math.sign(steer);
    kart.driftCharge = 0;
    kart.driftTier = 0;
    kart.hopVel = 190;
    if (kart.player) pushAudio(race, "hop");
  }

  if (kart.drifting) {
    if (!wantsDrift) {
      if (kart.driftTier > 0) {
        const bonus = PHYSICS.miniTurboBonus[kart.driftTier];
        const duration = PHYSICS.miniTurboDuration[kart.driftTier];
        kart.boostTimer = Math.max(kart.boostTimer, duration);
        kart.boostPower = Math.max(kart.boostPower, bonus);
        spawnBurst(race, kart.x, kart.z - 60, kart.driftTier >= 3 ? "#ff5c8f" : kart.driftTier === 2 ? "#ffd258" : "#6bf7ff", 9 + kart.driftTier * 3, 0.9);
        if (kart.player) {
          const labels = ["", "MINI-TURBO!", "SUPER DRIFT!", "ULTRA TIDAL BOOST!"];
          showBanner(race, labels[kart.driftTier], "CLEAN EXIT", kart.driftTier >= 2 ? "gold" : "cyan", 1.1);
          race.cameraShake = 0.08 + kart.driftTier * 0.05;
          pushAudio(race, "boost");
        }
      }
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftTier = 0;
    } else {
      const tighten = steer * kart.driftDir > 0 ? 1.25 : 0.58;
      kart.driftCharge = Math.min(1.8, kart.driftCharge + dt * tighten);
      kart.driftTier = kart.driftCharge >= 1.25 ? 3 : kart.driftCharge >= 0.72 ? 2 : kart.driftCharge >= 0.30 ? 1 : 0;
      if (Math.random() < dt * 28) {
        spawnDriftSpark(race, kart, -kart.driftDir);
        spawnDriftSpark(race, kart, kart.driftDir);
      }
      addSkidMark(seg, kart.x - 0.14, kart.driftTier >= 3 ? "rgba(255,92,143,0.45)" : "rgba(10,18,28,0.46)");
      addSkidMark(seg, kart.x + 0.14, kart.driftTier >= 3 ? "rgba(255,92,143,0.45)" : "rgba(10,18,28,0.46)");
    }
  }

  const targetDriftAngle = kart.drifting ? kart.driftDir * (0.28 + Math.abs(steer) * 0.14) : steer * 0.12;
  kart.driftAngle += (targetDriftAngle - kart.driftAngle) * Math.min(1, dt * 11);

  const bonusSpeed = kart.boostTimer > 0 ? kart.boostPower : 0;
  let cap = (kart.player ? PHYSICS.maxSpeed : PHYSICS.maxSpeed * kart.aiSkill) + bonusSpeed;
  if (kart.onShortcut) cap = PHYSICS.shortcutMax + bonusSpeed * 0.9;
  else if (kart.offRoad && kart.boostTimer <= 0) cap = PHYSICS.offRoadMax;

  if (input.throttle) {
    const accelRate = kart.boostTimer > 0 ? PHYSICS.accel * 1.9 : PHYSICS.accel;
    kart.speed += accelRate * dt;
  } else if (input.brake) {
    kart.speed -= PHYSICS.braking * dt;
  } else {
    kart.speed -= PHYSICS.coastDecel * dt;
  }

  if (kart.offRoad && kart.boostTimer <= 0 && kart.speed > PHYSICS.offRoadMax) {
    kart.speed -= PHYSICS.offRoadDecel * dt;
  }
  kart.speed = Math.max(0, Math.min(cap, kart.speed));

  const speedRatio = Math.min(1, kart.speed / PHYSICS.maxSpeed);
  let steerRate = PHYSICS.steerSpeed * (0.42 + speedRatio * 0.65);
  if (kart.drifting) {
    const bias = kart.driftDir * 0.62 + steer * 0.72;
    kart.x += bias * steerRate * PHYSICS.driftGrip * dt;
  } else {
    kart.x += steer * steerRate * dt;
  }

  // 弯道离心力将未漂移的赛车推向外侧，近道内侧不再受强离心力影响。
  const curvePull = kart.onShortcut ? 0.14 : 1;
  kart.x -= seg.curve * speedRatio * speedRatio * PHYSICS.centrifugal * curvePull * dt;

  // 在秘密近道段允许向左侧沙洲切入，否则限制在海岸护栏内。
  const minX = seg.hasShortcut ? -2.2 : -1.55;
  const maxX = 1.55;
  if (kart.x < minX) {
    kart.x = minX;
    kart.speed *= 0.96;
  } else if (kart.x > maxX) {
    kart.x = maxX;
    kart.speed *= 0.96;
  }

  // 加速带判定。
  if (seg.boost && Math.abs(kart.x - seg.boost.lane) < seg.boost.width) {
    if (kart.boostTimer < 0.75) {
      kart.boostTimer = Math.max(kart.boostTimer, 1.05);
      kart.boostPower = Math.max(kart.boostPower, PHYSICS.boostBonus);
      spawnBurst(race, kart.x, kart.z - 50, "#6cf8d8", 12, 1.0);
      if (kart.player) {
        race.cameraShake = 0.16;
        showBanner(race, "CURRENT BOOST!", "RIDE THE LINE", "mint", 1.0);
        pushAudio(race, "boost");
      }
    }
  }

  if (kart.onShortcut && Math.random() < dt * 20) {
    race.particles.push({
      kind: "spray",
      x: kart.x + (Math.random() - 0.5) * 0.28,
      y: 26,
      z: kart.z - 45,
      vx: (Math.random() - 0.5) * 0.4,
      vy: 140 + Math.random() * 120,
      vz: -100,
      age: 0,
      life: 0.35,
      color: "#8ff9ff",
      size: 7 + Math.random() * 6,
    });
  }

  const dz = kart.speed * dt;
  kart.prevProgress = kart.totalProgress;
  kart.z = wrapZ(kart.z + dz);
  kart.totalProgress += dz;

  if (kart.player) {
    const kmh = Math.round(kart.speed * 0.132);
    if (kmh > race.maxSpeedKmh) race.maxSpeedKmh = kmh;
  }
}

function resolveKartCollisions(race) {
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i];
      const b = race.karts[j];
      const dz = Math.abs(wrapZ(a.z - b.z + track.length / 2) - track.length / 2);
      if (dz > 220) continue;
      const dx = a.x - b.x;
      if (Math.abs(dx) > 0.34) continue;
      const pushDir = dx >= 0 ? 1 : -1;
      const overlap = (0.34 - Math.abs(dx)) * 0.55;
      a.x += pushDir * overlap;
      b.x -= pushDir * overlap;
      if (a.bumpCooldown <= 0 || b.bumpCooldown <= 0) {
        a.bumpCooldown = PHYSICS.bumpCooldown;
        b.bumpCooldown = PHYSICS.bumpCooldown;
        spawnBurst(race, (a.x + b.x) * 0.5, a.z, "#ffe4a8", 5, 0.55);
        if (a.player || b.player) {
          race.cameraShake = Math.max(race.cameraShake, 0.08);
          pushAudio(race, "bump");
        }
      }
    }
  }
}

function spawnFinishConfetti(race, kart) {
  const colors = ["#38f2be", "#ffc86b", "#ff705d", "#6ceeff", "#ffffff", "#cf7eff"];
  for (let i = 0; i < 64; i++) {
    race.confetti.push({
      x: kart.x + (Math.random() - 0.5) * 1.9,
      y: 260 + Math.random() * 520,
      z: kart.z + 200 + Math.random() * 1400,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -60 - Math.random() * 140,
      vz: (Math.random() - 0.5) * 200,
      color: colors[i % colors.length],
      spin: Math.random() * Math.PI * 2,
      size: 10 + Math.random() * 12,
    });
  }
}

function updateLapClock(race) {
  const player = playerKart(race);
  const prevLap = Math.floor(player.prevProgress / track.length);
  const nextLap = Math.floor(player.totalProgress / track.length);
  if (nextLap <= prevLap || nextLap <= 0) return;

  const lapDuration = race.raceTime - race.lapStart;
  race.lapTimes.push(lapDuration);
  if (race.bestLap === null || lapDuration < race.bestLap) race.bestLap = lapDuration;
  race.lapStart = race.raceTime;

  if (nextLap >= TRACK_CONFIG.lapsToWin) {
    race.phase = "finished";
    race.finishTime = race.raceTime;
    race.finishPlace = playerPlace(race);
    spawnFinishConfetti(race, player);
    showBanner(
      race,
      race.finishPlace === 1 ? "FIRST TO THE LIGHT!" : `FINISHED P${String(race.finishPlace).padStart(2, "0")}`,
      `TOTAL ${race.finishTime.toFixed(2)}s`,
      "gold",
      4.5
    );
    pushAudio(race, "finish");
  } else if (nextLap === TRACK_CONFIG.lapsToWin - 1) {
    showBanner(race, "FINAL LAP!", "PUSH TO THE ARCH", "gold", 1.85);
    pushAudio(race, "lap");
  } else {
    showBanner(race, `LAP ${nextLap + 1} / ${TRACK_CONFIG.lapsToWin}`, `LAST LAP ${lapDuration.toFixed(2)}s`, "mint", 1.65);
    pushAudio(race, "lap");
  }
}

function updateParticles(race, dt) {
  for (let i = race.particles.length - 1; i >= 0; i--) {
    const p = race.particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      race.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y = Math.max(8, p.y + p.vy * dt);
    p.vy -= 520 * dt;
    p.z = wrapZ(p.z + p.vz * dt);
  }
  for (let i = race.confetti.length - 1; i >= 0; i--) {
    const c = race.confetti[i];
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.z = wrapZ(c.z + c.vz * dt);
    c.spin += dt * 4.5;
    if (c.y < 10) c.y = 700 + Math.random() * 200;
  }
}

export function updateRace(race, input, dt) {
  const step = Math.min(0.04, Math.max(0, dt));
  race.elapsed += step;
  race.cameraShake = Math.max(0, race.cameraShake - step * 1.4);
  race.bannerTimer = Math.max(0, race.bannerTimer - step);

  if (race.phase === "ready") {
    return;
  }

  if (race.phase === "countdown") {
    race.countdown -= step;
    const countNum = Math.ceil(race.countdown);
    if (countNum < race.lastCountdownBeep && countNum >= 1) {
      race.lastCountdownBeep = countNum;
      pushAudio(race, "countdown");
    }
    if (race.countdown <= 0) {
      race.phase = "racing";
      race.raceTime = 0;
      race.lapStart = 0;
      showBanner(race, "GO!", "CHASE THE GLOW", "mint", 1.25);
      pushAudio(race, "go");
    }
    return;
  }

  if (race.phase === "finished") {
    // 冲线后让主角和对手继续慢速滑过拱门并伴随彩带庆祝。
    for (const kart of race.karts) {
      const target = kart.player ? 520 : 460;
      kart.speed += (target - kart.speed) * Math.min(1, step * 1.8);
      kart.x += (kart.player ? 0 : Math.sin(race.elapsed + kart.number.charCodeAt(0)) * 0.15) * step;
      kart.z = wrapZ(kart.z + kart.speed * step);
      kart.boostTimer = Math.max(0, kart.boostTimer - step);
    }
    updateParticles(race, step);
    return;
  }

  race.raceTime += step;
  updateKartMotion(race, playerKart(race), input, step);
  updateRivals(race, step, (rival, rivalInput) => updateKartMotion(race, rival, rivalInput, step));
  resolveKartCollisions(race);
  updateItems(race, step);
  updateLapClock(race);
  updateParticles(race, step);
}

