// 空・日ざし・かすみ。ふだんは昼すぎ、総攻撃の時は夕焼けに変わる
import * as THREE from 'three';
const DAY = { sun: new THREE.Color('#fff0d4'), power: 3.3, fog: new THREE.Color('#a9bccb'), env: 0.62, back: 1, dir: new THREE.Vector3(0.62, 0.66, 0.42) };
const DUSK = { sun: new THREE.Color('#ff9648'), power: 3.5, fog: new THREE.Color('#b57a5c'), env: 0.75, back: 0.65, dir: new THREE.Vector3(0.78, 0.36, 0.5) };
export function createSky(scene, renderer, assets) {
  scene.background = assets.sky;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(assets.sky).texture;
  pmrem.dispose();
  scene.fog = new THREE.Fog(DAY.fog.clone(), 30, 105);
  const sun = new THREE.DirectionalLight(DAY.sun.clone(), DAY.power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 1.6;
  scene.add(sun, sun.target);
  const dir = DAY.dir.clone().normalize(), right = new THREE.Vector3(), up = new THREE.Vector3(), at = new THREE.Vector3();
  let dusk = 0;
  return {
    sun, dir,
    get dusk() { return dusk; },
    /** view = カメラの見ている所。影はその近くだけに使う */
    update(view, wantDusk, dt) {
      dusk += Math.sign(wantDusk - dusk) * Math.min(Math.abs(wantDusk - dusk), dt * 0.25);
      const k = dusk * dusk * (3 - 2 * dusk);
      dir.lerpVectors(DAY.dir, DUSK.dir, k).normalize();
      sun.color.lerpColors(DAY.sun, DUSK.sun, k); sun.intensity = DAY.power + (DUSK.power - DAY.power) * k;
      scene.fog.color.lerpColors(DAY.fog, DUSK.fog, k);
      scene.environmentIntensity = DAY.env + (DUSK.env - DAY.env) * k; scene.backgroundIntensity = DAY.back + (DUSK.back - DAY.back) * k;
      const half = Math.min(26, 5 + view.dist * 0.62), cam = sun.shadow.camera;
      if (Math.abs(cam.right - half) > 0.5) { cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 1; cam.far = 90; cam.updateProjectionMatrix(); }
      // 影のふちがちらつかないように、影の絵の 1 マスごとに動かす
      right.set(dir.z, 0, -dir.x).normalize(); up.crossVectors(dir, right);
      const px = (cam.right * 2) / sun.shadow.mapSize.x, snap = (v) => Math.round(v / px) * px;
      at.set(view.x, 0, view.z - view.dist * 0.08);
      const a = snap(at.dot(right)), b = snap(at.dot(up)), c = at.dot(dir);
      sun.target.position.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(dir, c);
      sun.position.copy(sun.target.position).addScaledVector(dir, 45);
    },
  };
}
