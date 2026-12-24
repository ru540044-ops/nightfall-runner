// カメラの置き場所: 決まりの座標（まっすぐな世界）で決めた目の位置を、見える座標（道が曲がり、坂がある）に直して置く
import * as THREE from 'three';
import { BEND } from '../world/bend.js';

const E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3();
/** (x, y, z) 目の位置、pitch・yaw・roll 向き。body = { x, y, z, yaw, up } なら、傾いた車の中の目（up = 車の床からの高さ）。camera.at に、決まりの座標での場所と向きを残す */
export function setLens(camera, x, y, z, pitch, yaw, roll = 0, body = null) {
  const a = (camera.at ||= { x: 0, y: 0, z: 0, pitch: 0, yaw: 0 }); a.x = x; a.y = y; a.z = z; a.pitch = pitch; a.yaw = yaw; const t = BEND.tilt(x, y, z, yaw + Math.PI), up = t[0], side = t[1]; BEND.to(x, y, z, camera.position);
  if (body) { const q = BEND.tilt(body.x, body.y, body.z, body.yaw); E.set(q[0], BEND.yaw(body.x, body.y, body.z, body.yaw), q[1]); V.set(0, body.up, 0).applyEuler(E); camera.position.x += V.x; camera.position.y += V.y - body.up; camera.position.z += V.z; }
  camera.rotation.set(pitch - up, BEND.yaw(x, y, z, yaw + Math.PI) - Math.PI, roll - (body ? side : 0)); return camera;
}
/** (x, y, z) から (tx, ty, tz) を見る */
export const lookLens = (camera, x, y, z, tx, ty, tz) => setLens(camera, x, y, z, Math.atan2(ty - y, Math.hypot(tx - x, tz - z)), Math.atan2(x - tx, z - tz));
