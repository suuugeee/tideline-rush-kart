// 纯 Canvas 2D 透视 3D 渲染引擎：日落海岸背景、起伏弯道、秘密近道、跨海大桥、立体地标、赛车与粒子。

import { PALETTE, TRACK_CONFIG } from "./constants.js";
import { playerKart } from "./physics.js";
import { segmentAt, track, wrapZ } from "./track.js";

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function projectPoint(worldX, worldY, worldZ, camX, camY, camZ, depth, width, height, roadWidth) {
  const rx = worldX - camX;
  const ry = worldY - camY;
  const rz = worldZ - camZ;
  if (rz <= 2) return null;
  const scale = depth / rz;
  return {
    x: width * 0.5 + scale * rx * width * 0.5,
    y: height * 0.5 - scale * ry * height * 0.5,
    w: scale * roadWidth * width * 0.5,
    scale,
  };
}

function drawSky(ctx, width, height, horizonY, time, scrollX) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.36, PALETTE.skyMid);
  sky.addColorStop(0.72, PALETTE.skyRose);
  sky.addColorStop(1, PALETTE.skyHorizon);
  const padX = 160;
  ctx.fillStyle = sky;
  ctx.fillRect(-padX, -90, width + padX * 2, horizonY + 114);

  // 星光与暮色微尘点缀高空。
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 193 - scrollX * 14) % (width + 60) + width + 60) % (width + 60) - 30;
    const sy = (i * 71) % Math.max(40, horizonY * 0.52);
    const alpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 0.8 + i * 1.3));
    ctx.fillStyle = `rgba(255, 246, 224, ${alpha.toFixed(2)})`;
    ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.5, i % 5 === 0 ? 2.4 : 1.5);
  }

  // 落日主盘与柔光晕。
  const sunX = width * 0.5 + ((scrollX * -65) % (width * 0.45));
  const sunY = horizonY - height * 0.085;
  const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, height * 0.34);
  glow.addColorStop(0, "rgba(255, 244, 200, 0.92)");
  glow.addColorStop(0.24, "rgba(255, 198, 124, 0.48)");
  glow.addColorStop(0.55, "rgba(229, 118, 120, 0.16)");
  glow.addColorStop(1, "rgba(229, 118, 120, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, height * 0.34, 0, TAU);
  ctx.fill();

  const sunDisk = ctx.createLinearGradient(sunX, sunY - 58, sunX, sunY + 58);
  sunDisk.addColorStop(0, "#fff8dc");
  sunDisk.addColorStop(0.65, "#ffd085");
  sunDisk.addColorStop(1, "#ff8b72");
  ctx.fillStyle = sunDisk;
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(width, height) * 0.072, 0, TAU);
  ctx.fill();

  // 柔和分层的晚霞云带。
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 290 + time * 8 - scrollX * 26) % (width + 420) + width + 420) % (width + 420) - 210;
    const cy = horizonY * (0.28 + (i % 3) * 0.17);
    const cw = 150 + (i % 3) * 65;
    const ch = 12 + (i % 2) * 7;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 202, 166, 0.18)" : "rgba(182, 232, 244, 0.14)";
    roundRect(ctx, cx, cy, cw, ch, ch);
    ctx.fill();
  }

  // 远山与岛屿视差剪影。
  drawMountainBand(ctx, width, horizonY, scrollX * 48, 0.14, "#1d3852", 0.52);
  drawMountainBand(ctx, width, horizonY + 4, scrollX * 92, 0.085, "#153d4b", 0.9);

  // 远景岬角灯塔剪影放在左侧，避免与右侧前景条纹灯塔重叠。
  const lhX = width * 0.21 + ((scrollX * -64) % 200);
  const lhY = horizonY - 22;
  ctx.save();
  const sweep = Math.sin(time * 0.65) * 0.35;
  ctx.translate(lhX, lhY - 40);
  ctx.rotate(sweep - 0.18);
  const beam = ctx.createLinearGradient(0, 0, -240, 0);
  beam.addColorStop(0, "rgba(255, 231, 166, 0.36)");
  beam.addColorStop(1, "rgba(255, 231, 166, 0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(-240, -34);
  ctx.lineTo(-240, 22);
  ctx.lineTo(0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#183344";
  ctx.fillRect(lhX - 9, lhY - 42, 18, 48);
  ctx.fillStyle = "#ff8f70";
  ctx.fillRect(lhX - 8, lhY - 26, 16, 8);
  ctx.fillStyle = "#fff1bd";
  ctx.fillRect(lhX - 6, lhY - 44, 12, 8);
  ctx.fillStyle = "#142a38";
  ctx.beginPath();
  ctx.moveTo(lhX - 11, lhY - 44);
  ctx.lineTo(lhX, lhY - 58);
  ctx.lineTo(lhX + 11, lhY - 44);
  ctx.closePath();
  ctx.fill();

  // 下方海平面与日落光带倒影。
  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, "#1d5c6c");
  sea.addColorStop(0.28, PALETTE.oceanTop);
  sea.addColorStop(1, PALETTE.oceanBottom);
  ctx.fillStyle = sea;
  ctx.fillRect(-padX, horizonY, width + padX * 2, height - horizonY + 120);

  for (let i = 0; i < 12; i++) {
    const ry = horizonY + 5 + i * i * 1.1;
    if (ry > height) break;
    const rw = 52 + i * 24 + Math.sin(time * 2.2 + i) * 14;
    ctx.fillStyle = `rgba(255, 206, 134, ${(0.3 - i * 0.02).toFixed(2)})`;
    ctx.fillRect(sunX - rw * 0.5, ry, rw, 2 + i * 0.25);
  }
}

