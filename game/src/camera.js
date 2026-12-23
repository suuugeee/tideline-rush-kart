// 动态追尾摄像机，处理起跑格全景、弯道预判、漂移偏移、加速拉视野与冲线特写。

import { TRACK_CONFIG } from "./constants.js";
import { playerKart } from "./physics.js";
import { sampleElevation, wrapZ } from "./track.js";

export function createCamera() {
  return {
    z: 0,
    x: 0,
    y: TRACK_CONFIG.cameraHeight,
    fov: TRACK_CONFIG.fieldOfView,
    tilt: 0,
    shakeX: 0,
    shakeY: 0,
  };
}

export function updateCamera(camera, race, dt) {
  const player = playerKart(race);
  let targetFov = TRACK_CONFIG.fieldOfView;
  let targetBack = TRACK_CONFIG.cameraBack;
  let targetHeight = TRACK_CONFIG.cameraHeight;
  let targetX = player.x * 0.72;
  let targetZ = wrapZ(player.z - targetBack);
  let targetTilt = 0;

  if (race.phase === "ready") {
    // 起跑格封面视角：拉远抬高，完整收纳 8 辆车、起终点拱门、第一排道具棱晶与灯塔。
    targetBack = 5050;
    targetHeight = 2050;
    targetX = 0.04 * Math.sin(race.elapsed * 0.35);
    targetZ = wrapZ(-targetBack);
    targetFov = 78;
  } else if (race.phase === "countdown") {
    targetBack = 5200 - (3 - Math.min(3, race.countdown)) * 220;
    targetHeight = 1600;
    targetX = player.x * 0.4;
    targetZ = wrapZ(player.z - targetBack);
    targetFov = 85;
  } else if (race.phase === "finished") {
    // 冲线后拉远收进追兵与终点拱门，冠军车由前景镜头单独突出。
    targetBack = 12000;
    targetHeight = 1960;
    targetX = player.x * 0.25;
    targetZ = wrapZ(player.z - targetBack);
    targetFov = 82;
  } else {
    const boosting = player.boostTimer > 0;
    targetFov = boosting ? TRACK_CONFIG.boostFov : TRACK_CONFIG.fieldOfView + Math.min(4, player.speed / 500);
    targetBack = boosting ? 4500 : TRACK_CONFIG.cameraBack;
    targetHeight = boosting ? 1450 : TRACK_CONFIG.cameraHeight;
    targetX = player.x * 0.72 + player.driftAngle * 0.22;
    targetZ = wrapZ(player.z - targetBack);
    targetTilt = -player.driftAngle * 0.04;
  }

  const smooth = Math.min(1, dt * (race.phase === "ready" ? 8 : 7.5));
  camera.fov += (targetFov - camera.fov) * smooth;
  camera.x += (targetX - camera.x) * smooth;
  camera.tilt += (targetTilt - camera.tilt) * smooth;
  camera.z = targetZ;

  const baseElevation = sampleElevation(camera.z);
  const desiredY = baseElevation + targetHeight;
  camera.y += (desiredY - camera.y) * Math.min(1, dt * 8);

  if (race.cameraShake > 0.01) {
    const mag = race.cameraShake * 22;
    camera.shakeX = (Math.random() - 0.5) * mag;
    camera.shakeY = (Math.random() - 0.5) * mag;
  } else {
    camera.shakeX = 0;
    camera.shakeY = 0;
  }
}
