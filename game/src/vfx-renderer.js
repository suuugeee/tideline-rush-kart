// 绘制加速时的外围速度线。
import { TAU } from "./render-primitives.js";

export function drawSpeedLines(ctx, width, height, speed, boosting, time) {
  const intensity = boosting ? 0.7 : Math.max(0, (speed - 1250) / 950);
  if (intensity <= 0.05) return;
  ctx.save();
  ctx.strokeStyle = boosting ? "rgba(255, 231, 167, 0.34)" : "rgba(176, 255, 240, 0.17)";
  const cx = width * 0.5;
  const cy = height * 0.52;
  const count = boosting ? 18 : 8;
  for (let i = 0; i < count; i++) {
    const angle = (TAU * i) / count + Math.sin(time * 9 + i) * 0.04;
    const inner = Math.min(width, height) * (0.44 + ((time * 3 + i * 0.27) % 0.12));
    const outer = Math.max(width, height) * 0.68;
    ctx.lineWidth = boosting ? 1.3 + (i % 3) * 0.55 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}
