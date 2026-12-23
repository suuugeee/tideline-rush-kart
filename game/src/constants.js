// 赛道、物理、道具与车手的基础常量配置。

export const TRACK_CONFIG = {
  segmentLength: 180,
  roadWidth: 1750,
  lanes: 3,
  lapsToWin: 3,
  drawDistance: 175,
  fieldOfView: 88,
  boostFov: 102,
  cameraHeight: 1560,
  cameraBack: 6200,
  fogDensity: 3.1,
  maxLateral: 2.35,
  roadEdge: 1.04,
};

export const PHYSICS = {
  maxSpeed: 1820,
  offRoadMax: 1120,
  shortcutMax: 2040,
  accel: 1360,
  braking: 2150,
  coastDecel: 640,
  offRoadDecel: 1200,
  steerSpeed: 1.38,
  centrifugal: 0.11,
  boostBonus: 620,
  surgeBonus: 760,
  miniTurboBonus: [0, 320, 470, 610],
  miniTurboDuration: [0, 0.72, 1.15, 1.65],
  driftGrip: 1.48,
  spinDuration: 1.05,
  bumpCooldown: 0.25,
};

export const PALETTE = {
  skyTop: "#3977a1",
  skyMid: "#72b9cb",
  skyRose: "#f4a78f",
  skyHorizon: "#ffe0a1",
  sunCore: "#fff4cf",
  sunGlow: "rgba(255, 186, 114, 0.34)",
  oceanTop: "#238a98",
  oceanBottom: "#13526a",
  rumbleA: "#ff6e5d",
  rumbleB: "#fff2da",
  asphaltA: "#687f91",
  asphaltB: "#536b7f",
  bridgeDeckA: "#7ea2ae",
  bridgeDeckB: "#628897",
  grassA: "#4b9577",
  grassB: "#357d6d",
  sandA: "#c5ad75",
  sandB: "#ad9b69",
  waterA: "#17677c",
  waterB: "#12546b",
  shortcutA: "#f3d691",
  shortcutB: "#dfbd79",
  laneMint: "rgba(124, 255, 218, 0.92)",
  centerLine: "rgba(248, 255, 250, 0.88)",
};

// 八名原创车手的配色与发车格偏移，玩家为 NYX。
export const DRIVER_LINEUP = [
  { id: "nyx", name: "NYX", number: "01", color: "#38f2be", shade: "#0d9174", trim: "#ecfff8", helmet: "#ffffff", visor: "#ff7e67", gridOffset: -0.42, gridRow: 0, player: true },
  { id: "mara", name: "MARA", number: "04", color: "#ff6b57", shade: "#a83329", trim: "#ffe7d6", helmet: "#fff1de", visor: "#1e4b6e", gridOffset: 0.42, gridRow: 0 },
  { id: "sol", name: "SOL", number: "07", color: "#ffc957", shade: "#b07419", trim: "#fff7dc", helmet: "#253b52", visor: "#ffbe5c", gridOffset: -0.42, gridRow: 0 },
  { id: "ibo", name: "IBO", number: "11", color: "#4db8ff", shade: "#1864a3", trim: "#e6f5ff", helmet: "#e9f7ff", visor: "#ff8c52", gridOffset: 0.42, gridRow: 1 },
  { id: "cove", name: "COVE", number: "19", color: "#ca7dff", shade: "#7332a8", trim: "#f5e3ff", helmet: "#1f2a42", visor: "#77f2d6", gridOffset: -0.42, gridRow: 2 },
  { id: "kai", name: "KAI", number: "23", color: "#ff6fa8", shade: "#a82d61", trim: "#ffe5f0", helmet: "#fff0f6", visor: "#1c3f59", gridOffset: 0.42, gridRow: 2 },
  { id: "tavi", name: "TAVI", number: "31", color: "#9bf04f", shade: "#4d8a19", trim: "#f2ffdc", helmet: "#203d2e", visor: "#ffd166", gridOffset: -0.42, gridRow: 3 },
  { id: "reef", name: "REEF", number: "42", color: "#798bff", shade: "#3646a8", trim: "#ebeeff", helmet: "#eef2ff", visor: "#48f0c8", gridOffset: 0.42, gridRow: 3 },
];

export const ITEMS = {
  sunspark: { id: "sunspark", name: "SUNSPARK", hint: "TURBO SURGE", tint: "#ffc86b", accent: "#ff7259", kind: "boost" },
  pearlVeil: { id: "pearlVeil", name: "PEARL VEIL", hint: "LIGHT SHIELD", tint: "#6ceeff", accent: "#d8ffff", kind: "shield" },
  wakeMine: { id: "wakeMine", name: "WAKE MINE", hint: "DROP HAZARD", tint: "#ff705d", accent: "#ffe082", kind: "mine" },
  riptideDart: { id: "riptideDart", name: "RIPTIDE DART", hint: "HOMING BOLT", tint: "#ff9b5e", accent: "#6df2ff", kind: "dart" },
  tidalSurge: { id: "tidalSurge", name: "TIDAL SURGE", hint: "BOOST + SHIELD", tint: "#66ffd0", accent: "#ffd470", kind: "surge" },
};

export const LANDMARKS = [
  { start: 0.00, end: 0.14, name: "TIDE GATE", note: "Hit the first boost pad before the Lantern Bend." },
  { start: 0.14, end: 0.30, name: "LANTERN BEND", note: "Hold drift inside the coral curbs for a gold kick." },
  { start: 0.30, end: 0.49, name: "GLASS GARDEN", note: "Thread the crystal S-curves to keep top speed." },
  { start: 0.49, end: 0.69, name: "MOON POOL CUT", note: "Spot the sandy left lane for a secret shortcut." },
  { start: 0.69, end: 0.87, name: "LOW TIDE BRIDGE", note: "Ride the twin lagoon chevrons across the water." },
  { start: 0.87, end: 1.00, name: "LIGHTHOUSE DROP", note: "Exit wide and surge under the checkered arch." },
];

// 根据名次决定道具权重，落后车手更容易抽到翻盘加速或追踪飞镖。
export function rollItemForPlace(place, rng = Math.random) {
  let pool;
  if (place <= 1) {
    pool = [["wakeMine", 38], ["pearlVeil", 32], ["sunspark", 22], ["riptideDart", 8]];
  } else if (place <= 3) {
    pool = [["sunspark", 34], ["riptideDart", 26], ["pearlVeil", 22], ["wakeMine", 18]];
  } else if (place <= 5) {
    pool = [["sunspark", 36], ["riptideDart", 28], ["tidalSurge", 20], ["pearlVeil", 16]];
  } else {
    pool = [["tidalSurge", 42], ["sunspark", 34], ["riptideDart", 24]];
  }
  const total = pool.reduce((sum, entry) => sum + entry[1], 0);
  let pick = rng() * total;
  for (const [id, weight] of pool) {
    pick -= weight;
    if (pick <= 0) return ITEMS[id];
  }
  return ITEMS.sunspark;
}
