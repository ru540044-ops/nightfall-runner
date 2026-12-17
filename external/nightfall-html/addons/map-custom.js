// ゲーム側のカスタムマップ読込: 屋上ブロック / 障害物 / UV ゾーン / ゾンビ湧き / アイテム。
// 既存ワールドは変更せず、追加したものだけを記録して clear() で元に戻す。
import { validate, STREET } from './map-schema.js';
const KEY = 'nr-custommap';
const ITEM = { screw: [0xffc83d, '歯車のネジ'], bandage: [0xf4f4f4, '包帯'], medkit: [0x4cd964, '救急キット'], uvcell: [0xb06cff, 'UV 電池'] };

export function createCustomMap({ G, tune, storage = localStorage }) {
  let group = null, blocks = [], agents = [], zones = [], items = [], cur = null, warnings = [];
  const mat = {};
  const material = (k, make) => (mat[k] ??= make());
  const box = () => material('box', () => new G.Box(1, 1, 1));

  function clear(forget = true) {
    if (group) { G.scene.remove(group); group.traverse((o) => { o.geometry && o.geometry !== mat.box && o.geometry.dispose?.(); }); }
    for (const b of blocks) { const i = G.blocks.indexOf(b); if (i >= 0) G.blocks.splice(i, 1); }
    for (const a of agents) { const i = G.crowd.agents.indexOf(a); if (i >= 0) G.crowd.agents.splice(i, 1); }
    group = null; blocks = []; agents = []; zones = []; items = []; cur = null;
    if (forget) { try { storage.removeItem(KEY); } catch { /* 無視 */ } }
  }
  const add = (m, x, y, z, sx, sy, sz) => { m.position.set(x, y, z); m.scale.set(sx, sy, sz); group.add(m); return m; };

  function build(map) {
    group = new G.Group(); G.scene.add(group);
    const roof = material('roof', () => new G.Std({ color: 0x59616b, roughness: 0.92 }));
    const obst = material('obst', () => new G.Std({ color: 0x8a6a3c, roughness: 0.85 }));
    for (const b of map.blocks) {
      const bottom = b.kind === 'roof' ? Math.min(STREET, b.top - 0.5) : b.top - b.h;
      const hgt = b.top - bottom;
      add(new G.Mesh(box(), b.kind === 'roof' ? roof : obst), b.x, bottom + hgt / 2, b.z, b.w, hgt, b.d);
      const c = { x: b.x - b.w / 2, X: b.x + b.w / 2, y: bottom, Y: b.top, z: b.z - b.d / 2, Z: b.z + b.d / 2 };
      G.blocks.push(c); blocks.push(c);
    }
    const glow = material('uv', () => new G.Basic({ color: 0xa855ff, transparent: true, opacity: 0.35, depthWrite: false, side: G.DoubleSide, fog: false, blending: G.Additive }));
    for (const u of map.uv) {
      add(new G.Mesh(new G.Cyl(u.r, u.r, 0.1, 36), glow), u.x, u.y + 0.06, u.z, 1, 1, 1);
      add(new G.Mesh(new G.Cyl(0.18, 0.18, 7, 8), glow), u.x, u.y + 3.5, u.z, 1, 1, 1);
      zones.push(u);
    }
    for (const s of map.spawns) {
      const tpl = G.crowd.agents.find((a) => a.type === s.type);
      if (!tpl) { warnings.push(`湧き ${s.type}: 元のゲームに雛形が無いので無視`); continue; }
      const a = { ...tpl, type: s.type, hp: tpl.full, dead: false, gone: false, stun: 0, kick: new G.V(), home: new G.V(s.x, s.y, s.z), p: new G.V(s.x, s.y, s.z), min: s.z - 3, max: s.z + 3, x: s.x, phase: Math.random() * 20, rage: 0, wait: Math.random() * 4, leap: 0, lift: 0, rest: 0, roam: null };
      G.crowd.agents.push(a); agents.push(a);
    }
    for (const it of map.items) {
      const m = add(new G.Mesh(box(), new G.Std({ color: ITEM[it.type][0], emissive: ITEM[it.type][0], emissiveIntensity: 0.5 })), it.x, it.y + 0.7, it.z, 0.4, 0.4, 0.4);
      items.push({ ...it, m });
    }
  }
  function load(input) {
    const r = validate(input);
    if (!r.ok) return { ok: false, error: r.error };
    clear(false); warnings = [...r.warnings]; cur = r.map; build(r.map);
    try { storage.setItem(KEY, JSON.stringify(r.map)); } catch { /* 無視 */ }
    return { ok: true, ...info() };
  }
  const info = () => ({ name: cur?.name || '', blocks: blocks.length, uv: zones.length, spawns: agents.length, items: items.length, warnings: [...warnings] });

  function pick(it) {
    if (it.type === 'screw') G.gear.gain(20); else if (it.type === 'bandage') G.gear.bandage();
    else if (it.type === 'medkit') G.hp = Math.min(G.maxHp, G.hp + 40); else G.refillImmune();
    G.toast(`${ITEM[it.type][1]}を拾った`);
  }
  G.onUpdate((dt) => {
    if (!items.length) return;
    const p = G.player.p;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.m.rotation.y += dt * 2;
      if (Math.hypot(p.x - it.x, p.z - it.z) < 1.4 && Math.abs(p.y - it.y) < 2) { pick(it); group.remove(it.m); items.splice(i, 1); }
    }
  });
  try { const saved = storage.getItem(KEY); if (saved) load(saved); } catch { /* 壊れた保存は無視 */ }
  return {
    load, clear: () => clear(true), info, map: () => cur,
    safe: (p) => zones.some((z) => Math.hypot(p.x - z.x, p.z - z.z) <= z.r * tune.uvRange && Math.abs(p.y - z.y) < 3.2),
  };
}
