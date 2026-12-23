// 道具拾取、翻盘权重发放、海浪地雷、追踪激流镖与单次旋转受击判定。

import { ITEMS, PHYSICS, rollItemForPlace } from "./constants.js";
import { playerPlace, pushAudio, showBanner, spawnBurst, standings, triggerSpinOut } from "./physics.js";
import { track, wrapZ } from "./track.js";

export function createItemState() {
  return { hazards: [], projectiles: [] };
}

function forwardDistance(fromZ, toZ) {
  return wrapZ(toZ - fromZ);
}

function nearestDistance(aZ, bZ) {
  const diff = Math.abs(wrapZ(aZ - bZ + track.length / 2) - track.length / 2);
  return diff;
}

export function useKartItem(race, kart) {
  if (race.phase !== "racing" || !kart.heldItem) return null;
  const item = kart.heldItem;
  kart.heldItem = null;
  kart.itemUses++;

  if (item.kind === "boost") {
    kart.boostTimer = Math.max(kart.boostTimer, 2.2);
    kart.boostPower = Math.max(kart.boostPower, PHYSICS.boostBonus);
    spawnBurst(race, kart.x, kart.z - 60, item.tint, 14, 1.05);
    if (kart.player) {
      race.cameraShake = 0.22;
      showBanner(race, "SUNSPARK!", "MAX COASTAL BOOST", "gold", 1.25);
      pushAudio(race, "boost");
    }
  } else if (item.kind === "surge") {
    kart.boostTimer = Math.max(kart.boostTimer, 2.9);
    kart.boostPower = Math.max(kart.boostPower, PHYSICS.surgeBonus);
    kart.shieldTimer = Math.max(kart.shieldTimer, 3.6);
    spawnBurst(race, kart.x, kart.z, item.tint, 18, 1.2);
    if (kart.player) {
      race.cameraShake = 0.26;
      showBanner(race, "TIDAL SURGE!", "BOOST + SHIELD ACTIVE", "mint", 1.45);
      pushAudio(race, "boost");
    }
  } else if (item.kind === "shield") {
    kart.shieldTimer = Math.max(kart.shieldTimer, 4.5);
    spawnBurst(race, kart.x, kart.z, item.tint, 12, 0.95);
    if (kart.player) {
      showBanner(race, "PEARL VEIL!", "PROTECTED FROM HITS", "cyan", 1.25);
      pushAudio(race, "shield");
    }
  } else if (item.kind === "mine") {
    race.hazards.push({
      id: `mine-${race.elapsed.toFixed(2)}-${kart.id}`,
      ownerId: kart.id,
      x: kart.x,
      z: wrapZ(kart.z - 250),
      age: 0,
      life: 24,
      armDelay: 0.45,
      tint: item.tint,
    });
    if (kart.player) {
      showBanner(race, "WAKE MINE SET!", "GUARD YOUR LINE", "coral", 1.05);
      pushAudio(race, "mine");
    }
  } else if (item.kind === "dart") {
    const order = standings(race);
    const idx = order.findIndex((entry) => entry.id === kart.id);
    const target = idx > 0 ? order[idx - 1] : null;
    race.projectiles.push({
      id: `dart-${race.elapsed.toFixed(2)}-${kart.id}`,
      ownerId: kart.id,
      targetId: target ? target.id : null,
      x: kart.x,
      z: wrapZ(kart.z + 210),
      speed: kart.speed + 1280,
      age: 0,
      life: 6.5,
      tint: item.tint,
    });
    spawnBurst(race, kart.x, kart.z + 180, item.tint, 10, 0.8);
    if (kart.player) {
      race.cameraShake = 0.14;
      showBanner(race, "RIPTIDE DART!", target ? `LOCKED ON ${target.name}` : "FIRED FORWARD", "coral", 1.25);
      pushAudio(race, "dart");
    }
  }
  return item;
}

export function useHeldItem(race) {
  return useKartItem(race, race.karts[0]);
}

function updatePrismPickups(race) {
  const order = standings(race);
  for (const kart of race.karts) {
    if (kart.heldItem || kart.spinTimer > 0) continue;
    for (const prism of race.prisms) {
      if (race.elapsed < prism.readyAt) continue;
      if (nearestDistance(kart.z, prism.z) > 220) continue;
      if (Math.abs(kart.x - prism.lane) > 0.36) continue;
      const place = order.findIndex((k) => k.id === kart.id) + 1;
      const item = kart.player && kart.itemsCollected === 0 ? ITEMS.sunspark : rollItemForPlace(place);
      kart.heldItem = item;
      kart.itemsCollected++;
      prism.readyAt = race.elapsed + 5.5;
      spawnBurst(race, prism.lane, prism.z, item.tint, 12, 0.9);
      if (kart.player) {
        race.cameraShake = 0.08;
        showBanner(race, `PRISM · ${item.name}`, item.hint, "cyan", 1.15);
        pushAudio(race, "pickup");
      }
      break;
    }
  }
}

function updateHazards(race, dt) {
  for (let i = race.hazards.length - 1; i >= 0; i--) {
    const mine = race.hazards[i];
    mine.age += dt;
    if (mine.age >= mine.life) {
      race.hazards.splice(i, 1);
      continue;
    }
    let exploded = false;
    for (const kart of race.karts) {
      if (mine.age < mine.armDelay && kart.id === mine.ownerId) continue;
      if (nearestDistance(kart.z, mine.z) < 175 && Math.abs(kart.x - mine.x) < 0.32) {
        triggerSpinOut(race, kart, "WAKE MINE HIT!");
        exploded = true;
        break;
      }
    }
    if (exploded) race.hazards.splice(i, 1);
  }
}

function updateProjectiles(race, dt) {
  for (let i = race.projectiles.length - 1; i >= 0; i--) {
    const dart = race.projectiles[i];
    dart.age += dt;
    if (dart.age >= dart.life) {
      race.projectiles.splice(i, 1);
      continue;
    }
    const target = dart.targetId ? race.karts.find((k) => k.id === dart.targetId) : null;
    if (target) {
      const gap = forwardDistance(dart.z, target.z);
      if (gap < 9000) {
        dart.x += (target.x - dart.x) * Math.min(1, dt * 4.5);
      }
    }
    dart.z = wrapZ(dart.z + dart.speed * dt);
    if (Math.random() < dt * 36) {
      race.particles.push({
        kind: "spark",
        x: dart.x + (Math.random() - 0.5) * 0.08,
        y: 80 + Math.random() * 25,
        z: wrapZ(dart.z - 60),
        vx: (Math.random() - 0.5) * 0.25,
        vy: 60 + Math.random() * 80,
        vz: -80,
        age: 0,
        life: 0.26,
        color: Math.random() < 0.5 ? "#ff9b5e" : "#70f2ff",
        size: 7,
      });
    }
    let hit = false;
    for (const kart of race.karts) {
      if (dart.age < 0.3 && kart.id === dart.ownerId) continue;
      if (nearestDistance(kart.z, dart.z) < 235 && Math.abs(kart.x - dart.x) < 0.34) {
        triggerSpinOut(race, kart, "RIPTIDE HIT!");
        hit = true;
        break;
      }
    }
    if (hit) race.projectiles.splice(i, 1);
  }
}

export function updateItems(race, dt) {
  updatePrismPickups(race);
  updateHazards(race, dt);
  updateProjectiles(race, dt);
}

export function getPlayerRankText(race) {
  return `P${String(playerPlace(race)).padStart(2, "0")}`;
}
