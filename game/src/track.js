export const WORLD = { width: 1600, height: 1020 };
export const ROAD_WIDTH = 142;
export const LAPS_TO_WIN = 3;
export const CONTROL = { playerSpeed: 352, aiSpeed: 250, acceleration: 330, braking: 520 };

const anchors = [
  [382, 273], [566, 218], [790, 198], [1008, 214], [1168, 280],
  [1272, 400], [1298, 548], [1218, 681], [1080, 757], [900, 790],
  [725, 739], [565, 795], [399, 767], [283, 671], [235, 532],
  [260, 404], [316, 316],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: .5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    y: .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  };
}

function makeTrackSamples() {
  const samples = [];
  const stepsPerCurve = 48;
  for (let index = 0; index < anchors.length; index++) {
    const p0 = anchors[(index - 1 + anchors.length) % anchors.length];
    const p1 = anchors[index];
    const p2 = anchors[(index + 1) % anchors.length];
    const p3 = anchors[(index + 2) % anchors.length];
    for (let step = 0; step < stepsPerCurve; step++) samples.push(catmullRom(p0, p1, p2, p3, step / stepsPerCurve));
  }
  let distance = 0;
  for (let index = 0; index < samples.length; index++) {
    const current = samples[index];
    const next = samples[(index + 1) % samples.length];
    current.dx = next.x - current.x;
    current.dy = next.y - current.y;
    current.segment = Math.hypot(current.dx, current.dy);
    current.normalX = -current.dy / current.segment;
    current.normalY = current.dx / current.segment;
    current.distance = distance;
    distance += current.segment;
  }
  return { samples, length: distance };
}

export const track = makeTrackSamples();
export const pickupFractions = [.075, .285, .515, .755, .91];
export const landmarkFractions = [
  { at: .11, name: "THE LANTERN BEND", note: "Hold the inside. The tide wall gets close." },
  { at: .31, name: "GLASS GARDEN", note: "The crystal reeds mark the clean racing line." },
  { at: .54, name: "MOON POOL CHICANE", note: "Late drift. Early exit. Find the rhythm." },
  { at: .78, name: "LOW TIDE BRIDGE", note: "A little boost carries all the way across." },
];

export function wrapDistance(distance) {
  return ((distance % track.length) + track.length) % track.length;
}

export function pointAt(distance) {
  const target = wrapDistance(distance);
  let low = 0;
  let high = track.samples.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (track.samples[middle].distance <= target) low = middle + 1;
    else high = middle - 1;
  }
  const index = Math.max(0, high);
  const before = track.samples[index];
  const after = track.samples[(index + 1) % track.samples.length];
  const ratio = (target - before.distance) / Math.max(.001, before.segment);
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: before.x + dx * ratio, y: before.y + dy * ratio, tangent: Math.atan2(dy, dx), normalX: -dy / length, normalY: dx / length };
}

export function locationAt(distance, lane = 0) {
  const point = pointAt(distance);
  return { x: point.x + point.normalX * lane, y: point.y + point.normalY * lane, tangent: point.tangent, normalX: point.normalX, normalY: point.normalY };
}

export function nearestLandmark(distance) {
  const fraction = wrapDistance(distance) / track.length;
  let selected = landmarkFractions[0];
  let best = Infinity;
  for (const landmark of landmarkFractions) {
    const difference = Math.abs(fraction - landmark.at);
    if (difference < best) { selected = landmark; best = difference; }
  }
  return selected;
}
