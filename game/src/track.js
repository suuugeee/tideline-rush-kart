// 生成闭合赛道样条、3D 路肩/海拔/曲率分段、秘密近道、加速带、道具棱晶与沿途地标。

import { LANDMARKS, TRACK_CONFIG } from "./constants.js";

const SPLINE_ANCHORS = [
  [0.08, 0.72],
  [0.24, 0.76],
  [0.44, 0.77],
  [0.64, 0.75],
  [0.80, 0.66],
  [0.88, 0.50],
  [0.84, 0.34],
  [0.71, 0.25],
  [0.57, 0.33],
  [0.46, 0.20],
  [0.29, 0.16],
  [0.14, 0.23],
  [0.08, 0.39],
  [0.06, 0.56],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  };
}

function buildSplinePoints(count) {
  const dense = [];
  const steps = 32;
  for (let i = 0; i < SPLINE_ANCHORS.length; i++) {
    const p0 = SPLINE_ANCHORS[(i - 1 + SPLINE_ANCHORS.length) % SPLINE_ANCHORS.length];
    const p1 = SPLINE_ANCHORS[i];
    const p2 = SPLINE_ANCHORS[(i + 1) % SPLINE_ANCHORS.length];
    const p3 = SPLINE_ANCHORS[(i + 2) % SPLINE_ANCHORS.length];
    for (let s = 0; s < steps; s++) dense.push(catmullRom(p0, p1, p2, p3, s / steps));
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[cum.length - 1];
  const points = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const target = (i / count) * total;
    while (cursor < dense.length - 1 && cum[cursor + 1] < target) cursor++;
    const a = dense[cursor];
    const b = dense[(cursor + 1) % dense.length];
    const span = Math.max(1e-6, cum[cursor + 1] - cum[cursor]);
    const t = (target - cum[cursor]) / span;
    points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return points;
}

function smoothArray(values, radius) {
  const out = new Array(values.length);
  for (let i = 0; i < values.length; i++) {
    let sum = 0;
    let count = 0;
    for (let k = -radius; k <= radius; k++) {
      sum += values[(i + k + values.length) % values.length];
      count++;
    }
    out[i] = sum / count;
  }
  return out;
}

// 定义 3D 视角的弯道曲率与起伏，和各赛段视觉主题一一对应。
function buildCurveProfile(count) {
  const raw = new Array(count).fill(0);
  const bands = [
    [0.00, 0.11, 0.0],
    [0.11, 0.25, 3.1],
    [0.25, 0.30, 0.3],
    [0.30, 0.39, -3.4],
    [0.39, 0.48, 3.0],
    [0.48, 0.52, 0.0],
    [0.52, 0.67, -4.1],
    [0.67, 0.72, 0.2],
    [0.72, 0.85, 1.5],
    [0.85, 0.96, 2.7],
    [0.96, 1.00, 0.0],
  ];
  for (let i = 0; i < count; i++) {
    const f = i / count;
    for (const [start, end, strength] of bands) {
      if (f >= start && f < end) {
        const local = (f - start) / Math.max(0.001, end - start);
        const envelope = Math.sin(local * Math.PI);
        raw[i] = strength * (0.35 + 0.65 * envelope);
        break;
      }
    }
  }
  return smoothArray(raw, 4);
}

function buildElevationProfile(count) {
  const raw = new Array(count).fill(0);
  for (let i = 0; i < count; i++) {
    const f = i / count;
    let h = 0;
    if (f >= 0.10 && f < 0.29) h = Math.sin(((f - 0.10) / 0.19) * Math.PI) * 1650;
    else if (f >= 0.29 && f < 0.49) h = -Math.sin(((f - 0.29) / 0.20) * Math.PI) * 950;
    else if (f >= 0.49 && f < 0.69) h = Math.sin(((f - 0.49) / 0.20) * Math.PI) * 650;
    else if (f >= 0.69 && f < 0.87) h = Math.sin(((f - 0.69) / 0.18) * Math.PI) * 1950;
    else if (f >= 0.87 && f < 0.97) h = Math.sin(((f - 0.87) / 0.10) * Math.PI) * 520;
    raw[i] = h;
  }
  return smoothArray(raw, 4);
}

function buildSegmentProps(index, count, theme, hasShortcut, isBridge) {
  const props = [];
  const f = index / count;
  const shortcutStart = Math.round(count * 0.51);
  const shortcutEnd = Math.round(count * 0.66);
  if (index === 0) {
    props.push({ type: "startGate", offset: 0, scale: 1 });
  } else if (index === Math.round(count * 0.30)) {
    props.push({ type: "banner", offset: 0, scale: 1, text: "GLASS GARDEN" });
  } else if (index === Math.round(count * 0.50)) {
    props.push({ type: "banner", offset: 0, scale: 1, text: "MOON POOL" });
  }

  if (index === shortcutStart) props.push({ type: "shortcutGate", offset: -1.48, scale: 1 });
  if (hasShortcut && index % 5 === 2) props.push({ type: "shortcutArrow", offset: -1.5, scale: 1 });
  if (index === shortcutEnd) props.push({ type: "shortcutRamp", offset: -1.52, scale: 1 });

  // 右侧灯塔置于拱门外侧，起跑视野与终点视野都能清晰入镜。
  if (index === 12) props.push({ type: "lighthouse", offset: 1.4, scale: 1.15 });
  if (index === Math.round(count * 0.91)) props.push({ type: "lighthouse", offset: -2.4, scale: 1.35 });

  if (index % 7 === 3 && !isBridge) {
    props.push({ type: "lantern", offset: -1.32, scale: 1 });
    props.push({ type: "lantern", offset: 1.32, scale: 1 });
  }
  if (isBridge && index % 6 === 0) {
    props.push({ type: "bridgeArch", offset: 0, scale: 1 });
  }

  if (f >= 0.12 && f <= 0.27 && index % 5 === 0) {
    props.push({ type: "chevronLeft", offset: -1.42, scale: 1.05 });
  }
  if (f >= 0.31 && f <= 0.39 && index % 5 === 0) {
    props.push({ type: "chevronRight", offset: 1.42, scale: 1.05 });
  }
  if (f >= 0.53 && f <= 0.66 && index % 5 === 0) {
    props.push({ type: "chevronRight", offset: 1.42, scale: 1.05 });
  }

  if (theme === "garden" && index % 3 === 0) {
    props.push({ type: "crystal", offset: (index % 2 === 0 ? -1 : 1) * (1.7 + (index % 5) * 0.28), scale: 0.9 + (index % 4) * 0.22 });
    props.push({ type: "crystal", offset: (index % 2 === 0 ? 1 : -1) * (2.35 + (index % 3) * 0.32), scale: 0.72 + (index % 3) * 0.2 });
  } else if (!isBridge && index % 4 === 1) {
    const side = index % 8 === 1 ? -1 : 1;
    if (!(hasShortcut && side < 0)) {
      props.push({ type: index % 12 === 1 ? "crystal" : "palm", offset: side * (1.68 + (index % 5) * 0.26), scale: 0.88 + (index % 3) * 0.24 });
    }
    props.push({ type: "palm", offset: -side * (2.1 + (index % 4) * 0.3), scale: 0.8 + (index % 4) * 0.18 });
  }

  if (hasShortcut && index % 3 === 0) {
    props.push({ type: "reedBeacon", offset: -2.02, scale: 0.92 });
  }
  return props;
}

function createTrack() {
  const count = 240;
  const segLen = TRACK_CONFIG.segmentLength;
  const length = count * segLen;
  const spline = buildSplinePoints(count);
  const curves = buildCurveProfile(count);
  const elevations = buildElevationProfile(count);

  const shortcutStart = Math.round(count * 0.51);
  const shortcutEnd = Math.round(count * 0.66);
  const bridgeStart = Math.round(count * 0.70);
  const bridgeEnd = Math.round(count * 0.86);

  const boostPads = [
    { z: segLen * 11, lane: 0.0, width: 0.34, isShortcut: false },
    { z: segLen * 44, lane: -0.35, width: 0.34, isShortcut: false },
    { z: segLen * 86, lane: 0.38, width: 0.34, isShortcut: false },
    { z: segLen * 134, lane: -1.52, width: 0.55, isShortcut: true },
    { z: segLen * 176, lane: -0.28, width: 0.34, isShortcut: false },
    { z: segLen * 188, lane: 0.28, width: 0.34, isShortcut: false },
    { z: segLen * 222, lane: 0.0, width: 0.36, isShortcut: false },
  ];

  // 四组横向展开的浮空棱晶道具排，从起跑线即可清晰看到第一排。
  const prismRows = [14, 62, 114, 166, 208];
  const prismItemIds = ["sunspark", "pearlVeil", "wakeMine", "riptideDart", "tidalSurge"];
  const prisms = [];
  prismRows.forEach((segIdx, rowIdx) => {
    const offsets = rowIdx === 0 ? [-0.55, 0, 0.55] : [-0.58, -0.19, 0.19, 0.58];
    offsets.forEach((lane, colIdx) => {
      prisms.push({
        id: `prism-${rowIdx}-${colIdx}`,
        z: segIdx * segLen,
        lane,
        itemId: prismItemIds[(rowIdx * 3 + colIdx) % prismItemIds.length],
        readyAt: 0,
        phase: rowIdx * 0.9 + colIdx * 1.15,
      });
    });
  });

  const segments = [];
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const isBridge = i >= bridgeStart && i <= bridgeEnd;
    const hasShortcut = i >= shortcutStart && i <= shortcutEnd;
    const theme = isBridge ? "bridge" : f >= 0.30 && f < 0.49 ? "garden" : "coast";
    const boost = boostPads.find((pad) => Math.abs(pad.z - i * segLen) < segLen * 0.65) || null;
    segments.push({
      index: i,
      p1: { z: i * segLen, y: elevations[i] },
      p2: { z: (i + 1) * segLen, y: elevations[(i + 1) % count] },
      curve: curves[i],
      theme,
      isBridge,
      hasShortcut,
      shortcutLaneMin: hasShortcut ? -2.45 : 0,
      shortcutLaneMax: hasShortcut ? -1.02 : 0,
      boost,
      skids: [],
      props: buildSegmentProps(i, count, theme, hasShortcut, isBridge),
      mapPoint: spline[i],
    });
  }

  return {
    count,
    segLen,
    length,
    segments,
    spline,
    shortcutStart,
    shortcutEnd,
    bridgeStart,
    bridgeEnd,
    boostPads,
    prisms,
  };
}

