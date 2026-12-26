// 建てるボタンの絵を、本物の建物の形から撮る
import * as THREE from 'three';
export function takeThumbs(stage) {
  const { renderer, buildings, sky, material } = stage, S = 132, out = {};
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60), sun = new THREE.DirectionalLight('#fff0d4', 3.2);
  scene.environment = stage.scene.environment; scene.environmentIntensity = 0.8; sun.position.set(3, 5, 4); scene.add(sun);
  const target = new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(S * S * 4), c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3();
  const list = { wall: buildings.pools.wallI, fence: buildings.pools.fenceI, gate: buildings.pools.gate, tower: buildings.pools.tower, farm: buildings.pools.farm, barracks: buildings.pools.barracks, level1: buildings.keeps[1], level2: buildings.keeps[2] };
  renderer.setClearColor(0, 0);
  for (const [name, src] of Object.entries(list)) {
    const m = new THREE.Mesh(src.geometry, material);
    scene.add(m); box.setFromObject(m); box.getCenter(mid); const r = box.getSize(size).length() / 2;
    cam.position.set(0.62, 0.5, 0.9).normalize().multiplyScalar(r / Math.sin((13 * Math.PI) / 180) * 0.86).add(mid); cam.lookAt(mid);
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(target, 0, 0, S, S, px);
    const d = g.createImageData(S, S);
    // 上下を返し、明るさを画面と同じにそろえる
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = ((S - 1 - y) * S + x) * 4, b = (y * S + x) * 4; for (let k = 0; k < 3; k++) d.data[b + k] = 255 * (px[a + k] / 255) ** (sky ? 0.62 : 1); d.data[b + 3] = px[a + 3]; }
    g.putImageData(d, 0, 0); out[name] = c.toDataURL();
    scene.remove(m);
  }
  renderer.setRenderTarget(null); target.dispose();
  return out;
}
