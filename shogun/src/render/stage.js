// 描画の舞台とカメラ（斜め上から見下ろす）。指の位置を地面の座標に直す
import * as THREE from 'three';
import { SIZE, CENTER } from '../world/map.js';
import { createTerrain } from './terrain.js';
import { createActors } from './actors.js';

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8fb0c4');
  scene.fog = new THREE.Fog('#8fb0c4', 45, 90);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.2);
  sun.position.set(12, 22, 8);
  scene.add(sun, new THREE.HemisphereLight('#cfe2ff', '#4a3f2c', 1.3));
  const terrain = createTerrain(scene), actors = createActors(scene);
  const view = { x: CENTER, z: CENTER, dist: 22 };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const aim = () => {
    view.x = THREE.MathUtils.clamp(view.x, 2, SIZE - 3); view.z = THREE.MathUtils.clamp(view.z, 2, SIZE - 3);
    view.dist = THREE.MathUtils.clamp(view.dist, 10, 48);
    camera.position.set(view.x, view.dist * 0.8, view.z + view.dist * 0.6);
    camera.lookAt(view.x, 0, view.z);
    camera.updateMatrixWorld();
  };
  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 52 : 40;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);
  resize(); aim();
  return {
    renderer, view,
    /** 画面の点 → 地面の座標（{x, z}） */
    pick(px, py) {
      aim();
      ndc.set((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
    },
    draw(s, t, selected) { aim(); terrain(s); actors(s, t, selected); renderer.render(scene, camera); },
  };
}
