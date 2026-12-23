// 绘制可拾取棱晶、地雷与追踪飞镖。
import { TAU } from "./render-primitives.js";

export function drawPrism(ctx, proj, lane, time, phase, itemId = "sunspark") {
  const styles = {
    sunspark: { tint: "#ffbd4d", glow: "rgba(255, 186, 62, 0.7)", accent: "#fff3bd" },
    pearlVeil: { tint: "#4ddff4", glow: "rgba(79, 224, 255, 0.65)", accent: "#e7feff" },
    wakeMine: { tint: "#ff7163", glow: "rgba(255, 110, 94, 0.65)", accent: "#ffe2a0" },
    riptideDart: { tint: "#ff965f", glow: "rgba(255, 151, 97, 0.68)", accent: "#e8ffff" },
    tidalSurge: { tint: "#54e7b8", glow: "rgba(82, 238, 188, 0.68)", accent: "#fff0a9" },
  };
  const style = styles[itemId] || styles.sunspark;
  const px = proj.x + proj.w * lane;
  const size = Math.min(54, Math.max(8, proj.w * 0.085));
  const bob = Math.sin(time * 3.8 + phase) * size * 0.24;
  const py = proj.y - size * 1.45 + bob;

  ctx.save();
  ctx.fillStyle = style.glow;
  ctx.beginPath();
  ctx.ellipse(px, proj.y - 2, size * 0.85, size * 0.24, 0, 0, TAU);
  ctx.fill();

  const halo = ctx.createRadialGradient(px, py, 2, px, py, size * 1.7);
  halo.addColorStop(0, style.glow);
  halo.addColorStop(1, "rgba(128, 255, 232, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(px, py, size * 1.7, 0, TAU);
  ctx.fill();

  ctx.translate(px, py);
  ctx.rotate(time * 0.8 + phase);
  ctx.fillStyle = style.tint;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.76, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.76, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#fff7d8";
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.72);
  ctx.lineTo(size * 0.26, -size * 0.06);
  ctx.lineTo(0, size * 0.3);
  ctx.lineTo(-size * 0.34, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#12364a";
  ctx.strokeStyle = style.accent;
  ctx.lineWidth = Math.max(1.8, size * 0.11);
  ctx.lineJoin = "round";
  if (itemId === "pearlVeil") {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.45);
    ctx.lineTo(size * 0.4, -size * 0.22);
    ctx.lineTo(size * 0.32, size * 0.26);
    ctx.lineTo(0, size * 0.5);
    ctx.lineTo(-size * 0.32, size * 0.26);
    ctx.lineTo(-size * 0.4, -size * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (itemId === "wakeMine") {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.27, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const angle = (TAU * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * size * 0.26, Math.sin(angle) * size * 0.26);
      ctx.lineTo(Math.cos(angle) * size * 0.46, Math.sin(angle) * size * 0.46);
      ctx.stroke();
    }
  } else if (itemId === "riptideDart") {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.48);
    ctx.lineTo(size * 0.34, size * 0.38);
    ctx.lineTo(0, size * 0.18);
    ctx.lineTo(-size * 0.34, size * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(size * 0.04, -size * 0.48);
    ctx.lineTo(-size * 0.28, size * 0.02);
    ctx.lineTo(-size * 0.02, size * 0.02);
    ctx.lineTo(-size * 0.12, size * 0.44);
    ctx.lineTo(size * 0.3, -size * 0.11);
    ctx.lineTo(size * 0.06, -size * 0.11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMine(ctx, proj, mine, time) {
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

export function drawDart(ctx, proj, dart, time) {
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
