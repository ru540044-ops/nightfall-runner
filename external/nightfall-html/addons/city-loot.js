// 新しい場所の物資箱: 近づくと開く。1 箱につき 1 回だけで、開けた箱は端末に覚える（nr-city-loot-v1）。
import { GY } from './city-bounds.js';
export const LOOT_KEY = 'nr-city-loot-v1';
// 中身: 1 = 木箱、2 = 軍の箱、3 = いちばん上の宝箱（武器つき）
export const PRIZE = { 1: { screws: 40, exp: 60, yen: 300 }, 2: { screws: 90, exp: 140, yen: 800 }, 3: { screws: 180, exp: 300, yen: 2500, chest: true } };
export const lootId = (c) => Math.round(c.x) + ',' + Math.round(c.z);

export function createLoot({ crates, storage, give, key = LOOT_KEY }) {
  const got = new Set(); try { for (const k of JSON.parse(storage.getItem(key)) || []) if (typeof k === 'string') got.add(k); } catch { /* 壊れた保存は空として扱う */ }
  const save = () => { try { storage.setItem(key, JSON.stringify([...got])); } catch { /* 保存できなくても遊べる */ } };
  return {
    crates, opened: (c) => got.has(lootId(c)), left: () => crates.filter((c) => !got.has(lootId(c))).length,
    /** 足元 p の近く（横 1.9 m・高さ 2 m）の箱を開ける。開けたら箱を返す */
    step(p) {
      for (const c of crates) {
        if (Math.abs(c.x - p.x) > 1.9 || Math.abs(c.z - p.z) > 1.9 || Math.abs(GY + c.y - p.y) > 2 || got.has(lootId(c))) continue;
        got.add(lootId(c)); save(); give(PRIZE[c.rank], c); return c;
      }
      return null;
    },
  };
}
/** 箱の見た目: まとめて 2 回の描画（箱・光る帯）。開けた箱は消える */
export function createLootView({ three, scene, loot }) {
  const n = loot.crates.length, box = new three.Box(1, 1, 1), body = new three.Inst(box, new three.Std({ roughness: 0.7, metalness: 0.2 }), n), band = new three.Inst(box, new three.Basic({ color: 0xffffff }), n), col = [0, [0.42, 0.3, 0.18], [0.24, 0.31, 0.2], [0.5, 0.1, 0.1]], glow = [0, [1.5, 1.1, 0.4], [0.4, 1.6, 0.7], [2.4, 1.5, 0.3]];
  const m = new Float32Array(16), set = (mesh, i, c, y, w, h, d, on) => { m.fill(0); m[0] = on ? w : 0; m[5] = on ? h : 0; m[10] = on ? d : 0; m[12] = c.x; m[13] = GY + c.y + y; m[14] = c.z; m[15] = 1; mesh.instanceMatrix.array.set(m, i * 16); };
  for (const [mesh, table] of [[body, col], [band, glow]]) { mesh.instanceColor = new three.InstAttr(new Float32Array(loot.crates.flatMap((c) => table[c.rank])), 3); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); }
  const api = {
    refresh() { loot.crates.forEach((c, i) => { const on = !loot.opened(c); set(body, i, c, 0.42, 1.2, 0.84, 0.8, on); set(band, i, c, 0.6, 1.23, 0.09, 0.83, on); }); body.instanceMatrix.needsUpdate = band.instanceMatrix.needsUpdate = true; },
    show(v) { body.visible = band.visible = v; },
  };
  api.refresh(); return api;
}