function drawMountainBand(ctx, width, baseY, shift, peakRatio, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 18);
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const px = (i / steps) * width;
    const sample = i + shift * 0.015;
    const h = (Math.sin(sample * 0.9) * 0.4 + Math.sin(sample * 2.1) * 0.32 + Math.cos(sample * 3.3) * 0.18 + 1) * baseY * peakRatio * 0.42;
    ctx.lineTo(px, baseY - h + 6);
  }
  ctx.lineTo(width, baseY + 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRoadSegment(ctx, seg, p1, p2, width, time) {
  const alternate = Math.floor(seg.index / 2) % 2 === 0;
  let groundColor = alternate ? PALETTE.grassA : PALETTE.grassB;
  if (seg.isBridge) groundColor = alternate ? PALETTE.waterA : PALETTE.waterB;
  else if (seg.theme === "garden") groundColor = alternate ? PALETTE.sandA : PALETTE.sandB;

  ctx.fillStyle = groundColor;
  ctx.fillRect(-160, p2.y, width + 320, p1.y - p2.y + 1.5);

  if (seg.isBridge) {
    // 海水反光碎波与桥梁暗影。
    if (alternate) {
      ctx.fillStyle = "rgba(130, 240, 232, 0.11)";
      const shimmerW = p1.w * 3.2;
      const sx = p1.x + Math.sin(time * 2 + seg.index * 0.5) * 28;
      ctx.fillRect(sx - shimmerW * 0.5, p2.y, shimmerW, Math.max(1.5, (p1.y - p2.y) * 0.5));
    }
    // 桥墩阴影与桥面厚边。
    quad(ctx, p1.x - p1.w * 1.18, p1.y + p1.w * 0.04, p1.x + p1.w * 1.18, p1.y + p1.w * 0.04, p2.x + p2.w * 1.18, p2.y + p2.w * 0.04, p2.x - p2.w * 1.18, p2.y + p2.w * 0.04, "#0d293a");
  }

  // 秘密沙洲近道在 Moon Pool 弯道内侧分支展开。
  if (seg.hasShortcut) {
    const sMin = seg.shortcutLaneMin;
    const sMax = seg.shortcutLaneMax;
    const scColor = alternate ? PALETTE.shortcutA : PALETTE.shortcutB;
    quad(
      ctx,
      p1.x + p1.w * sMin, p1.y,
      p1.x + p1.w * sMax, p1.y,
      p2.x + p2.w * sMax, p2.y,
      p2.x + p2.w * sMin, p2.y,
      scColor
    );
    // 近道青色浮标边线。
    quad(
      ctx,
      p1.x + p1.w * (sMin - 0.04), p1.y,
      p1.x + p1.w * (sMin + 0.05), p1.y,
      p2.x + p2.w * (sMin + 0.05), p2.y,
      p2.x + p2.w * (sMin - 0.04), p2.y,
      alternate ? "#56f5d5" : "#fff1c7"
    );
  }

  // 路面主投影边框与红白路肩。
  const rumbleW1 = p1.w * 0.16;
  const rumbleW2 = p2.w * 0.16;
  const rumbleColor = alternate ? PALETTE.rumbleA : PALETTE.rumbleB;
  const roadColor = seg.isBridge
    ? (alternate ? PALETTE.bridgeDeckA : PALETTE.bridgeDeckB)
    : (alternate ? PALETTE.asphaltA : PALETTE.asphaltB);

  quad(ctx, p1.x - p1.w - rumbleW1, p1.y, p1.x + p1.w + rumbleW1, p1.y, p2.x + p2.w + rumbleW2, p2.y, p2.x - p2.w - rumbleW2, p2.y, rumbleColor);
  quad(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, roadColor);

  // 路面内侧薄荷荧光导引边线。
  const edgeW1 = p1.w * 0.03;
  const edgeW2 = p2.w * 0.03;
  for (const side of [-1, 1]) {
    quad(
      ctx,
      p1.x + p1.w * side * 0.96 - edgeW1 * 0.5, p1.y,
      p1.x + p1.w * side * 0.96 + edgeW1 * 0.5, p1.y,
      p2.x + p2.w * side * 0.96 + edgeW2 * 0.5, p2.y,
      p2.x + p2.w * side * 0.96 - edgeW2 * 0.5, p2.y,
      PALETTE.laneMint
    );
  }

  // 虚线车道分隔线。
  if (alternate) {
    const lw1 = p1.w * 0.022;
    const lw2 = p2.w * 0.022;
    for (const laneX of [-0.33, 0.33]) {
      quad(
        ctx,
        p1.x + p1.w * laneX - lw1, p1.y,
        p1.x + p1.w * laneX + lw1, p1.y,
        p2.x + p2.w * laneX + lw2, p2.y,
        p2.x + p2.w * laneX - lw2, p2.y,
        PALETTE.centerLine
      );
    }
  }

  // 起终点黑白格线与发车格标线。
  if (seg.index === 0 || seg.index === 1) {
    const cols = 12;
    for (let c = 0; c < cols; c++) {
      const a = -1 + (c * 2) / cols;
      const b = -1 + ((c + 1) * 2) / cols;
      const isLight = (c + seg.index) % 2 === 0;
      quad(
        ctx,
        p1.x + p1.w * a, p1.y,
        p1.x + p1.w * b, p1.y,
        p2.x + p2.w * b, p2.y,
        p2.x + p2.w * a, p2.y,
        isLight ? "#f4fff7" : "#101c2b"
      );
    }
  } else if (seg.index >= track.count - 12 && seg.index % 3 === 0) {
    const side = (seg.index / 3) % 2 === 0 ? -0.42 : 0.42;
    quad(
      ctx,
      p1.x + p1.w * (side - 0.17), p1.y,
      p1.x + p1.w * (side + 0.17), p1.y,
      p2.x + p2.w * (side + 0.17), p2.y,
      p2.x + p2.w * (side - 0.17), p2.y,
      "rgba(232, 252, 245, 0.72)"
    );
  }

  // 路面加速带发光箭头。
  if (seg.boost) {
    const b = seg.boost;
    const pulse = (Math.sin(time * 12 + seg.index) + 1) * 0.5;
    const padColor = b.isShortcut ? (pulse > 0.4 ? "#ffd966" : "#ff9b42") : (pulse > 0.4 ? "#4cfad2" : "#6ceeff");
    const bx1 = p1.x + p1.w * (b.lane - b.width * 0.72);
    const bx2 = p1.x + p1.w * (b.lane + b.width * 0.72);
    const bx3 = p2.x + p2.w * (b.lane + b.width * 0.72);
    const bx4 = p2.x + p2.w * (b.lane - b.width * 0.72);
    quad(ctx, bx1, p1.y, bx2, p1.y, bx3, p2.y, bx4, p2.y, padColor);
    const midX = (p2.x + p2.w * b.lane);
    ctx.strokeStyle = "#082936";
    ctx.lineWidth = Math.max(1.5, p1.w * 0.045);
    ctx.beginPath();
    ctx.moveTo(p1.x + p1.w * (b.lane - b.width * 0.48), p1.y - (p1.y - p2.y) * 0.2);
    ctx.lineTo(midX, p2.y + (p1.y - p2.y) * 0.15);
    ctx.lineTo(p1.x + p1.w * (b.lane + b.width * 0.48), p1.y - (p1.y - p2.y) * 0.2);
    ctx.stroke();
  }

  // 漂移留下的轮胎印。
  if (seg.skids.length > 0) {
    for (const skid of seg.skids) {
      const sw1 = p1.w * 0.045;
      const sw2 = p2.w * 0.045;
      quad(
        ctx,
        p1.x + p1.w * skid.x - sw1, p1.y,
        p1.x + p1.w * skid.x + sw1, p1.y,
        p2.x + p2.w * skid.x + sw2, p2.y,
        p2.x + p2.w * skid.x - sw2, p2.y,
        skid.color
      );
    }
  }
}

function lerpProj(p1, p2, t) {
  if (!p1) return p2;
  if (!p2) return p1;
  return {
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t,
    w: p1.w + (p2.w - p1.w) * t,
    scale: p1.scale + (p2.scale - p1.scale) * t,
  };
}

function drawStartGate(ctx, proj, race) {
  const halfSpan = proj.w * 1.14;
  const height = proj.w * 0.86;
  const pillarW = Math.max(4, proj.w * 0.13);
  const beamH = Math.max(8, proj.w * 0.22);
  const baseY = proj.y;
  const topY = baseY - height;

  ctx.save();
  // 左右灯塔风格主支柱。
  for (const side of [-1, 1]) {
    const px = proj.x + side * halfSpan;
    ctx.fillStyle = "rgba(3, 14, 24, 0.45)";
    ctx.beginPath();
    ctx.ellipse(px, baseY + 2, pillarW * 1.2, pillarW * 0.35, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "#163042";
    ctx.fillRect(px - pillarW * 0.5, topY, pillarW, height);
    ctx.fillStyle = "#ff6e5d";
    ctx.fillRect(px - pillarW * 0.5, baseY - height * 0.64, pillarW, height * 0.16);
    ctx.fillStyle = "#fff1d6";
    ctx.fillRect(px - pillarW * 0.5, baseY - height * 0.46, pillarW, height * 0.14);
    ctx.fillStyle = "#48f2c8";
    ctx.fillRect(px - pillarW * 0.18, topY + pillarW * 0.6, pillarW * 0.36, height * 0.85);
  }

  // 横跨赛道的黑白格起终点横梁。
  ctx.fillStyle = "#0e2230";
  ctx.fillRect(proj.x - halfSpan - pillarW * 0.5, topY, halfSpan * 2 + pillarW, beamH);
  const checks = 18;
  const cw = (halfSpan * 2) / checks;
  const ch = beamH * 0.32;
  for (let i = 0; i < checks; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#f4fff7" : "#152536";
    ctx.fillRect(proj.x - halfSpan + i * cw, topY + 2, cw + 0.5, ch);
  }

  if (proj.w > 95) {
    ctx.fillStyle = "#e8fff6";
    ctx.font = `900 ${Math.max(10, Math.round(beamH * 0.44))}px "Avenir Next", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("START  /  FINISH", proj.x, topY + beamH * 0.66);
  }

  // 横梁下方的 3-2-1-GO 信号灯条。
  const lightY = topY + beamH + Math.max(4, beamH * 0.18);
  const count = race.phase === "countdown" ? Math.ceil(race.countdown) : 0;
  for (let i = 0; i < 4; i++) {
    const lx = proj.x + (i - 1.5) * (pillarW * 1.45);
    const radius = Math.max(2.5, pillarW * 0.32);
    let color = "#243b4a";
    if (race.phase === "racing" && race.raceTime < 2.2) color = "#3ef5bd";
    else if (race.phase === "finished") color = (i + Math.floor(race.elapsed * 4)) % 2 === 0 ? "#38f2be" : "#ffd166";
    else if (race.phase === "countdown" && i < 4 - count) color = i === 3 ? "#3ef5bd" : "#ff6b57";
    else if (race.phase === "ready") color = i === 3 ? "#3ef5bd" : "#ffc96b";
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = proj.w > 120 ? 12 : 0;
    ctx.beginPath();
    ctx.arc(lx, lightY, radius, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawBanner(ctx, proj, text) {
  const halfSpan = proj.w * 1.12;
  const height = proj.w * 0.72;
  const beamH = Math.max(8, proj.w * 0.18);
  const pillarW = Math.max(3, proj.w * 0.09);
  const topY = proj.y - height;
  ctx.save();
  ctx.fillStyle = "#163344";
  ctx.fillRect(proj.x - halfSpan, topY, pillarW, height);
  ctx.fillRect(proj.x + halfSpan - pillarW, topY, pillarW, height);
  ctx.fillStyle = "#0e2938";
  ctx.fillRect(proj.x - halfSpan, topY, halfSpan * 2, beamH);
  ctx.strokeStyle = "#5cf2d0";
  ctx.lineWidth = Math.max(1.5, beamH * 0.08);
  ctx.strokeRect(proj.x - halfSpan, topY, halfSpan * 2, beamH);
  if (proj.w > 85) {
    ctx.fillStyle = "#e8fff6";
    ctx.font = `900 ${Math.max(8, Math.round(beamH * 0.5))}px "Avenir Next", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, proj.x, topY + beamH * 0.52);
  }
  ctx.restore();
}

function drawBridgeArch(ctx, proj) {
  const halfSpan = proj.w * 1.16;
  const archH = proj.w * 0.78;
  ctx.save();
  ctx.strokeStyle = "rgba(104, 240, 224, 0.72)";
  ctx.lineWidth = Math.max(2, proj.w * 0.05);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, halfSpan, Math.PI, 0, false);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 220, 152, 0.5)";
  ctx.lineWidth = Math.max(1, proj.w * 0.02);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, halfSpan - proj.w * 0.06, Math.PI, 0, false);
  ctx.stroke();
  ctx.restore();
}