export const track = createTrack();

export function wrapZ(z) {
  return ((z % track.length) + track.length) % track.length;
}

export function segmentAt(z) {
  const index = Math.floor(wrapZ(z) / track.segLen) % track.count;
  return track.segments[index];
}

export function sampleElevation(z) {
  const wrapped = wrapZ(z);
  const seg = segmentAt(wrapped);
  const t = (wrapped - seg.p1.z) / track.segLen;
  return seg.p1.y + (seg.p2.y - seg.p1.y) * t;
}

export function shortcutCenterPoint() {
  const s = track.segments[track.shortcutStart].mapPoint;
  const e = track.segments[track.shortcutEnd].mapPoint;
  return { start: s, end: e };
}

export function landmarkAt(z) {
  const f = wrapZ(z) / track.length;
  for (let i = 0; i < LANDMARKS.length; i++) {
    const lm = LANDMARKS[i];
    if (f >= lm.start && f < lm.end) return { index: i, ...lm };
  }
  return { index: 0, ...LANDMARKS[0] };
}

export function isOnShortcut(segment, laneX) {
  return segment.hasShortcut && laneX <= segment.shortcutLaneMax && laneX >= segment.shortcutLaneMin;
}

export function clearTrackEffects() {
  for (const seg of track.segments) seg.skids.length = 0;
}
