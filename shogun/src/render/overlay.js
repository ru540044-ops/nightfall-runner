// 選んだ部隊の輪・行き先のしるし・体力の棒
import * as THREE from 'three';
import { KEEP_HEIGHT } from './keep.js';
const GOOD = new THREE.Color('#7ddb5a'), FOE = new THREE.Color('#ff5b45'), BACK = new THREE.Color('#15110d');
export function createOverlay(scene, ground) {
  const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 40).rotateX(-Math.PI / 2), mat('#ffe07a', 0.95)), goal = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.38, 24).rotateX(-Math.PI / 2), mat('#ffe07a', 0.8));
  ring.renderOrder = goal.renderOrder = 4; scene.add(ring, goal);
  const bars = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthTest: false, transparent: true }), 260);
  bars.frustumCulled = false; bars.renderOrder = 6; bars.setColorAt(0, GOOD); scene.add(bars);
  const o = new THREE.Object3D();
  return (s, selected, tool, yaw) => {
    let n = 0;
    const part = (x, y, z, off, w, h, c) => { o.position.set(x + Math.cos(yaw) * off, y, z - Math.sin(yaw) * off); o.rotation.set(-0.7, yaw, 0, 'YXZ'); o.scale.set(w, h, 1); o.updateMatrix(); bars.setMatrixAt(n, o.matrix); bars.setColorAt(n++, c); };
    const bar = (x, y, z, r, w, c) => { if (r > 0.995 || n > 255) return; part(x, y, z, 0, w + 0.05, 0.11, BACK); part(x, y, z, (-w * (1 - r)) / 2, Math.max(0.02, w * r), 0.065, c); };
    for (const b of s.buildings) if (Number.isFinite(b.maxHp)) bar(b.x, b.type === 'honjin' ? KEEP_HEIGHT[s.level] + 0.35 : 1.35, b.z, b.hp / b.maxHp, b.type === 'honjin' ? 2.6 : 0.8, GOOD);
    for (const u of s.units) bar(u.x, 1.0, u.z, u.hp / u.maxHp, 1.1, GOOD);
    for (const f of s.foes) bar(f.x, 1.0, f.z, f.hp / f.maxHp, 1.1, FOE);
    if (s.camp) bar(s.camp.x, 1.5, s.camp.z, s.camp.hp / s.camp.maxHp, 2, FOE);
    bars.count = n; bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true;
    const u = s.units.find((v) => v.id === selected);
    ring.visible = !!u; if (u) ring.position.set(u.x, ground.y(u.x, u.z) + 0.05, u.z);
    goal.visible = !!u && u.cmd === 'move'; if (goal.visible) goal.position.set(u.tx, ground.y(u.tx, u.tz) + 0.05, u.tz);
  };
}
