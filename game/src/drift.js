// 处理起漂、三段蓄力、火花和漂移结束时的 mini-turbo。
import { PHYSICS } from "./constants.js";
import { segmentAt } from "./track.js";
import { pushAudio, showBanner, spawnBurst } from "./race-effects.js";

function addSkidMark(segment, lane, color) {
  if (segment.skids.length >= 6) segment.skids.shift();
  segment.skids.push({ x: lane, color, life: 1 });
}

function spawnDriftSpark(race, kart, side) {
  const sparkColor = kart.driftTier >= 3 ? "#b86cff" : kart.driftTier === 2 ? "#ff9f43" : "#61e9ff";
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
    color: sparkColor,
    size: 5 + kart.driftTier * 2.5,
  });
}

export function updateDrift(race, kart, input, dt) {
  const wantsDrift = input.drift && kart.speed > 560 && !kart.offRoad;
  const segment = segmentAt(kart.z);

  if (wantsDrift && !kart.drifting && Math.abs(input.steer) > 0.1) {
    kart.drifting = true;
    kart.driftDir = Math.sign(input.steer);
    kart.driftCharge = 0;
    kart.driftTier = 0;
    kart.hopVel = 190;
    if (kart.player) pushAudio(race, "hop");
  }

  if (!kart.drifting) return;
  if (!wantsDrift) {
    if (kart.driftTier > 0) {
      const bonus = PHYSICS.miniTurboBonus[kart.driftTier];
      const duration = PHYSICS.miniTurboDuration[kart.driftTier];
      kart.boostTimer = Math.max(kart.boostTimer, duration);
      kart.boostPower = Math.max(kart.boostPower, bonus);
      const color = kart.driftTier >= 3 ? "#b86cff" : kart.driftTier === 2 ? "#ff9f43" : "#61e9ff";
      spawnBurst(race, kart.x, kart.z - 60, color, 9 + kart.driftTier * 3, 0.9);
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
    return;
  }

  const tighten = input.steer * kart.driftDir > 0 ? 1.25 : 0.58;
  kart.driftCharge = Math.min(1.8, kart.driftCharge + dt * tighten);
  kart.driftTier = kart.driftCharge >= 1.25 ? 3 : kart.driftCharge >= 0.72 ? 2 : kart.driftCharge >= 0.30 ? 1 : 0;
  if (Math.random() < dt * 28) {
    spawnDriftSpark(race, kart, -kart.driftDir);
    spawnDriftSpark(race, kart, kart.driftDir);
  }
  const skidColor = kart.driftTier >= 3 ? "rgba(184,108,255,0.62)" : kart.driftTier === 2 ? "rgba(255,159,67,0.58)" : "rgba(10,18,28,0.46)";
  addSkidMark(segment, kart.x - 0.14, skidColor);
  addSkidMark(segment, kart.x + 0.14, skidColor);
}
