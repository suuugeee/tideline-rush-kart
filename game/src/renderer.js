// 负责透视投影、遮挡排序和赛道总览图。
import { PALETTE, TRACK_CONFIG } from "./constants.js";
import { playerKart } from "./physics.js";
import { segmentAt, track, wrapZ } from "./track.js";
import { projectPoint, lerpProj, TAU } from "./render-primitives.js";
import { drawSky, drawRoadGround, drawRoadSegment, drawProp } from "./scene-renderer.js";
import { drawPrism, drawMine, drawDart } from "./item-renderer.js";
import { drawKartSprite } from "./kart-renderer.js";
import { drawSpeedLines } from "./vfx-renderer.js";

export function renderGame(ctx, race, camera, width, height, time) {
  const baseSeg = segmentAt(camera.z);
  const basePercent = (wrapZ(camera.z) - baseSeg.p1.z) / track.segLen;
  const camDepth = 1 / Math.tan((camera.fov * 0.5 * Math.PI) / 180);
  const horizonY = Math.round(height * 0.45);

  ctx.save();
  // 仅在有漂移倾斜时略微放大防止旋转露出画布黑边。
  if (camera.tilt !== 0 || camera.shakeX !== 0 || camera.shakeY !== 0) {
    ctx.translate(width * 0.5 + camera.shakeX, height * 0.5 + camera.shakeY);
    if (camera.tilt !== 0) {
      ctx.rotate(camera.tilt);
      ctx.scale(1.05, 1.05);
    }
    ctx.translate(-width * 0.5, -height * 0.5);
  }

  const scrollX = baseSeg.index * 0.055;
  drawSky(ctx, width, height, horizonY, time, scrollX);

  // 先正向投影所有可见路面分段并记录透视状态，供随后画家算法绘制路边景物与车辆。
  const drawn = [];
  let x = 0;
  let dx = -(baseSeg.curve * basePercent);
  let maxY = height;

  for (let n = 0; n < TRACK_CONFIG.drawDistance; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.count];
    const looped = seg.index < baseSeg.index;
    const camZ = camera.z - (looped ? track.length : 0);

    const p1 = projectPoint(camera.x * TRACK_CONFIG.roadWidth - x, seg.p1.y, seg.p1.z, 0, camera.y, camZ, camDepth, width, height, TRACK_CONFIG.roadWidth);
    const p2 = projectPoint(camera.x * TRACK_CONFIG.roadWidth - x - dx, seg.p2.y, seg.p2.z, 0, camera.y, camZ, camDepth, width, height, TRACK_CONFIG.roadWidth);

    x += dx;
    dx += seg.curve;

    if (!p1 || !p2) continue;
    seg._clip = maxY;
    seg._p1 = p1;
    seg._p2 = p2;
    drawn.push(seg);

    seg._visible = p2.y < maxY && p2.y < p1.y;
    if (seg._visible) maxY = p2.y;
  }

  // 先铺一整块连续沥青底面，遮住透视分段边缘的背景漏色，再绘制路肩和纹理。
  const visibleRoad = drawn.filter((seg) => seg._visible);
  if (visibleRoad.length > 0) {
    for (const seg of visibleRoad) drawRoadGround(ctx, seg, seg._p1, seg._p2, width, time);
    const first = visibleRoad[0]._p1;
    ctx.beginPath();
    ctx.moveTo(first.x - first.w, first.y);
    for (const seg of visibleRoad) ctx.lineTo(seg._p2.x - seg._p2.w, seg._p2.y);
    for (let i = visibleRoad.length - 1; i >= 0; i--) {
      const p2 = visibleRoad[i]._p2;
      ctx.lineTo(p2.x + p2.w, p2.y);
    }
    ctx.lineTo(first.x + first.w, first.y);
    ctx.closePath();
    ctx.fillStyle = PALETTE.asphaltA;
    ctx.fill();
    for (const seg of visibleRoad) drawRoadSegment(ctx, seg, seg._p1, seg._p2, width, time);
  }

  // 把道具、地雷、飞镖、赛车和粒子按所在分段索引归桶。
  const prismsBySeg = new Map();
  const kartsBySeg = new Map();
  const minesBySeg = new Map();
  const dartsBySeg = new Map();
  const particlesBySeg = new Map();

  const bucket = (map, idx, item) => {
    let list = map.get(idx);
    if (!list) { list = []; map.set(idx, list); }
    list.push(item);
  };

  for (const prism of race.prisms) {
    if (race.elapsed < prism.readyAt) continue;
    bucket(prismsBySeg, segmentAt(prism.z).index, prism);
  }
  for (const kart of race.karts) bucket(kartsBySeg, segmentAt(kart.z).index, kart);
  for (const mine of race.hazards) bucket(minesBySeg, segmentAt(mine.z).index, mine);
  for (const dart of race.projectiles) bucket(dartsBySeg, segmentAt(dart.z).index, dart);
  for (const part of race.particles) bucket(particlesBySeg, segmentAt(part.z).index, part);

  // 由远到近逐层绘制所有立体景物、道具、赛车和粒子。
  for (let i = drawn.length - 1; i >= 0; i--) {
    const seg = drawn[i];
    const proj = seg._p1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-160, -90, width + 320, Math.min(height + 90, seg._clip + 92));
    ctx.clip();

    for (const prop of seg.props) {
      drawProp(ctx, prop, proj, time, race);
    }
    const prisms = prismsBySeg.get(seg.index);
    if (prisms) {
      for (const prism of prisms) {
        const t = (wrapZ(prism.z) - seg.p1.z) / track.segLen;
        drawPrism(ctx, lerpProj(seg._p1, seg._p2, t), prism.lane, time, prism.phase, prism.itemId);
      }
    }
    const mines = minesBySeg.get(seg.index);
    if (mines) {
      for (const mine of mines) {
        const t = (wrapZ(mine.z) - seg.p1.z) / track.segLen;
        drawMine(ctx, lerpProj(seg._p1, seg._p2, t), mine, time);
      }
    }
    const darts = dartsBySeg.get(seg.index);
    if (darts) {
      for (const dart of darts) {
        const t = (wrapZ(dart.z) - seg.p1.z) / track.segLen;
        drawDart(ctx, lerpProj(seg._p1, seg._p2, t), dart, time);
      }
    }
    const parts = particlesBySeg.get(seg.index);
    if (parts) {
      for (const part of parts) {
        const t = (wrapZ(part.z) - seg.p1.z) / track.segLen;
        const pProj = lerpProj(seg._p1, seg._p2, t);
        const alpha = Math.max(0, 1 - part.age / part.life);
        const px = pProj.x + pProj.w * part.x;
        const py = pProj.y - part.y * pProj.scale * 0.55;
        const r = Math.max(1.5, part.size * pProj.scale * 0.95 * alpha);
        ctx.globalAlpha = alpha;
        if (part.kind === "impact-ring") {
          ctx.strokeStyle = part.color;
          ctx.lineWidth = Math.max(2, r * 0.11);
          ctx.beginPath();
          ctx.ellipse(px, py, r * (1.25 + part.age * 2.2), r * (0.52 + part.age * 0.7), 0, 0, TAU);
          ctx.stroke();
        } else {
          ctx.fillStyle = part.color;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    const karts = kartsBySeg.get(seg.index);
    if (karts) {
      karts.sort((a, b) => wrapZ(b.z - camera.z) - wrapZ(a.z - camera.z));
      for (const kart of karts) {
        if (kart.player) continue;
        const t = (wrapZ(kart.z) - seg.p1.z) / track.segLen;
        drawKartSprite(ctx, lerpProj(seg._p1, seg._p2, t), kart, time, race);
      }
    }
    ctx.restore();
  }

  // 冲线彩带覆盖在最前景。
  if (race.confetti.length > 0) {
    for (const c of race.confetti) {
      const seg = segmentAt(c.z);
      if (!seg._p1) continue;
      const px = seg._p1.x + seg._p1.w * c.x;
      const py = seg._p1.y - c.y * seg._p1.scale * 0.55;
      const sz = Math.max(3, c.size * seg._p1.scale * 0.8);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(c.spin);
      ctx.fillStyle = c.color;
      ctx.fillRect(-sz * 0.6, -sz * 0.3, sz * 1.2, sz * 0.6);
      ctx.restore();
    }
  }

  const player = playerKart(race);
  if (race.phase === "racing" || race.phase === "finished") {
    // 保持主角卡丁车在低位前景，赛道与对手仍使用真实透视投影。
    const playerShift = Math.max(-width * 0.18, Math.min(width * 0.18, player.x * width * 0.14));
    const heroRoadHalf = width * 0.45;
    const heroCenter = width * 0.5 + playerShift;
    drawKartSprite(ctx, {
      x: heroCenter - heroRoadHalf * player.x,
      y: height * 0.84,
      w: heroRoadHalf,
      scale: 1,
    }, player, time, race);
  } else {
    const playerSeg = segmentAt(player.z);
    if (playerSeg._p1 && playerSeg._p2) {
      const t = (wrapZ(player.z) - playerSeg.p1.z) / track.segLen;
      drawKartSprite(ctx, lerpProj(playerSeg._p1, playerSeg._p2, t), player, time, race);
    }
  }
  if (race.phase === "racing") {
    drawSpeedLines(ctx, width, height, player.speed, player.boostTimer > 0, time);
  }
  ctx.restore();

  // 顶部中央动态动作横幅（非遮挡，简洁有力）。
  if (race.bannerTimer > 0 && race.bannerText && race.phase === "racing") {
    const fade = Math.min(1, race.bannerTimer * 2.5);
    const toneMap = { mint: "#38f2be", gold: "#ffd166", cyan: "#6ceeff", coral: "#ff725e" };
    const accent = toneMap[race.bannerTone] || "#38f2be";
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = "center";
    ctx.font = '900 28px "Avenir Next", system-ui, sans-serif';
    ctx.shadowColor = "rgba(4, 15, 25, 0.85)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = accent;
    ctx.fillText(race.bannerText, width * 0.5, 96);
    if (race.bannerSub) {
      ctx.font = '800 11px "Avenir Next", system-ui, sans-serif';
      ctx.fillStyle = "#e8f8f3";
      ctx.fillText(race.bannerSub, width * 0.5, 118);
    }
    ctx.restore();
  }
}

export function drawMiniMap(ctx, race) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad = 16;
  const scaleX = w - pad * 2;
  const scaleY = h - pad * 2;
  const mapX = (p) => pad + p.x * scaleX;
  const mapY = (p) => pad + p.y * scaleY;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 赛道轮廓。
  ctx.beginPath();
  track.spline.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(mapX(pt), mapY(pt));
    else ctx.lineTo(mapX(pt), mapY(pt));
  });
  ctx.closePath();
  ctx.strokeStyle = "rgba(4, 18, 28, 0.9)";
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = "rgba(186, 232, 224, 0.52)";
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // 秘密近道虚线标记。
  const scStart = track.segments[track.shortcutStart].mapPoint;
  const scEnd = track.segments[track.shortcutEnd].mapPoint;
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = "rgba(255, 201, 91, 0.3)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(mapX(scStart), mapY(scStart));
  ctx.lineTo(mapX(scEnd), mapY(scEnd));
  ctx.stroke();
  ctx.strokeStyle = "#ffe18a";
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.setLineDash([]);
  for (const point of [scStart, scEnd]) {
    ctx.fillStyle = "#fff3c1";
    ctx.beginPath();
    ctx.arc(mapX(point), mapY(point), 3.1, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // 起终点白条。
  const startPt = track.spline[0];
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(mapX(startPt) - 5, mapY(startPt) - 2, 10, 4);

  // 所有赛车实时圆点。
  for (let i = race.karts.length - 1; i >= 0; i--) {
    const kart = race.karts[i];
    const seg = segmentAt(kart.z);
    const pt = seg.mapPoint;
    ctx.fillStyle = kart.player ? "#38f2be" : kart.color;
    ctx.shadowColor = kart.player ? "#38f2be" : "transparent";
    ctx.shadowBlur = kart.player ? 8 : 0;
    ctx.beginPath();
    ctx.arc(mapX(pt), mapY(pt), kart.player ? 5.2 : 3.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
