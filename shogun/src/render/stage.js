// 描画の舞台とカメラ（斜め上から見下ろす。近づくほど低くなる）。指の位置を地面の座標に直す
import * as THREE from 'three';
import { SIZE, CENTER } from '../world/map.js';
import { layerMaterial } from './material.js';
import { createTerrain } from './terrain.js';
import { createWater } from './water.js';
import { createNature } from './nature.js';
import { createSky } from './sky.js';
import { createBuildings } from './buildings.js';
import { createCrowd } from './crowd.js';
import { createEffects } from './effects.js';
import { createOverlay } from './overlay.js';
import { createQuality } from './quality.js';
import { clock } from './soldier-mat.js';
import { Shape, L } from './kit.js';

export function createStage(canvas, assets) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.3, 260), material = layerMaterial(assets);
  const sky = createSky(scene, renderer, assets), ground = createTerrain(scene, assets), water = createWater(scene), nature = createNature(scene, assets, ground, material), buildings = createBuildings(scene, material, ground), crowd = createCrowd(scene, ground);
  const arrow = new Shape().bar([0, 0, -0.17], [0, 0, 0.13], 0.005, L.wood, [1.6, 1.4, 1.1]).bar([0, 0, 0.13], [0, 0, 0.17], 0.008, L.plain, [0.6, 0.6, 0.65]).bar([0, 0, -0.17], [0, 0, -0.12], 0.007, L.plain, [0.8, 0.78, 0.72]).geometry();
  const effects = createEffects(scene, ground, arrow, material), overlay = createOverlay(scene, ground), quality = createQuality(renderer, sky, nature);
  const view = { x: CENTER, z: CENTER, dist: 20, yaw: 0 }, fly = { on: false, x: 0, z: 0, dist: 20 };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), look = new THREE.Vector3();
  let W = 1, H = 1, last = null;
  const aim = () => {
    view.x = THREE.MathUtils.clamp(view.x, 1, SIZE - 2); view.z = THREE.MathUtils.clamp(view.z, 1, SIZE - 2); view.dist = THREE.MathUtils.clamp(view.dist, 5, 42);
    const pitch = (W < H ? -0.16 : 0) + THREE.MathUtils.lerp(0.5, 0.98, THREE.MathUtils.smoothstep(view.dist, 5, 34)), flat = Math.cos(pitch) * view.dist;
    look.set(view.x, 0.35, view.z);
    camera.position.set(view.x + Math.sin(view.yaw) * flat, 0.35 + Math.sin(pitch) * view.dist, view.z + Math.cos(view.yaw) * flat);
    camera.lookAt(look); camera.updateMatrixWorld();
  };
  const resize = () => {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.fov = W < H ? 46 : 38; camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize);
  resize(); aim();
  return {
    renderer, scene, camera, view, crowd, effects, quality, sky, material, buildings,
    /** 画面の点 → 地面の座標（{x, z}） */
    pick(px, py) { aim(); ndc.set((px / W) * 2 - 1, -(py / H) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null; },
    /** 地面の座標 → 画面の点。behind = カメラの後ろ */
    project(x, z) { look.set(x, 0.3, z).project(camera); return { x: (look.x * 0.5 + 0.5) * W, y: (0.5 - look.y * 0.5) * H, behind: look.z > 1 }; },
    flyTo(x, z, dist = view.dist) { Object.assign(fly, { on: true, x, z, dist }); },
    stopFly() { fly.on = false; },
    draw(s, dt, real, selected, tool) {
      if (fly.on) { const k = 1 - Math.exp(-real * 3.2); view.x += (fly.x - view.x) * k; view.z += (fly.z - view.z) * k; view.dist += (fly.dist - view.dist) * k; if (Math.hypot(fly.x - view.x, fly.z - view.z) < 0.05) fly.on = false; }
      if (last !== s) { crowd.clear(); last = s; }
      clock.value += real; aim();
      ground.update(s); water(s); nature.update(s); buildings.update(s);
      sky.update(view, s.wave.total || s.over ? 1 : 0, real); nature.look(sky.dir, view.dist);
      crowd.update(s, camera.position, dt); effects.update(s, crowd, dt); overlay(s, selected, tool, view.yaw);
      renderer.render(scene, camera);
      quality.watch(real);
    },
  };
}
