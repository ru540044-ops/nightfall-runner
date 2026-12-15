import { BoxGeometry, Color, InstancedMesh, MeshBasicMaterial, Object3D } from 'three';
import { allInteractables, NPC_COLORS, LABELS } from './story-layout.js';

// 操作可能物（UV発電機・補給箱・中継器・ログ端末・NPC）。種類ごとに 1 InstancedMesh = 計 5 ドローコール
const SIZE = { uv: [1.1, 1.5, 1.1], supply: [0.9, 0.6, 0.9], device: [0.8, 1.2, 0.8], terminal: [0.5, 1.1, 0.3], talk: [0.55, 1.8, 0.55] };
const COLOR = { uv: [0x3a3340, 0xa066ff], supply: [0x6a5a3a, 0xc9a15a], device: [0x203a46, 0x4fc3f7], terminal: [0x1d3340, 0x2ad4ff] };
export const NPC_NAMES = { npc_mira: 'ミラ', npc_gen: 'ゲン', npc_jin: 'ジン', npc_saka: 'サカキ' };

export function createInteractables(scene, { isUsed, logFound }) {
  const items = allInteractables(), meshes = {}, byKind = {}, col = new Color(), o = new Object3D();
  for (const it of items) (byKind[it.kind] ||= []).push(it);
  for (const kind in byKind) {
    const [w, h, d] = SIZE[kind];
    const m = new InstancedMesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: 0xffffff }), byKind[kind].length);
    m.frustumCulled = false; meshes[kind] = m; scene.add(m);
    byKind[kind].forEach((it, i) => { it.i = i; o.position.set(it.x, it.y + h / 2, it.z); o.rotation.set(0, (it.x * 7 + it.z * 3) % 6.28, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  }
  const used = (it) => (it.kind === 'terminal' ? logFound(it.log) : it.kind === 'talk' ? false : isUsed(it.id));
  function paint(it) {
    const done = used(it);
    if (it.kind === 'talk') col.setHex(NPC_COLORS[it.id]);
    else if (it.kind === 'supply' && done) col.setHex(0x1b1b1b);
    else col.setHex(COLOR[it.kind][done ? 0 : 1]);
    meshes[it.kind].setColorAt(it.i, col); meshes[it.kind].instanceColor.needsUpdate = true;
  }
  items.forEach(paint);
  return {
    items, refresh() { items.forEach(paint); },
    // 近くの操作可能物（未使用のもの）。水平 2.2m・高低差 2.5m 以内で最も近い
    nearest(x, y, z) {
      let best = null, bd = 2.2;
      for (const it of items) {
        if (used(it) || Math.abs(it.y - y) > 2.5) continue;
        const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; }
      }
      return best && { id: best.id, kind: best.kind, log: best.log, label: best.kind === 'talk' ? `話す（${NPC_NAMES[best.id] || ''}）` : LABELS[best.kind] };
    },
  };
}
