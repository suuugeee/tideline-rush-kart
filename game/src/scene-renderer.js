// 绘制天光、路面、护栏与海岛地标。
import { PALETTE } from "./constants.js";
import { TAU, roundRect, quad } from "./render-primitives.js";
import { track } from "./track.js";

export function drawSky(ctx, width, height, horizonY, time, scrollX) {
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

  // 岸外细碎白浪给海面增加亮点，同时保留赛道主体的对比度。
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const y = horizonY + 26 + (i % 7) * 24 + Math.sin(time * 1.8 + i) * 4;
    const x = side < 0 ? 12 + (i * 37) % (width * 0.22) : width * 0.78 + (i * 31) % (width * 0.2);
    ctx.strokeStyle = `rgba(226, 255, 250, ${(0.34 - (i % 4) * 0.045).toFixed(2)})`;
    ctx.lineWidth = i % 3 === 0 ? 2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + side * 18, y - 2, x + side * 42, y + 1);
    ctx.stroke();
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

export function drawRoadGround(ctx, seg, p1, p2, width, time) {
  const groundColor = seg.isBridge ? PALETTE.waterA : seg.theme === "garden" ? PALETTE.sandA : PALETTE.grassA;
  ctx.fillStyle = groundColor;
  ctx.fillRect(-160, p2.y, width + 320, p1.y - p2.y + 1.5);
  if (seg.isBridge) {
    // 海水反光碎波与桥梁暗影。
    if (seg.index % 3 === 0) {
      ctx.fillStyle = "rgba(130, 240, 232, 0.11)";
      const shimmerW = p1.w * 3.2;
      const sx = p1.x + Math.sin(time * 2 + seg.index * 0.5) * 28;
      ctx.fillRect(sx - shimmerW * 0.5, p2.y, shimmerW, Math.max(1.5, (p1.y - p2.y) * 0.5));
    }
    // 桥墩阴影与桥面厚边。
    quad(ctx, p1.x - p1.w * 1.18, p1.y + p1.w * 0.04, p1.x + p1.w * 1.18, p1.y + p1.w * 0.04, p2.x + p2.w * 1.18, p2.y + p2.w * 0.04, p2.x - p2.w * 1.18, p2.y + p2.w * 0.04, "#0d293a");
  }
}

export function drawRoadSegment(ctx, seg, p1, p2, width, time) {
  const curbLight = seg.index % 2 === 0;
  const materialTone = Math.floor(seg.index / 8) % 2 === 0;

  // 秘密沙洲近道在 Moon Pool 弯道内侧分支展开。
  if (seg.hasShortcut) {
    const sMin = seg.shortcutLaneMin;
    const sMax = seg.shortcutLaneMax;
    const scColor = materialTone ? PALETTE.shortcutA : PALETTE.shortcutB;
    quad(
      ctx,
      p1.x + p1.w * sMin, p1.y,
      p1.x + p1.w * sMax, p1.y,
      p2.x + p2.w * sMax, p2.y,
      p2.x + p2.w * sMin, p2.y,
      scColor
    );
    // 两侧灯带把沙洲捷径从主路肩边清楚分开。
    for (const [edge, color] of [[sMin, "#56f5d5"], [sMax, "#fff1c7"]]) {
      quad(
        ctx,
        p1.x + p1.w * (edge - 0.045), p1.y,
        p1.x + p1.w * (edge + 0.045), p1.y,
        p2.x + p2.w * (edge + 0.045), p2.y,
        p2.x + p2.w * (edge - 0.045), p2.y,
        color
      );
    }
  }

  // 路面主投影边框与红白路肩。
  const rumbleW1 = p1.w * 0.16;
  const rumbleW2 = p2.w * 0.16;
  const rumbleColor = curbLight ? PALETTE.rumbleA : PALETTE.rumbleB;
  const roadColor = seg.isBridge
    ? PALETTE.bridgeDeckA
    : PALETTE.asphaltA;

  quad(ctx, p1.x - p1.w - rumbleW1, p1.y, p1.x + p1.w + rumbleW1, p1.y, p2.x + p2.w + rumbleW2, p2.y, p2.x - p2.w - rumbleW2, p2.y, rumbleColor);
  quad(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, roadColor);

  // 固定种子的细小沥青颗粒和轮迹高光，避免每帧闪烁的随机噪点。
  if (seg.index % 2 === 0) {
    const seed = Math.sin(seg.index * 12.9898) * 43758.5453;
    for (let i = 0; i < 4; i++) {
      const hash = Math.sin(seed + i * 78.233) * 43758.5453;
      const along = 0.2 + (hash - Math.floor(hash)) * 0.62;
      const lane = -0.8 + i * 0.51;
      const roadHalf = p1.w + (p2.w - p1.w) * along;
      const centerX = p1.x + (p2.x - p1.x) * along;
      const y = p1.y + (p2.y - p1.y) * along;
      const fleck = Math.max(1, roadHalf * 0.006);
      ctx.fillStyle = i % 2 === 0 ? "rgba(233, 249, 248, 0.18)" : "rgba(10, 35, 49, 0.17)";
      ctx.fillRect(centerX + roadHalf * lane, y, fleck, Math.max(1, fleck * 0.42));
    }
  }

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
  if (Math.floor(seg.index / 2) % 2 === 0) {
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

function drawStartGate(ctx, proj, race) {
  const gateScale = Math.min(proj.w, 280);
  const halfSpan = gateScale * 1.14;
  const height = gateScale * 0.86;
  const pillarW = Math.max(4, gateScale * 0.13);
  const beamH = Math.max(8, gateScale * 0.22);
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
  const bannerScale = Math.min(proj.w, 240);
  const halfSpan = bannerScale * 1.12;
  const height = bannerScale * 0.72;
  const beamH = Math.max(8, bannerScale * 0.18);
  const pillarW = Math.max(3, bannerScale * 0.09);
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
  const archScale = Math.min(proj.w, 250);
  const halfSpan = archScale * 1.16;
  ctx.save();
  ctx.strokeStyle = "rgba(104, 240, 224, 0.72)";
  ctx.lineWidth = Math.max(2, archScale * 0.05);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, halfSpan, Math.PI, 0, false);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 220, 152, 0.5)";
  ctx.lineWidth = Math.max(1, archScale * 0.02);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, Math.max(1, halfSpan - archScale * 0.06), Math.PI, 0, false);
  ctx.stroke();
  ctx.restore();
}

