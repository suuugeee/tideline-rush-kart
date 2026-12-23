// 绘制带车壳、尾翼、驾驶员与反馈特效的卡丁车。
import { TAU, roundRect } from "./render-primitives.js";

export function drawKartSprite(ctx, proj, kart, time, race) {
  const px = proj.x + proj.w * kart.x;
  const w = Math.max(12, proj.w * 0.21);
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
    const sparkColor = kart.driftTier >= 3 ? "#b86cff" : kart.driftTier === 2 ? "#ff9f43" : "#61e9ff";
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