function drawProp(ctx, prop, proj, time, race) {
  if (prop.type === "startGate") { drawStartGate(ctx, proj, race); return; }
  if (prop.type === "banner") { drawBanner(ctx, proj, prop.text); return; }
  if (prop.type === "bridgeArch") { drawBridgeArch(ctx, proj); return; }

  const px = proj.x + proj.w * prop.offset;
  const py = proj.y;
  const unit = proj.w * 0.16 * (prop.scale || 1);
  if (unit < 2) return;

  ctx.save();
  if (prop.type === "lighthouse") {
    const h = unit * 4.4;
    const w = unit * 0.95;
    ctx.fillStyle = "rgba(2, 12, 22, 0.45)";
    ctx.beginPath();
    ctx.ellipse(px, py + 4, w * 1.4, w * 0.4, 0, 0, TAU);
    ctx.fill();
    // 扫过天空的金色灯塔光束。
    ctx.save();
    ctx.translate(px, py - h * 0.88);
    ctx.rotate(Math.sin(time * 0.9) * 0.25 - 0.15);
    const beam = ctx.createLinearGradient(0, 0, -w * 8, 0);
    beam.addColorStop(0, "rgba(255, 232, 155, 0.55)");
    beam.addColorStop(1, "rgba(255, 232, 155, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.15);
    ctx.lineTo(-w * 8, -w * 1.4);
    ctx.lineTo(-w * 8, w * 0.9);
    ctx.lineTo(0, w * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 塔身条纹与顶冠。
    ctx.fillStyle = "#fff1d6";
    ctx.beginPath();
    ctx.moveTo(px - w * 0.78, py);
    ctx.lineTo(px + w * 0.78, py);
    ctx.lineTo(px + w * 0.48, py - h);
    ctx.lineTo(px - w * 0.48, py - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff6d59";
    ctx.fillRect(px - w * 0.64, py - h * 0.36, w * 1.28, h * 0.18);
    ctx.fillRect(px - w * 0.55, py - h * 0.72, w * 1.1, h * 0.16);
    ctx.fillStyle = "#ffe694";
    ctx.fillRect(px - w * 0.4, py - h * 0.96, w * 0.8, h * 0.14);
    ctx.fillStyle = "#163042";
    ctx.beginPath();
    ctx.moveTo(px - w * 0.56, py - h * 0.96);
    ctx.lineTo(px, py - h * 1.18);
    ctx.lineTo(px + w * 0.56, py - h * 0.96);
    ctx.closePath();
    ctx.fill();
  } else if (prop.type === "palm") {
    ctx.fillStyle = "rgba(3, 18, 22, 0.34)";
    ctx.beginPath();
    ctx.ellipse(px, py + 2, unit * 0.7, unit * 0.2, 0, 0, TAU);
    ctx.fill();
    const lean = Math.sin(time * 1.2 + px * 0.01) * unit * 0.1;
    const topX = px + lean;
    const topY = py - unit * 2.1;
    ctx.strokeStyle = "#4d4642";
    ctx.lineWidth = Math.max(2, unit * 0.24);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px - unit * 0.2, py - unit, topX, topY);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI + (i / 5) * Math.PI * 1.15 - 0.1;
      const fx = topX + Math.cos(ang) * unit * 1.25;
      const fy = topY + Math.sin(ang) * unit * 0.72 + unit * 0.2;
      ctx.strokeStyle = i % 2 === 0 ? "#4dd4a2" : "#249c7c";
      ctx.lineWidth = Math.max(2, unit * 0.26);
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo((topX + fx) * 0.5, topY - unit * 0.35, fx, fy);
      ctx.stroke();
    }
  } else if (prop.type === "crystal") {
    const glow = ctx.createRadialGradient(px, py - unit * 0.9, 1, px, py - unit * 0.9, unit * 1.5);
    glow.addColorStop(0, "rgba(88, 250, 224, 0.34)");
    glow.addColorStop(1, "rgba(88, 250, 224, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py - unit * 0.9, unit * 1.5, 0, TAU);
    ctx.fill();
    for (const [ox, h, col] of [[-0.36, 1.35, "#3dc9c0"], [0.34, 1.1, "#52c4ff"], [0, 1.95, "#74ffdf"]]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px + (ox - 0.26) * unit, py);
      ctx.lineTo(px + ox * unit, py - h * unit);
      ctx.lineTo(px + (ox + 0.26) * unit, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.moveTo(px + (ox - 0.06) * unit, py);
      ctx.lineTo(px + ox * unit, py - h * unit);
      ctx.lineTo(px + (ox + 0.14) * unit, py);
      ctx.closePath();
      ctx.fill();
    }
  } else if (prop.type === "lantern" || prop.type === "reedBeacon") {
    const isBeacon = prop.type === "reedBeacon";
    const h = unit * (isBeacon ? 1.15 : 1.75);
    ctx.strokeStyle = "#193342";
    ctx.lineWidth = Math.max(1.5, unit * 0.12);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - h);
    ctx.stroke();
    const bulbColor = isBeacon ? "#5af7e0" : "#ffd278";
    const halo = ctx.createRadialGradient(px, py - h, 1, px, py - h, unit * 0.9);
    halo.addColorStop(0, isBeacon ? "rgba(90, 247, 224, 0.72)" : "rgba(255, 210, 120, 0.72)");
    halo.addColorStop(1, "rgba(255, 210, 120, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(px, py - h, unit * 0.9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = bulbColor;
    ctx.beginPath();
    ctx.arc(px, py - h, Math.max(2, unit * 0.2), 0, TAU);
    ctx.fill();
  } else if (prop.type === "chevronLeft" || prop.type === "chevronRight") {
    const w = unit * 1.15;
    const h = unit * 0.85;
    ctx.fillStyle = "#192d3d";
    ctx.fillRect(px - unit * 0.08, py - h * 0.8, unit * 0.16, h * 0.8);
    ctx.fillStyle = "#fff1d6";
    roundRect(ctx, px - w * 0.5, py - h * 1.35, w, h, Math.max(2, unit * 0.12));
    ctx.fill();
    ctx.strokeStyle = "#ff6857";
    ctx.lineWidth = Math.max(2, unit * 0.24);
    const dir = prop.type === "chevronRight" ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(px - dir * w * 0.2, py - h * 1.15);
    ctx.lineTo(px + dir * w * 0.2, py - h * 0.92);
    ctx.lineTo(px - dir * w * 0.2, py - h * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPrism(ctx, proj, lane, time, phase) {
  const px = proj.x + proj.w * lane;
  const size = Math.max(6, proj.w * 0.135);
  const bob = Math.sin(time * 3.8 + phase) * size * 0.24;
  const py = proj.y - size * 1.45 + bob;
  const spin = Math.cos(time * 2.5 + phase);

  ctx.save();
  // 地面倒影光圈。
  ctx.fillStyle = "rgba(96, 250, 224, 0.28)";
  ctx.beginPath();
  ctx.ellipse(px, proj.y - 2, size * 0.85, size * 0.24, 0, 0, TAU);
  ctx.fill();

  const halo = ctx.createRadialGradient(px, py, 2, px, py, size * 1.75);
  halo.addColorStop(0, "rgba(128, 255, 232, 0.7)");
  halo.addColorStop(1, "rgba(128, 255, 232, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(px, py, size * 1.75, 0, TAU);
  ctx.fill();

  // 旋转八面体棱晶。
  const sideW = size * (0.45 + Math.abs(spin) * 0.55);
  ctx.fillStyle = "#33f0d1";
  ctx.beginPath();
  ctx.moveTo(px, py - size * 1.05);
  ctx.lineTo(px + sideW, py);
  ctx.lineTo(px, py + size * 1.05);
  ctx.lineTo(px - sideW, py);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e8fffb";
  ctx.beginPath();
  ctx.moveTo(px, py - size * 1.05);
  ctx.lineTo(px + sideW * 0.45, py - size * 0.08);
  ctx.lineTo(px, py + size * 0.35);
  ctx.lineTo(px - sideW * 0.7, py);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#fff5c2";
  ctx.lineWidth = Math.max(1.2, size * 0.1);
  ctx.stroke();

  if (size > 11) {
    ctx.fillStyle = "#08303c";
    ctx.font = `900 ${Math.round(size * 0.82)}px "Avenir Next", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", px, py + 1);
  }
  ctx.restore();
}

function drawMine(ctx, proj, mine, time) {
  const px = proj.x + proj.w * mine.x;
  const r = Math.max(5, proj.w * 0.11);
  const py = proj.y - r * 0.85 + Math.sin(time * 7 + mine.age) * r * 0.18;
  const pulse = 0.55 + Math.sin(time * 12) * 0.45;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 112, 93, ${pulse.toFixed(2)})`;
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.beginPath();
  ctx.ellipse(px, proj.y - 2, r * 2.1, r * 0.55, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "#ff6752";
  ctx.beginPath();
  ctx.arc(px, py, r, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6 + time * 1.4;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * r * 0.6, py + Math.sin(a) * r * 0.6);
    ctx.lineTo(px + Math.cos(a) * r * 1.5, py + Math.sin(a) * r * 1.5);
    ctx.strokeStyle = "#ffe082";
    ctx.lineWidth = Math.max(1.5, r * 0.22);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff1c7";
  ctx.beginPath();
  ctx.arc(px - r * 0.25, py - r * 0.25, r * 0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDart(ctx, proj, dart, time) {
  const px = proj.x + proj.w * dart.x;
  const r = Math.max(5, proj.w * 0.12);
  const py = proj.y - r * 1.05;
  ctx.save();
  const halo = ctx.createRadialGradient(px, py, 1, px, py, r * 2.3);
  halo.addColorStop(0, "rgba(255, 162, 92, 0.85)");
  halo.addColorStop(0.5, "rgba(104, 240, 255, 0.35)");
  halo.addColorStop(1, "rgba(104, 240, 255, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(px, py, r * 2.3, 0, TAU);
  ctx.fill();
  ctx.translate(px, py);
  ctx.rotate(time * 9);
  ctx.fillStyle = "#ff8559";
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.lineTo(r * 0.9, r * 0.7);
  ctx.lineTo(0, r * 0.35);
  ctx.lineTo(-r * 0.9, r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawKartSprite(ctx, proj, kart, time, race) {
  const px = proj.x + proj.w * kart.x;
  const w = Math.max(12, proj.w * 0.27);
  const h = w * 0.64;
  const hopOffset = kart.hopY * proj.scale * 0.55;
  const py = proj.y - hopOffset;
  const spinSin = kart.spinTimer > 0 ? Math.sin(kart.spinAngle) : 0;
  const squintX = kart.spinTimer > 0 ? Math.max(0.32, Math.abs(Math.cos(kart.spinAngle))) : 1;
  const lean = kart.driftAngle * (kart.spinTimer > 0 ? 0.3 : 1);

  ctx.save();
  // 贴地投影随跳跃稍微缩小。
  ctx.fillStyle = "rgba(3, 12, 22, 0.5)";
  ctx.beginPath();
  ctx.ellipse(px, proj.y + 1, w * 0.64, h * 0.24, 0, 0, TAU);
  ctx.fill();

  ctx.translate(px, py - h * 0.36);
  ctx.rotate(lean * 0.45 + spinSin * 0.22);
  ctx.scale(squintX, 1);

  // 加速喷射双尾焰。
  if (kart.boostTimer > 0) {
    const flicker = 0.8 + Math.sin(time * 36 + kart.totalProgress) * 0.25;
    for (const side of [-0.23, 0.23]) {
      const fx = w * side;
      const flameH = h * 0.95 * flicker;
      const flame = ctx.createRadialGradient(fx, h * 0.14, 1, fx, h * 0.18, flameH);
      flame.addColorStop(0, "#ffffff");
      flame.addColorStop(0.32, "#ffd966");
      flame.addColorStop(0.7, "#ff6b57");
      flame.addColorStop(1, "rgba(255, 107, 87, 0)");
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.ellipse(fx, h * 0.22, w * 0.18 * flicker, flameH * 0.65, 0, 0, TAU);
      ctx.fill();
    }
  }

  // 四只宽胎，漂移与转向时略微错位。
  const steerShift = kart.steerInput * w * 0.06;
  ctx.fillStyle = "#101b24";
  roundRect(ctx, -w * 0.56, -h * 0.04, w * 0.25, h * 0.44, Math.max(2, w * 0.07));
  ctx.fill();
  roundRect(ctx, w * 0.31, -h * 0.04, w * 0.25, h * 0.44, Math.max(2, w * 0.07));
  ctx.fill();
  // 轮胎亮边。
  ctx.fillStyle = "rgba(182, 224, 224, 0.24)";
  ctx.fillRect(-w * 0.49, h * 0.04, w * 0.09, h * 0.24);
  ctx.fillRect(w * 0.4, h * 0.04, w * 0.09, h * 0.24);
  // 前轮。
  ctx.fillStyle = "#14222d";
  roundRect(ctx, -w * 0.48 + steerShift, -h * 0.32, w * 0.18, h * 0.28, 2);
  ctx.fill();
  roundRect(ctx, w * 0.3 + steerShift, -h * 0.32, w * 0.18, h * 0.28, 2);
  ctx.fill();

  // 后扩散器与双排气管。
  ctx.fillStyle = "#182b3a";
  roundRect(ctx, -w * 0.34, h * 0.12, w * 0.68, h * 0.22, 3);
  ctx.fill();
  ctx.fillStyle = kart.boostTimer > 0 ? "#ffe07d" : "#5a7484";
  ctx.beginPath();
  ctx.arc(-w * 0.22, h * 0.22, w * 0.07, 0, TAU);
  ctx.arc(w * 0.22, h * 0.22, w * 0.07, 0, TAU);
  ctx.fill();

  // 赛车主车壳。
  const body = ctx.createLinearGradient(0, -h * 0.42, 0, h * 0.24);
  body.addColorStop(0, kart.trim);
  body.addColorStop(0.28, kart.color);
  body.addColorStop(1, kart.shade);
  ctx.fillStyle = body;
  roundRect(ctx, -w * 0.42, -h * 0.24, w * 0.84, h * 0.42, Math.max(3, w * 0.12));
  ctx.fill();

  // 侧面进气舱与编号铭牌。
  ctx.fillStyle = kart.trim;
  roundRect(ctx, -w * 0.18, -h * 0.24, w * 0.36, h * 0.4, Math.max(2, w * 0.08));
  ctx.fill();
  if (w > 26) {
    ctx.fillStyle = "#0e2230";
    ctx.font = `900 ${Math.max(8, Math.round(h * 0.27))}px "Avenir Next", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(kart.number, 0, -h * 0.03);
  }

  // 宽大尾翼。
  ctx.fillStyle = kart.shade;
  ctx.fillRect(-w * 0.34, -h * 0.56, w * 0.08, h * 0.34);
  ctx.fillRect(w * 0.26, -h * 0.56, w * 0.08, h * 0.34);
  ctx.fillStyle = kart.color;
  roundRect(ctx, -w * 0.48, -h * 0.64, w * 0.96, h * 0.16, Math.max(2, w * 0.06));
  ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.fillRect(-w * 0.42, -h * 0.62, w * 0.84, Math.max(1.5, h * 0.04));

  // 驾驶员肩膀与头盔（过弯时倾斜）。
  const headShift = kart.steerInput * w * 0.09;
  ctx.fillStyle = kart.shade;
  roundRect(ctx, -w * 0.18 + headShift * 0.5, -h * 0.48, w * 0.36, h * 0.28, w * 0.1);
  ctx.fill();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath();
  ctx.arc(headShift, -h * 0.58, w * 0.16, 0, TAU);
  ctx.fill();
  // 反光面罩。
  ctx.fillStyle = kart.visor;
  ctx.beginPath();
  ctx.ellipse(headShift, -h * 0.59, w * 0.125, h * 0.09, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.ellipse(headShift - w * 0.04, -h * 0.62, w * 0.045, h * 0.03, -0.3, 0, TAU);
  ctx.fill();

  // 漂移阶段轮胎火星光晕。
  if (kart.drifting && kart.driftTier > 0) {
    const sparkColor = kart.driftTier >= 3 ? "#ff5c8f" : kart.driftTier === 2 ? "#ffd258" : "#6bf7ff";
    const glowSize = w * (0.2 + kart.driftTier * 0.08);
    for (const side of [-0.48, 0.48]) {
      const sg = ctx.createRadialGradient(w * side, h * 0.28, 1, w * side, h * 0.28, glowSize);
      sg.addColorStop(0, "#ffffff");
      sg.addColorStop(0.45, sparkColor);
      sg.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(w * side, h * 0.28, glowSize, 0, TAU);
      ctx.fill();
    }
  }

  // 护盾球。
  if (kart.shieldTimer > 0) {
    const shield = ctx.createRadialGradient(-w * 0.14, -h * 0.3, w * 0.08, 0, -h * 0.2, w * 0.8);
    shield.addColorStop(0, "rgba(235, 255, 255, 0.24)");
    shield.addColorStop(0.7, "rgba(108, 238, 255, 0.18)");
    shield.addColorStop(1, "rgba(108, 238, 255, 0.72)");
    ctx.fillStyle = shield;
    ctx.strokeStyle = "rgba(175, 252, 255, 0.86)";
    ctx.lineWidth = Math.max(1.5, w * 0.035);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.2, w * 0.76, h * 0.86, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  // 受击旋转时的眩晕星环。
  if (kart.spinTimer > 0) {
    for (let i = 0; i < 3; i++) {
      const a = time * 11 + (TAU * i) / 3;
      const sx = Math.cos(a) * w * 0.38;
      const sy = -h * 0.92 + Math.sin(a) * h * 0.14;
      ctx.fillStyle = "#ffe074";
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2.5, w * 0.07), 0, TAU);
      ctx.fill();
    }
  }

  ctx.restore();

  // 头顶简洁标识（仅比赛中显示对手名字，避免发车格标签拥挤）。
  if (race.phase === "ready" || race.phase === "countdown") {
    if (kart.player && w > 20) {
      ctx.save();
      ctx.fillStyle = "#38f2be";
      ctx.beginPath();
      ctx.moveTo(px, py - h * 1.15);
      ctx.lineTo(px - w * 0.14, py - h * 1.38);
      ctx.lineTo(px + w * 0.14, py - h * 1.38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  if (w > 22) {
    ctx.save();
    ctx.textAlign = "center";
    if (kart.player) {
      ctx.fillStyle = "#38f2be";
      ctx.beginPath();
      ctx.moveTo(px, py - h * 1.18);
      ctx.lineTo(px - w * 0.14, py - h * 1.38);
      ctx.lineTo(px + w * 0.14, py - h * 1.38);
      ctx.closePath();
      ctx.fill();
    } else if (proj.w > 78) {
      ctx.fillStyle = "rgba(5, 18, 28, 0.76)";
      roundRect(ctx, px - 22, py - h * 1.46, 44, 15, 4);
      ctx.fill();
      ctx.fillStyle = kart.trim;
      ctx.font = '800 9px "Avenir Next", system-ui, sans-serif';
      ctx.textBaseline = "middle";
      ctx.fillText(kart.name, px, py - h * 1.46 + 7.5);
    }
    ctx.restore();
  }
}

function drawSpeedLines(ctx, width, height, speed, boosting, time) {
  const intensity = boosting ? 0.85 : Math.max(0, (speed - 1250) / 800);
  if (intensity <= 0.05) return;
  ctx.save();
  ctx.strokeStyle = boosting ? "rgba(255, 224, 130, 0.42)" : "rgba(176, 255, 240, 0.24)";
  const cx = width * 0.5;
  const cy = height * 0.52;
  const count = boosting ? 26 : 14;
  for (let i = 0; i < count; i++) {
    const angle = (TAU * i) / count + Math.sin(time * 9 + i) * 0.04;
    const inner = Math.min(width, height) * (0.34 + ((time * 3 + i * 0.27) % 0.18));
    const outer = Math.max(width, height) * 0.72;
    ctx.lineWidth = boosting ? 1.5 + (i % 3) * 0.9 : 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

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

    if (p2.y >= maxY || p2.y >= p1.y) continue;
    drawRoadSegment(ctx, seg, p1, p2, width, time);
    maxY = p2.y;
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
        drawPrism(ctx, lerpProj(seg._p1, seg._p2, t), prism.lane, time, prism.phase);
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
        ctx.fillStyle = part.color;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const karts = kartsBySeg.get(seg.index);
    if (karts) {
      karts.sort((a, b) => wrapZ(b.z - camera.z) - wrapZ(a.z - camera.z));
      for (const kart of karts) {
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
  ctx.strokeStyle = "#ffd268";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(mapX(scStart), mapY(scStart));
  ctx.lineTo(mapX(scEnd), mapY(scEnd));
  ctx.stroke();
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
