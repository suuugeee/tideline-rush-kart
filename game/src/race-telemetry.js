// Track personal sector pace so each lap gives the driver a readable benchmark.

const SECTORS_PER_LAP = 3;
const BEST_TIME_EPSILON = 0.015;
const NO_SPLIT = Object.freeze({ label: "SPLIT", value: "--", tone: "neutral" });

export function createRaceTelemetry() {
  return {
    lapIndex: null,
    sectorIndex: null,
    sectorStartedAt: 0,
    bestSectorTimes: Array(SECTORS_PER_LAP).fill(null),
    currentLapSectors: Array(SECTORS_PER_LAP).fill(null),
    previousLapSectors: Array(SECTORS_PER_LAP).fill(null),
    latestSplit: null,
    completedSectors: 0,
    personalBests: 0,
  };
}

function createSectorSplit(telemetry, raceTime) {
  const sectorIndex = telemetry.sectorIndex;
  if (sectorIndex === null || sectorIndex < 0 || sectorIndex >= SECTORS_PER_LAP) return null;

  const elapsed = Math.max(0, raceTime - telemetry.sectorStartedAt);
  const oldBest = telemetry.bestSectorTimes[sectorIndex];
  const oldLap = telemetry.previousLapSectors[sectorIndex];
  const personalBest = oldBest === null || elapsed < oldBest - BEST_TIME_EPSILON;
  const lapDelta = oldLap === null ? null : elapsed - oldLap;

  telemetry.currentLapSectors[sectorIndex] = elapsed;
  telemetry.completedSectors += 1;
  if (personalBest) {
    telemetry.bestSectorTimes[sectorIndex] = elapsed;
    telemetry.personalBests += 1;
  }

  return {
    lap: telemetry.lapIndex,
    sector: sectorIndex,
    elapsed,
    best: personalBest,
    lapDelta,
    bestDelta: oldBest === null ? null : elapsed - oldBest,
  };
}

function finishCurrentSector(race, telemetry) {
  const split = createSectorSplit(telemetry, race.raceTime);
  if (split) telemetry.latestSplit = split;
  return split;
}

function beginLap(telemetry, lapIndex, raceTime) {
  telemetry.previousLapSectors = telemetry.currentLapSectors.slice();
  telemetry.currentLapSectors = Array(SECTORS_PER_LAP).fill(null);
  telemetry.lapIndex = lapIndex;
  telemetry.sectorIndex = 0;
  telemetry.sectorStartedAt = raceTime;
}

function beginFirstTimedSector(telemetry, lapIndex, sectorIndex, raceTime) {
  telemetry.lapIndex = lapIndex;
  telemetry.sectorIndex = sectorIndex;
  telemetry.sectorStartedAt = raceTime;
}

function findSectorAt(progress, trackLength) {
  const lapIndex = Math.floor(progress / trackLength);
  const distanceIntoLap = progress - lapIndex * trackLength;
  const sectorLength = trackLength / SECTORS_PER_LAP;
  const sectorIndex = Math.min(SECTORS_PER_LAP - 1, Math.floor(distanceIntoLap / sectorLength));
  return { lapIndex, sectorIndex };
}

export function updateRaceTelemetry(race, trackLength) {
  if (race.phase !== "racing" || !Number.isFinite(trackLength) || trackLength <= 0) return;

  const player = race.karts[0];
  const telemetry = race.telemetry;
  if (!player || player.totalProgress < 0 || !telemetry) return;

  const next = findSectorAt(player.totalProgress, trackLength);
  if (telemetry.lapIndex === null) {
    beginFirstTimedSector(telemetry, next.lapIndex, next.sectorIndex, race.raceTime);
    return;
  }

  if (next.lapIndex > telemetry.lapIndex) {
    finishCurrentSector(race, telemetry);
    beginLap(telemetry, next.lapIndex, race.raceTime);
    return;
  }

  while (next.sectorIndex > telemetry.sectorIndex) {
    finishCurrentSector(race, telemetry);
    telemetry.sectorIndex += 1;
    telemetry.sectorStartedAt = race.raceTime;
  }
}

function formatDelta(seconds) {
  if (!Number.isFinite(seconds)) return "--";
  if (Math.abs(seconds) < BEST_TIME_EPSILON) return "EVEN";
  const amount = Math.abs(seconds).toFixed(2);
  return seconds < 0 ? `−${amount}` : `+${amount}`;
}

function splitTone(split) {
  if (split.best) return "best";
  if (split.bestDelta === null) return "neutral";
  if (split.bestDelta < -0.25) return "fast";
  if (split.bestDelta > 0.65) return "slow";
  return "steady";
}

export function getSectorSplitReadout(race) {
  const split = race.telemetry?.latestSplit;
  if (!split) return NO_SPLIT;

  const label = `S${split.sector + 1}`;
  const value = split.best ? "BEST" : formatDelta(split.bestDelta ?? split.lapDelta);
  return { label, value, tone: splitTone(split) };
}

export function getRacePaceSummary(race) {
  const telemetry = race.telemetry;
  if (!telemetry) {
    return { completed: 0, personalBests: 0, sectors: SECTORS_PER_LAP };
  }

  const completedBestSectors = telemetry.bestSectorTimes.reduce((count, time) => count + (time === null ? 0 : 1), 0);
  return {
    completed: telemetry.completedSectors,
    personalBests: telemetry.personalBests,
    sectors: SECTORS_PER_LAP,
    bestSectors: completedBestSectors,
  };
}

export function formatSectorTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const minutes = Math.floor(seconds / 60);
  const remainder = (seconds % 60).toFixed(2).padStart(5, "0");
  return `${String(minutes).padStart(2, "0")}:${remainder}`;
}

export function getBestSectorTimes(race) {
  const times = race.telemetry?.bestSectorTimes;
  if (!Array.isArray(times)) return [];
  return times.map((time, index) => ({
    sector: index + 1,
    time,
    text: formatSectorTime(time),
    recorded: time !== null,
  }));
}
