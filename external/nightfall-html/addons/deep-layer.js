// 地下の第 2 層（深層）。第 1 層の UV の根を 16 個すべて点けると開く。第 1 層と同じ作り方で、根・溶岩・丘の配置が違う別の地下マップ。
// 地下の世界は「作る関数」を 2 回呼んで 2 つ持つ。切り替えは地上にいる間だけ（配列と向き先を入れ替える）。2 つ目は最初に選んだときに作る（起動を重くしない）。
const lcgL = (seed) => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
const LAYER_KEY = 'nr-deep2';
export const ROOTS_N = 16, BOUND = 150, ENTRY = [[0, 0], [0, 26]];   // 入口の近く（地下の内側の座標）は空けておく

// 第 2 層の配置（地下の内側の座標。原点が中心、±160 の範囲）。純関数で、いつも同じ結果
export function layerPlan2(seed = 4417) {
  const rnd = lcgL(seed), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), roots = [];
  const placeRing = (n, r, off) => { for (let k = 0; k < n; k++) { const a = off + (k / n) * Math.PI * 2; roots.push([Math.round(Math.sin(a) * r), Math.round(Math.cos(a) * r)]); } };
  placeRing(4, 48, Math.PI / 4); placeRing(6, 92, 0.26); placeRing(6, 134, Math.PI / 4 + 0.1);
  const lava = [], hills = [], free = (p, r) => roots.every((q) => d(p, q) > r) && ENTRY.every((q) => d(p, q) > r + 22);
  for (let i = 0; i < 4000 && lava.length < 14; i++) {
    const a = rnd() * Math.PI * 2, r = 58 + rnd() * 82, x = Math.round(Math.sin(a) * r), z = Math.round(Math.cos(a) * r), la = 6 + Math.floor(rnd() * 5), lb = 4 + Math.floor(rnd() * 4), p = [x, z];
    if (Math.abs(x) > BOUND - la || Math.abs(z) > BOUND - la) continue;
    if (free(p, Math.max(la, lb) + 5) && lava.every((q) => d(p, q) > q[2] + la + 3)) lava.push([x, z, la, lb]);
  }
  for (let i = 0; i < 6000 && hills.length < 22; i++) {
    const x = Math.round((rnd() * 2 - 1) * (BOUND - 12)), z = Math.round((rnd() * 2 - 1) * (BOUND - 12)), hr = 7 + Math.floor(rnd() * 5), hh = 5 + Math.floor(rnd() * 4), p = [x, z];
    if (free(p, hr + 4) && lava.every((q) => d(p, q) > hr + Math.max(q[2], q[3]) + 2) && hills.every((q) => d(p, q) > hr + q[2] - 2)) hills.push([x, z, hr, hh]);
  }
  return { roots, lava, hills };
}
// 配置の問題点（空なら正しい）。根が溶岩・丘に埋まっていない、入口が空いている、範囲の中、数が合う
export function planProblems(pl) {
  const out = [], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (pl.roots.length !== ROOTS_N) out.push(`根の数 ${pl.roots.length}`);
  pl.roots.forEach((r, i) => {
    if (Math.max(Math.abs(r[0]), Math.abs(r[1])) > BOUND) out.push(`根 ${i} が範囲の外`);
    for (const l of pl.lava) if (d(r, l) <= Math.max(l[2], l[3]) + 4) out.push(`根 ${i} が溶岩に近い`);
    for (const h of pl.hills) if (d(r, h) <= h[2] + 3) out.push(`根 ${i} が丘に近い`);
  });
  for (const e of ENTRY) { for (const l of pl.lava) if (d(e, l) <= Math.max(l[2], l[3]) + 20) out.push('入口の近くに溶岩'); for (const h of pl.hills) if (d(e, h) <= h[2] + 20) out.push('入口の近くに丘'); }
  return out;
}
export const LAYER2 = layerPlan2();
// 現在の層の同期を、ゲート（入口）から呼べるようにする窓口
export const syncFacade = (cur) => ({ get cool() { return cur().cool; }, enterVia(g) { return cur().enterVia(g); } });

const LAYER_CSS = '#nrLayerBtn{position:fixed;left:calc(50% + 32px);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);min-width:44px;min-height:44px;padding:0 10px;border:1px solid #c07bffcc;border-radius:6px;background:#140a24e6;color:#d9b3ff;font:700 12px/1 system-ui,sans-serif;letter-spacing:.06em;z-index:60;touch-action:manipulation;-webkit-tap-highlight-color:transparent;display:none}#nrLayerBtn.on{display:block}body.driving #nrLayerBtn,body.building #nrLayerBtn,body.deep #nrLayerBtn{display:none}';

