// 集中处理横幅、音效队列与短时粒子爆发。

export function pushAudio(race, name) {
  if (race.audioQueue.length < 8) race.audioQueue.push(name);
}

export function showBanner(race, text, sub = "", tone = "mint", duration = 1.4) {
  race.bannerText = text;
  race.bannerSub = sub;
  race.bannerTone = tone;
  race.bannerTimer = duration;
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
