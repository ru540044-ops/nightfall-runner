// 映画館のスクリーン: 絵（Canvas）を描き直しながら映す。部屋の中だけ
import * as THREE from 'three';

export function createScreen(scene) {
  let mesh = null, tex = null, g = null, next = 0; const W = 640, H = 268, S = {
    get on() { return !!mesh?.visible; }, W, H,
    show(x, y, z, w, h, yaw = 0) { if (!mesh) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex })); mesh.layers.set(1); mesh.frustumCulled = false; scene.add(mesh); } mesh.visible = true; mesh.position.set(x, y, z); mesh.scale.set(w, h, 1); mesh.rotation.y = yaw; next = 0; },
    /** draw(g, W, H) を、1 秒に 20 回まで呼ぶ */
    paint(dt, draw) { if (!S.on || (next -= dt) > 0) return; next = 0.05; g.save(); draw(g, W, H); g.restore(); tex.needsUpdate = true; },
    hide() { if (mesh) mesh.visible = false; }, clear() { if (!mesh) return; scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); tex.dispose(); mesh = tex = g = null; },
  }; return S;
}