function drawShortcutGate(ctx, proj, time) {
  const centerX = proj.x + proj.w * -1.48;
  const span = Math.max(18, Math.min(230, proj.w * 0.42));
  const postW = Math.max(4, span * 0.11);
  const height = Math.max(22, span * 0.68);
  const topY = proj.y - height;
  const pulse = 0.7 + Math.sin(time * 4) * 0.3;

  ctx.save();
  ctx.shadowColor = `rgba(255, 213, 103, ${pulse.toFixed(2)})`;
  ctx.shadowBlur = span * 0.16;
  ctx.fillStyle = "#153d4d";
  ctx.fillRect(centerX - span * 0.5, topY, postW, height);
  ctx.fillRect(centerX + span * 0.5 - postW, topY, postW, height);
  ctx.fillStyle = "#ffd36e";
  ctx.fillRect(centerX - span * 0.5, topY, span, Math.max(5, postW * 0.8));
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(13, 44, 57, 0.92)";
  roundRect(ctx, centerX - span * 0.46, topY + postW, span * 0.92, height * 0.3, postW * 0.35);
  ctx.fill();
  ctx.strokeStyle = "#ffe8ad";
  ctx.lineWidth = Math.max(1, postW * 0.12);
  ctx.stroke();
  if (span > 32) {
    ctx.fillStyle = "#fff8df";
    ctx.font = `900 ${Math.max(6, Math.round(postW * 0.48))}px "Avenir Next", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TIDAL CUT", centerX, topY + postW + height * 0.15);
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? "#43f3cd" : "#ff735f";
    ctx.beginPath();
    ctx.arc(centerX + side * span * 0.5, proj.y - height * 0.14, Math.max(2, postW * 0.22), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawShortcutArrow(ctx, proj, prop, time) {
  const centerX = proj.x + proj.w * prop.offset;
  const y = proj.y - Math.max(1, proj.w * 0.012);
  const size = Math.max(5, proj.w * 0.075);
  ctx.save();
  ctx.strokeStyle = time % 1.2 < 0.6 ? "#fff0b4" : "#ffd05f";
  ctx.lineWidth = Math.max(1.6, size * 0.17);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = -1; i <= 1; i++) {
    const x = centerX + i * size * 0.78;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.32, y - size * 0.24);
    ctx.lineTo(x + size * 0.12, y);
    ctx.lineTo(x - size * 0.32, y + size * 0.24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShortcutRamp(ctx, proj, time) {
  const centerX = proj.x + proj.w * -1.52;
  const width = Math.max(12, Math.min(240, proj.w * 0.58));
  const rise = Math.max(7, proj.w * 0.15);
  ctx.save();
  ctx.shadowColor = "#ffca65";
  ctx.shadowBlur = Math.min(18, width * 0.12);
  ctx.fillStyle = "#d98f58";
  ctx.beginPath();
  ctx.moveTo(centerX - width * 0.5, proj.y);
  ctx.lineTo(centerX + width * 0.5, proj.y);
  ctx.lineTo(centerX + width * 0.34, proj.y - rise);
  ctx.lineTo(centerX - width * 0.38, proj.y - rise * 0.74);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = time % 0.7 < 0.35 ? "#fff4be" : "#ffdc70";
  ctx.lineWidth = Math.max(1, width * 0.04);
  for (let i = -1; i <= 1; i++) {
    const x = centerX + i * width * 0.22;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.07, proj.y - rise * 0.5);
    ctx.lineTo(x + width * 0.04, proj.y - rise * 0.5);
    ctx.lineTo(x + width * 0.04, proj.y - rise * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawProp(ctx, prop, proj, time, race) {
  if (prop.type === "shortcutGate") { drawShortcutGate(ctx, proj, time); return; }
  if (prop.type === "shortcutArrow") { drawShortcutArrow(ctx, proj, prop, time); return; }
  if (prop.type === "shortcutRamp") { drawShortcutRamp(ctx, proj, time); return; }
  if (prop.type === "startGate") { drawStartGate(ctx, proj, race); return; }
  if (prop.type === "banner") { drawBanner(ctx, proj, prop.text); return; }
  if (prop.type === "bridgeArch") { drawBridgeArch(ctx, proj); return; }

  const px = proj.x + proj.w * prop.offset;
  const py = proj.y;
  const unit = Math.min(78, proj.w * 0.16 * (prop.scale || 1));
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
