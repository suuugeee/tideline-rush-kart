// AI 对手行车线、避障、近道决策、橡皮筋节奏与道具使用。

import { useKartItem } from "./items.js";
import { segmentAt, track, wrapZ } from "./track.js";

function findNearbyHazard(race, kart) {
  for (const mine of race.hazards) {
    const ahead = wrapZ(mine.z - kart.z);
    if (ahead > 120 && ahead < 1650 && Math.abs(mine.x - kart.x) < 0.45) {
      return mine;
    }
  }
  return null;
}

export function updateRivals(race, dt, stepKart) {
  const player = race.karts[0];
  for (const kart of race.karts) {
    if (kart.player) continue;

    const seg = segmentAt(kart.z);
    kart.aiDecisionTimer -= dt;
    if (kart.aiDecisionTimer <= 0) {
      kart.aiDecisionTimer = 0.7 + Math.random() * 1.1;
      if (seg.hasShortcut && kart.aiWantsShortcut) {
        kart.aiLaneTarget = -1.5;
      } else {
        // 尽量朝弯道内侧切线行驶，并小幅分散车阵。
        const apexBias = seg.curve > 0.7 ? 0.42 : seg.curve < -0.7 ? -0.42 : 0;
        kart.aiLaneTarget = Math.max(-0.78, Math.min(0.78, apexBias + (Math.random() - 0.5) * 0.7));
      }
    }

    let desiredX = seg.hasShortcut && kart.aiWantsShortcut ? -1.5 : kart.aiLaneTarget;
    const hazard = findNearbyHazard(race, kart);
    if (hazard) {
      desiredX = hazard.x >= 0 ? -0.62 : 0.62;
    }

    const diff = desiredX - kart.x;
    const steer = Math.max(-1, Math.min(1, diff * 2.5));
    const shouldDrift = Math.abs(seg.curve) > 2.3 && Math.abs(steer) > 0.45 && kart.speed > 1050;

    // 橡皮筋保持适度紧张感，让稳健走线与善用道具的玩家能真实冲刺夺冠。
    const gap = player.totalProgress - kart.totalProgress;
    const paceBoost = gap > 2800 ? 1.04 : gap < -2000 ? 0.88 : 0.94;
    const originalSkill = kart.aiSkill;
    kart.aiSkill = Math.min(1.06, Math.max(0.82, originalSkill * paceBoost));

    stepKart(kart, { throttle: true, brake: false, steer, drift: shouldDrift }, dt);
    kart.aiSkill = originalSkill;

    if (kart.heldItem && race.elapsed > 3 && Math.random() < dt * 0.55) {
      useKartItem(race, kart);
    }
  }
}
