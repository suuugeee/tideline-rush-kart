import { ROAD_WIDTH, WORLD, locationAt, pointAt, track } from "./track.js";

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function traceTrack(ctx, offset = 0) {
  ctx.beginPath();
  for (let index = 0; index <= track.samples.length; index++) {
    const sample = track.samples[index % track.samples.length];
    const next = track.samples[(index + 1) % track.samples.length];
    const dx = next.x - sample.x;
    const dy = next.y - sample.y;
    const length = Math.hypot(dx, dy) || 1;
    const x = sample.x - dy / length * offset;
    const y = sample.y + dx / length * offset;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawWater(ctx, time) {
  const ocean = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  ocean.addColorStop(0, "#082b3a");
  ocean.addColorStop(.45, "#0a3b46");
  ocean.addColorStop(1, "#071c30");
  ctx.fillStyle = ocean;
  ctx.fillRect(-1200, -900, WORLD.width + 2400, WORLD.height + 1800);
  ctx.save();
  ctx.globalAlpha = .26;
  ctx.strokeStyle = "#65d8ca";
  ctx.lineWidth = 1;
  for (let index = 0; index < 32; index++) {
    const x = ((index * 197 + time * 6) % 2350) - 340;
    const y = ((index * 127 + 83) % 1440) - 250;
    const length = 25 + (index % 5) * 17;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length * .5, y - 8, x + length, y);
    ctx.stroke();
  }
  ctx.restore();
  for (let index = 0; index < 84; index++) {
    const x = (index * 239 + 83) % 1770 - 80;
    const y = (index * 149 + 31) % 1150 - 60;
    const pulse = .35 + .65 * Math.abs(Math.sin(time * .7 + index * .71));
    ctx.fillStyle = "rgba(133,244,223," + (pulse * .48) + ")";
    ctx.beginPath();
    ctx.arc(x, y, index % 7 === 0 ? 2.4 : 1.1, 0, TAU);
    ctx.fill();
  }
}

function drawIsland(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(0,12,25,.72)";
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = 18;
  ctx.beginPath();
  ctx.moveTo(156, 425);
  ctx.bezierCurveTo(188, 260, 365, 105, 579, 105);
  ctx.bezierCurveTo(790, 89, 1099, 121, 1279, 194);
  ctx.bezierCurveTo(1451, 269, 1497, 419, 1445, 614);
  ctx.bezierCurveTo(1399, 794, 1197, 887, 1032, 886);
  ctx.bezierCurveTo(824, 934, 643, 904, 477, 901);
  ctx.bezierCurveTo(276, 889, 163, 742, 149, 592);
  ctx.closePath();
  const sand = ctx.createLinearGradient(80, 140, 1420, 920);
  sand.addColorStop(0, "#598575");
  sand.addColorStop(.4, "#315d59");
  sand.addColorStop(1, "#264b55");
  ctx.fillStyle = sand;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = .18;
  ctx.strokeStyle = "#9dedc1";
  ctx.lineWidth = 2;
  for (let index = 0; index < 100; index++) {
    const x = 205 + (index * 113) % 1220;
    const y = 167 + (index * 73) % 712;
    ctx.beginPath();
    ctx.arc(x, y, 4 + index % 8, Math.PI * .2, Math.PI * 1.1);
    ctx.stroke();
  }
  ctx.restore();
  drawShallowPools(ctx);
}

function drawShallowPools(ctx) {
  const pools = [[402,401,46,17,.3],[579,661,32,13,-.5],[1114,587,61,20,.22],[1196,374,27,12,-.6],[381,638,24,11,.2],[1040,309,30,10,-.4]];
  for (const pool of pools) {
    ctx.save();
    ctx.translate(pool[0], pool[1]);
    ctx.rotate(pool[4]);
    ctx.fillStyle = "rgba(20,193,187,.17)";
    ctx.strokeStyle = "rgba(110,245,218,.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, pool[2], pool[3], 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawLighthouse(ctx, time) {
  ctx.save();
  const beam = ctx.createRadialGradient(830, 504, 14, 830, 504, 188);
  beam.addColorStop(0, "rgba(255,218,145,.24)");
  beam.addColorStop(.45, "rgba(255,218,145,.08)");
  beam.addColorStop(1, "rgba(255,218,145,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(830, 504);
  ctx.arc(830, 504, 191, time * .14 - .68, time * .14 + .68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(17,39,43,.34)";
  ctx.beginPath();
  ctx.ellipse(830, 506, 104, 72, -.14, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,205,122,.33)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(830, 506, 89, 58, -.14, 0, TAU);
  ctx.stroke();
  ctx.save();
  ctx.translate(830, 504);
  ctx.rotate(-.12);
  ctx.shadowColor = "#ffd18b";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#f2c487";
  ctx.fillRect(-13, -33, 26, 63);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#b86e63";
  ctx.fillRect(-18, -39, 36, 11);
  ctx.fillStyle = "#ffe7ac";
  ctx.fillRect(-11, -25, 22, 12);
  ctx.fillStyle = "#102b35";
  ctx.fillRect(-2, 3, 4, 24);
  ctx.fillStyle = "#f4d99f";
  ctx.beginPath();
  ctx.moveTo(0, -55);
  ctx.lineTo(8, -39);
  ctx.lineTo(-8, -39);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#d9e3cc";
  ctx.font = "800 11px Avenir Next, sans-serif";
  ctx.textAlign = "center";
  ctx.letterSpacing = "2px";
  ctx.fillText("LANTERN HOUSE", 830, 596);
  ctx.fillStyle = "rgba(194,225,209,.67)";
  ctx.font = "700 7px Avenir Next, sans-serif";
  ctx.fillText("TIDE SIGNAL / 04", 830, 608);
  ctx.restore();
}

function drawCrystals(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (let index = 0; index < 9; index++) {
    const angle = index * 2.399;
    const radius = 19 + (index % 3) * 9;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius * .64;
    const height = 19 + (index * 7) % 20;
    ctx.fillStyle = "rgba(2,29,37,.48)";
    ctx.beginPath();
    ctx.ellipse(px, py + 9, 9, 4, 0, 0, TAU);
    ctx.fill();
    ctx.shadowColor = index % 2 ? "#79f3d5" : "#61dfff";
    ctx.shadowBlur = 11 + Math.sin(time * 2 + index) * 3;
    ctx.fillStyle = index % 2 ? "#55d9ba" : "#5fbee2";
    ctx.beginPath();
    ctx.moveTo(px - 5, py + 9);
    ctx.lineTo(px - 2, py - height * .55);
    ctx.lineTo(px + 1, py - height);
    ctx.lineTo(px + 6, py + 8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawGrove(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (let index = 0; index < 6; index++) {
    const angle = index * 2.4;
    const px = Math.cos(angle) * 27;
    const py = Math.sin(angle) * 20;
    const radius = 13 + (index % 3) * 3;
    ctx.fillStyle = "rgba(2,23,31,.38)";
    ctx.beginPath();
    ctx.ellipse(px + 3, py + 9, radius + 5, radius * .68, 0, 0, TAU);
    ctx.fill();
    const leaf = ctx.createRadialGradient(px - 4, py - 6, 1, px, py, radius + 6);
    leaf.addColorStop(0, index % 2 ? "#8ce6b7" : "#4ea98f");
    leaf.addColorStop(1, "#1d615e");
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(px, py, radius + Math.sin(time + index) * .6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(198,255,213,.37)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px - 2, py - 2, radius * .58, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScenery(ctx, time) {
  drawLighthouse(ctx, time);
  drawCrystals(ctx, 610, 475, 1.1, time);
  drawCrystals(ctx, 1035, 360, .7, time);
  drawGrove(ctx, 1090, 450, 1.1, time);
  drawGrove(ctx, 480, 605, .9, time);
  ctx.save();
  ctx.translate(1010, 570);
  ctx.fillStyle = "rgba(12,48,61,.55)";
  ctx.strokeStyle = "rgba(107,220,209,.58)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 64, 36, .18, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = .5;
  ctx.strokeStyle = "#83f0df";
  ctx.lineWidth = 2;
  for (let index = 0; index < 3; index++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 + index * 13, 12 + index * 7, .18, .25, Math.PI * 1.72);
    ctx.stroke();
  }
  ctx.restore();
  const labels = [{x:634,y:431,t:"GLASS GARDEN",s:"REED LIGHTS"},{x:1036,y:628,t:"MOON POOL",s:"LOW TIDE"},{x:1104,y:320,t:"LANTERN BEND",s:"INSIDE LINE"}];
  for (const label of labels) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(211,238,224,.75)";
    ctx.font = "800 8px Avenir Next, sans-serif";
    ctx.letterSpacing = "1.8px";
    ctx.fillText(label.t, label.x, label.y);
    ctx.fillStyle = "rgba(161,203,194,.48)";
    ctx.font = "700 6px Avenir Next, sans-serif";
    ctx.fillText(label.s, label.x, label.y + 11);
    ctx.restore();
  }
}

function drawBarriers(ctx) {
  for (let index = 0; index < track.samples.length; index += 14) {
    const sample = track.samples[index];
    const next = track.samples[(index + 1) % track.samples.length];
    const dx = next.x - sample.x;
    const dy = next.y - sample.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    for (const side of [-1, 1]) {
      const x = sample.x + nx * side * (ROAD_WIDTH * .69);
      const y = sample.y + ny * side * (ROAD_WIDTH * .69);
      ctx.fillStyle = "rgba(5,21,31,.53)";
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 4, 5, 3, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = index % 28 === 0 ? "#ffc879" : "#87c9b9";
      ctx.beginPath();
      ctx.arc(x, y, index % 28 === 0 ? 3.8 : 2.6, 0, TAU);
      ctx.fill();
    }
  }
}

function drawStartGate(ctx) {
  const point = pointAt(0);
  const left = { x: point.x - point.normalX * (ROAD_WIDTH * .72), y: point.y - point.normalY * (ROAD_WIDTH * .72) };
  const right = { x: point.x + point.normalX * (ROAD_WIDTH * .72), y: point.y + point.normalY * (ROAD_WIDTH * .72) };
  const start = { x: point.x - point.normalX * (ROAD_WIDTH * .46), y: point.y - point.normalY * (ROAD_WIDTH * .46) };
  const end = { x: point.x + point.normalX * (ROAD_WIDTH * .46), y: point.y + point.normalY * (ROAD_WIDTH * .46) };
  ctx.save();
  ctx.strokeStyle = "#13293a";
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
  ctx.strokeStyle = "#75efc2";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
  for (let index = 0; index < 13; index++) {
    const ratio = index / 12;
    const x = start.x + (end.x - start.x) * ratio;
    const y = start.y + (end.y - start.y) * ratio;
    ctx.fillStyle = index % 2 ? "#eff7e8" : "#1a2837";
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, TAU);
    ctx.fill();
  }
  for (const post of [left, right]) {
    ctx.fillStyle = "#172d3b";
    roundRect(ctx, post.x - 8, post.y - 19, 16, 38, 3);
    ctx.fill();
    ctx.fillStyle = "#f1cb87";
    ctx.fillRect(post.x - 5, post.y - 14, 10, 5);
    ctx.fillStyle = "#7ff1ce";
    ctx.fillRect(post.x - 4, post.y + 3, 8, 8);
  }
  ctx.save();
  ctx.translate(point.x + point.normalX * 103, point.y + point.normalY * 103);
  ctx.rotate(point.tangent);
  ctx.fillStyle = "#c4dbca";
  ctx.font = "900 9px Avenir Next, sans-serif";
  ctx.textAlign = "center";
  ctx.letterSpacing = "2px";
  ctx.fillText("START / FINISH", 0, 0);
  ctx.restore();
  ctx.restore();
}

function drawRoad(ctx, time) {
  ctx.save();
  ctx.shadowColor = "rgba(0,12,25,.72)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 13;
  traceTrack(ctx);
  ctx.strokeStyle = "#163844";
  ctx.lineWidth = ROAD_WIDTH + 26;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
  traceTrack(ctx);
  ctx.strokeStyle = "#7ea294";
  ctx.lineWidth = ROAD_WIDTH + 12;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  traceTrack(ctx);
  ctx.strokeStyle = "#183447";
  ctx.lineWidth = ROAD_WIDTH;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  traceTrack(ctx);
  const road = ctx.createLinearGradient(180, 180, 1390, 865);
  road.addColorStop(0, "#26394c");
  road.addColorStop(.49, "#202f42");
  road.addColorStop(1, "#192a3c");
  ctx.strokeStyle = road;
  ctx.lineWidth = ROAD_WIDTH - 14;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.save();
  ctx.lineWidth = 11;
  for (let index = 0; index < track.samples.length; index += 8) {
    const sample = track.samples[index];
    const next = track.samples[(index + 3) % track.samples.length];
    const color = Math.floor(index / 6) % 2 ? "#e8c79e" : "#f17d71";
    for (const side of [-1, 1]) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(sample.x + sample.normalX * side * ROAD_WIDTH * .47, sample.y + sample.normalY * side * ROAD_WIDTH * .47);
      ctx.lineTo(next.x + next.normalX * side * ROAD_WIDTH * .47, next.y + next.normalY * side * ROAD_WIDTH * .47);
      ctx.stroke();
    }
  }
  ctx.restore();
  traceTrack(ctx, -ROAD_WIDTH * .45);
  ctx.strokeStyle = "rgba(156,244,208,.48)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  traceTrack(ctx, ROAD_WIDTH * .45);
  ctx.strokeStyle = "rgba(156,244,208,.48)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  ctx.lineWidth = 2;
  ctx.setLineDash([27, 31]);
  ctx.lineDashOffset = -time * 30;
  traceTrack(ctx);
  ctx.strokeStyle = "rgba(224,242,223,.22)";
  ctx.stroke();
  ctx.restore();
  drawBarriers(ctx);
  drawStartGate(ctx);
}

function drawPickup(ctx, pickup, raceTime) {
  const available = raceTime >= pickup.readyAt;
  const position = locationAt(pickup.distance, pickup.lane);
  const spin = raceTime * 1.6 + pickup.phase;
  const pulse = .8 + Math.sin(raceTime * 4 + pickup.phase) * .15;
  ctx.save();
  ctx.translate(position.x, position.y - 8 + Math.sin(raceTime * 2.4 + pickup.phase) * 3);
  ctx.rotate(spin);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = available ? "#75f3d2" : "#203b41";
  ctx.shadowBlur = available ? 18 : 0;
  ctx.fillStyle = available ? "rgba(39,205,174,.72)" : "rgba(38,63,70,.3)";
  ctx.strokeStyle = available ? "#b3ffe0" : "rgba(184,212,203,.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(15, -8);
  ctx.lineTo(13, 12);
  ctx.lineTo(0, 20);
  ctx.lineTo(-13, 12);
  ctx.lineTo(-15, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ecfff4";
  ctx.font = "900 14px Avenir Next, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✧", 0, 1);
  ctx.restore();
  ctx.fillStyle = "rgba(142,230,208,.68)";
  ctx.font = "800 6px Avenir Next, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PRISM", position.x, position.y + 27);
}

function drawKart(ctx, kart, race, time, isPlayer) {
  const pos = locationAt(kart.progress, kart.lane);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(pos.tangent);
  const speedPulse = Math.min(1, kart.speed / 370);
  ctx.fillStyle = "rgba(1,11,18,.42)";
  ctx.beginPath();
  ctx.ellipse(1, 8, 31, 20, 0, 0, TAU);
  ctx.fill();
  if (kart.boost > 0) {
    const flameLength = 13 + 12 * Math.abs(Math.sin(time * 15 + kart.progress));
    const flame = ctx.createLinearGradient(-35, 0, -55 - flameLength, 0);
    flame.addColorStop(0, "#f8ffc8");
    flame.addColorStop(.35, "#ffc879");
    flame.addColorStop(1, "rgba(255,116,94,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-23, -6);
    ctx.lineTo(-40 - flameLength, 0);
    ctx.lineTo(-23, 6);
    ctx.closePath();
    ctx.fill();
  } else if (speedPulse > .48) {
    ctx.fillStyle = "rgba(117,239,202,.72)";
    ctx.beginPath();
    ctx.moveTo(-21, -4);
    ctx.lineTo(-31 - speedPulse * 6, 0);
    ctx.lineTo(-21, 4);
    ctx.closePath();
    ctx.fill();
  }
  for (const wx of [-14, 13]) {
    for (const wy of [-14, 13]) {
      ctx.fillStyle = "#07141c";
      roundRect(ctx, wx - 5, wy - 4, 12, 8, 2);
      ctx.fill();
      ctx.fillStyle = "rgba(189,225,214,.22)";
      ctx.fillRect(wx, wy - 3, 2, 6);
    }
  }
  const shell = ctx.createLinearGradient(-21, -15, 20, 15);
  shell.addColorStop(0, kart.trim);
  shell.addColorStop(.25, kart.color);
  shell.addColorStop(1, isPlayer ? "#129c84" : kart.color);
  ctx.fillStyle = shell;
  ctx.shadowColor = isPlayer ? "rgba(117,255,208,.56)" : "rgba(5,14,20,.26)";
  ctx.shadowBlur = isPlayer ? 10 : 4;
  roundRect(ctx, -23, -12, 47, 24, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(10,34,44,.88)";
  roundRect(ctx, -7, -9, 18, 18, 6);
  ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath();
  ctx.ellipse(7, 0, 5.4, 5.7, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#071c24";
  ctx.beginPath();
  ctx.arc(9, 0, 2.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#fff1bd";
  ctx.beginPath();
  ctx.ellipse(20, -6.7, 3, 2.1, .2, 0, TAU);
  ctx.ellipse(20, 6.7, 3, 2.1, -.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = isPlayer ? "#0b725f" : "rgba(9,25,33,.72)";
  roundRect(ctx, -22, -4, 5, 8, 2);
  ctx.fill();
  if (kart.shield > 0) {
    ctx.strokeStyle = "rgba(137,234,255,.84)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#89eaff";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(0, 0, 37, 27, 0, 0, TAU);
    ctx.stroke();
  }
  if (isPlayer) {
    ctx.fillStyle = "rgba(3,18,26,.86)";
    roundRect(ctx, -14, -30, 28, 12, 3);
    ctx.fill();
    ctx.fillStyle = "#a9ffe0";
    ctx.textAlign = "center";
    ctx.font = "900 7px Avenir Next, sans-serif";
    ctx.letterSpacing = "1px";
    ctx.fillText("NYX · YOU", 0, -21);
  } else if (Math.abs(kart.progress - race.karts[0].progress) < 260) {
    ctx.fillStyle = "rgba(8,23,32,.73)";
    ctx.font = "800 6px Avenir Next, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(kart.name, 0, -22);
  }
  ctx.restore();
}

function drawGrid(race, ctx, time) {
  for (const kart of race.karts) drawKart(ctx, kart, race, time, kart.player);
  if (race.phase === "ready") {
    const point = pointAt(0);
    ctx.save();
    ctx.translate(point.x - point.normalY * 125, point.y + point.normalX * 125);
    ctx.rotate(point.tangent);
    ctx.fillStyle = "rgba(8,24,32,.8)";
    roundRect(ctx, -62, -10, 124, 20, 3);
    ctx.fillStyle = "#c3e1d4";
    ctx.textAlign = "center";
    ctx.font = "900 8px Avenir Next, sans-serif";
    ctx.letterSpacing = "1.4px";
    ctx.fillText("GRID / LUMEN LOOP", 0, 3);
    ctx.restore();
  }
}

function drawEffects(ctx, race) {
  for (const spark of race.sparks) {
    const fraction = spark.age / spark.life;
    ctx.globalAlpha = 1 - fraction;
    ctx.fillStyle = spark.color;
    ctx.shadowColor = spark.color;
    ctx.shadowBlur = 8 * (1 - fraction);
    ctx.beginPath();
    ctx.arc(spark.x, spark.y - fraction * 9, spark.size * (1 - fraction * .45), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  for (const effect of race.itemEffects) {
    const fraction = effect.age / 1.1;
    const radius = 14 + fraction * (effect.type === "mine" ? 40 : 55);
    ctx.globalAlpha = 1 - fraction;
    ctx.strokeStyle = effect.color;
    ctx.lineWidth = 4 * (1 - fraction) + 1;
    ctx.shadowColor = effect.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, radius, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawSpeedLines(ctx, width, height, speed, drift, time) {
  const intensity = Math.max(0, speed / 490) + drift * .18;
  if (intensity < .15) return;
  ctx.save();
  ctx.globalAlpha = Math.min(.36, intensity * .25);
  ctx.strokeStyle = drift > .65 ? "#ffc879" : "#b2fff0";
  ctx.lineWidth = 1;
  for (let index = 0; index < 22; index++) {
    const y = (index * 77 + time * 170) % height;
    const side = index % 2 ? -1 : 1;
    const x = side < 0 ? 0 : width;
    const length = 17 + (index * 29) % 42;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * length, y + (index % 3 - 1) * 7);
    ctx.stroke();
  }
  ctx.restore();
}

function renderWorld(ctx, race, width, height, time) {
  const player = race.karts[0];
  const overview = race.phase === "ready";
  const cameraTarget = locationAt(player.progress, player.lane);
  const scale = overview ? Math.min((width - 45) / WORLD.width, (height - 65) / WORLD.height) : Math.max(.67, Math.min(1.04, width / 1190));
  const targetX = overview ? WORLD.width / 2 : cameraTarget.x + Math.cos(cameraTarget.tangent) * 112;
  const targetY = overview ? WORLD.height / 2 : cameraTarget.y + Math.sin(cameraTarget.tangent) * 112;
  ctx.save();
  ctx.translate(width / 2, height * (overview ? .53 : .55));
  ctx.scale(scale, scale);
  ctx.translate(-targetX, -targetY);
  drawWater(ctx, time);
  drawIsland(ctx);
  drawScenery(ctx, time);
  drawRoad(ctx, time);
  for (const pickup of race.pickups) drawPickup(ctx, pickup, race.elapsed);
  if (race.phase === "ready" || race.phase === "countdown") drawGrid(race, ctx, time);
  else {
    for (const kart of race.karts) if (!kart.player) drawKart(ctx, kart, race, time, false);
    drawKart(ctx, player, race, time, true);
  }
  drawEffects(ctx, race);
  ctx.restore();
  drawSpeedLines(ctx, width, height, player.speed, player.drift, time);
  if (race.eventTimer > 0 && race.eventText && race.phase === "racing") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "900 12px Avenir Next, sans-serif";
    ctx.letterSpacing = "2px";
    ctx.fillStyle = "rgba(221,255,240,.93)";
    ctx.shadowColor = "rgba(24,251,192,.42)";
    ctx.shadowBlur = 16;
    ctx.fillText(race.eventText, width / 2, height * .33);
    ctx.restore();
  }
}

export function drawMiniMap(ctx, race) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.clearRect(0, 0, width, height);
  const scale = Math.min((width - 36) / WORLD.width, (height - 28) / WORLD.height);
  ctx.save();
  ctx.translate(width / 2 - WORLD.width * scale / 2, height / 2 - WORLD.height * scale / 2);
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  traceTrack(ctx);
  ctx.strokeStyle = "rgba(3,18,27,.86)";
  ctx.lineWidth = ROAD_WIDTH + 30;
  ctx.stroke();
  traceTrack(ctx);
  ctx.strokeStyle = "rgba(167,203,190,.35)";
  ctx.lineWidth = ROAD_WIDTH + 11;
  ctx.stroke();
  traceTrack(ctx);
  ctx.strokeStyle = "rgba(105,142,141,.58)";
  ctx.lineWidth = ROAD_WIDTH - 7;
  ctx.stroke();
  for (const kart of race.karts) {
    const position = locationAt(kart.progress, kart.lane);
    ctx.fillStyle = kart.player ? "#78f1c5" : kart.color;
    ctx.shadowColor = kart.player ? "#78f1c5" : "transparent";
    ctx.shadowBlur = kart.player ? 12 : 0;
    ctx.beginPath();
    ctx.arc(position.x, position.y, kart.player ? 14 : 9, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "rgba(150,205,192,.62)";
  ctx.font = "800 8px Avenir Next, sans-serif";
  ctx.letterSpacing = "1px";
  ctx.fillText(race.phase === "ready" ? "GRID POSITION" : "LIVE POSITION", 9, height - 4);
}

export function renderGame(ctx, race, width, height, time) {
  ctx.clearRect(0, 0, width, height);
  renderWorld(ctx, race, width, height, time);
}
