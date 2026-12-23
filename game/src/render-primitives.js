// Canvas 投影、路径和圆角矩形等通用绘制原语。
export const TAU = Math.PI * 2;

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

export function projectPoint(worldX, worldY, worldZ, camX, camY, camZ, depth, width, height, roadWidth) {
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

export function lerpProj(p1, p2, t) {
  if (!p1) return p2;
  if (!p2) return p1;
  return {
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t,
    w: p1.w + (p2.w - p1.w) * t,
    scale: p1.scale + (p2.scale - p1.scale) * t,
  };
}
