// 地上と地下（DEEP ZONE）の同期: UV の根の保存と復元、出入りの検出、戻る場所、追ってきた敵
// 純ロジック（pack / pick / ring）は Node でテストする。ゲームへの接続は createDeepSync。
const KEY = 'nr-deep';
export const packRoots = (roots) => roots.map((r) => (r.on ? '1' : '0')).join('');
export const unpackRoots = (s, n) => Array.from({ length: n }, (_, i) => (typeof s === 'string' && s[i] === '1'));
// 地上で追ってきている敵（生きていて hunt 中）のうち、近い順に max 体
export function pickFollowers(agents, p, { max = 6, radius = 28 } = {}) {
  return agents.filter((a) => !a.dead && !a.gone && a.hunt && Math.hypot(a.p.x - p.x, a.p.z - p.z) < radius && Math.abs(a.p.y - p.y) < 8)
    .sort((a, b) => Math.hypot(a.p.x - p.x, a.p.z - p.z) - Math.hypot(b.p.x - p.x, b.p.z - p.z)).slice(0, max);
}
// 出口のまわりの円周上の位置（敵を並べる）
export const ring = (cx, cz, n, r = 7) => Array.from({ length: n }, (_, i) => { const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.4; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r }; });

export function createDeepSync({ G, X, deep, storage, key = KEY }) {
  let was = false, entry = null, followers = [], lastSaved = '', cool = 0;
  const roots = deep.roots;
  // 保存した進行を、起動時に復元する
  try { const st = unpackRoots(JSON.parse(storage.getItem(key) || 'null'), roots.length); st.forEach((on, i) => { if (on) { roots[i].on = true; roots[i].age = 1; } }); lastSaved = packRoots(roots); } catch { /* 壊れた保存は無視 */ }
  const save = () => { const s = packRoots(roots); if (s === lastSaved) return; lastSaved = s; try { storage.setItem(key, JSON.stringify(s)); } catch { /* 無視 */ } };
  const api = {
    get entry() { return entry; }, get cool() { return cool; }, get followers() { return followers.length; },
    // 入口（マンホール）から入る: 戻る場所を覚える
    enterVia(gate) { entry = gate; followers = pickFollowers(X.agents() || [], G.player.p, { max: 6 }); cool = 4; },
    tick(dt) {
      cool = Math.max(0, cool - dt);
      const now = !!deep.active;
      if (now && !was) { if (!entry) { entry = null; followers = pickFollowers(X.agents() || [], G.player.p, { max: 6 }); } G.toast(`地下へ（UV の根 ${deep.saved()} / ${roots.length}）`); }
      if (!now && was) {
        const P = G.player;
        if (entry) { P.p.set(entry.x, entry.y + 0.3, entry.z); P.v.set(0, 0, 0); }
        const c = entry || { x: 0, z: 9 }, spots = ring(c.x, c.z, followers.length);
        followers.forEach((a, i) => { if (a.dead) return; a.gone = false; a.hunt = true; a.p.set(spots[i].x, P.p.y, spots[i].z); a.home.copy(a.p); a.x = a.p.x; a.min = a.p.z - 6; a.max = a.p.z + 6; });
        if (followers.length) G.toast(`追ってきた敵が ${followers.length} 体、出口で待っていた`);
        followers = []; entry = null; cool = 4;
      }
      if (now) save();
      was = now;
    },
    state: () => ({ deep: was, roots: packRoots(roots), saved: deep.saved(), followers: followers.length }),
  };
  return api;
}