// host: パッチが渡す { arrays: { wc, du, lv }, make(), get(), set(n) }。makeExtras(inst): 第 2 層用の同期・見た目を作って { sync, look } を返す
export function createLayers({ G, X, host, storage, makeExtras, doc = typeof document !== 'undefined' ? document : null, enabled = () => true }) {
  const orig = { wc: host.arrays.wc.map((a) => a.slice()), du: host.arrays.du.map((a) => a.slice()), lv: host.arrays.lv.map((a) => a.slice()) };
  const data = { 1: orig, 2: { wc: LAYER2.roots, du: LAYER2.lava, lv: LAYER2.hills } };
  const inst = { 1: host.get(), 2: null }; let layer = 1, unlocked = false, extras2 = null, busy = false, btn = null, css = null, lastLabel = '';
  try { unlocked = !!JSON.parse(storage.getItem(LAYER_KEY) || '{}').unlocked; } catch { /* 壊れた保存は無視 */ }
  const swap = (n) => { for (const k of ['wc', 'du', 'lv']) host.arrays[k].splice(0, host.arrays[k].length, ...data[n][k].map((a) => a.slice())); };
  // 使っていない層は、世界に足した根元のグループをすべて隠す。層が自分で出し入れしている物があるので、隠す前の状態を覚えて、戻すときにそのまま戻す
  const roots = { 1: host.roots1 || [], 2: [] }, hidden = new Map();
  const hide = (n) => { for (const g of roots[n]) if (!hidden.has(g)) { hidden.set(g, g.visible); g.visible = false; } };
  const reveal = (n) => { for (const g of roots[n]) if (hidden.has(g)) { g.visible = hidden.get(g); hidden.delete(g); } };
  function quiet(i) { const P = G.player, z = P.p.z; P.p.z = -9999; try { i.enable(false); i.show(0); } catch { /* 無視 */ } finally { P.p.z = z; } }   // 地上の状態にそろえる
  function build2() {
    const before = host.scene.children.length; swap(2); try { inst[2] = host.make(); } finally { swap(layer); }
    roots[2] = host.scene.children.slice(before); quiet(inst[2]); hide(2); extras2 = makeExtras ? makeExtras(inst[2]) : null;
  }
  function save() { try { storage.setItem(LAYER_KEY, JSON.stringify({ unlocked })); } catch { /* 無視 */ } }
  const api = {
    get layer() { return layer; }, get unlocked() { return unlocked; }, get built() { return !!inst[2]; }, get instance() { return inst[layer]; }, rootsOf: (n) => roots[n].slice(),   // 試験用: 層ごとの根元のグループ
    get sync2() { return extras2 && extras2.sync; },
    // 降りる先の層を選ぶ（地上にいる間だけ。force=管理者の命令は未解放でも選べる）
    select(n, { force = false } = {}) {
      if (n !== 1 && n !== 2) return false; if (X.deepOn()) return false; if (n === layer) return true;
      if (n === 2 && !unlocked && !force) return false;
      if (n === 2 && !inst[2]) build2();
      quiet(inst[layer]); hide(layer); swap(n); host.set(inst[n]); reveal(n); layer = n; return true;
    },
    unlock(v = true) { if (unlocked === v) return; unlocked = v; save(); },
    tick(dt) {
      if (!enabled()) return;
      const first = inst[1];
      if (!unlocked && first.roots && first.saved() >= first.roots.length) { unlocked = true; save(); G.toast('第 2 層が開いた！ 画面下の「地下 第 1 層」ボタンで、降りる先を選べる'); }
      if (extras2) { extras2.sync.tick(dt); extras2.look.tick(dt); }
      if (btn) { btn.classList.toggle('on', unlocked); const label = `地下 第${layer}層`; if (label !== lastLabel) { btn.textContent = label; lastLabel = label; } }
    },
    dispose() { if (btn) btn.remove(); if (css) css.remove(); },
  };
  if (doc) {
    css = doc.createElement('style'); css.textContent = LAYER_CSS; doc.head.append(css);
    btn = doc.createElement('button'); btn.id = 'nrLayerBtn'; btn.type = 'button'; btn.setAttribute('aria-label', '降りる地下の層を切り替える'); doc.body.append(btn);
    const stop = (e) => e.stopPropagation(); for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) btn.addEventListener(ev, stop);
    btn.addEventListener('click', (e) => {
      e.stopPropagation(); if (busy || X.deepOn()) return; const next = layer === 1 ? 2 : 1;
      if (next === 2 && !inst[2]) { busy = true; G.toast('第 2 層を準備中…'); setTimeout(() => { try { api.select(2); G.toast('次に降りる地下: 第 2 層（深層）'); } finally { busy = false; } }, 60); return; }
      if (api.select(next)) G.toast(`次に降りる地下: 第 ${next} 層${next === 2 ? '（深層）' : ''}`);
    });
  }
  return api;
}
