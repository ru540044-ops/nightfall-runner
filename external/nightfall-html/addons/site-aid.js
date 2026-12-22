// 貧しい街への寄付: 食材か yen を渡すと 3 段階で町が変わる（灯り → 道と屋根 → 診療所と店）。段階で増える物の形も、ここで決める。
import { BLOCKS, HOODS, HUTS, PLOTS, SHACKS } from './site-list2.js';
import { greet, smallTalk } from './site-folk.js';
export const AID_KEY = 'nr-aid-v1';
export const FOOD_POINT = 100;   // 食材 1 つ = ¥100 分
/** need = 合計でここまで渡すと、その段階になる */
export const AID_STAGES = [
  { need: 8000, title: '灯りがともった', say: '見てくれ、通りに灯りがついた！ 夜に子供を外へ出せるなんて、いつぶりだろう。', reward: { screws: 120, exp: 120, eur: 5 } },
  { need: 40000, title: '道と屋根が直った', say: '雨もりの音がしないんだ。みんな、静かすぎて眠れないって笑ってるよ。', reward: { screws: 260, exp: 260, eur: 15 } },
  { need: 120000, title: '診療所と店ができた', say: '医者が来てくれた。直し屋も店を出すってさ。……この町を、町と呼んでくれたのは、あんたが最初だ。', reward: { screws: 500, exp: 500, eur: 30, chest: 1 } },
];
const POOR_IDS = HOODS.filter((s) => s.cls === 'poor').map((s) => s.id), TOTAL = AID_STAGES[AID_STAGES.length - 1].need, comma = (n) => n.toLocaleString('en-US');
export const stageOf = (sum) => AID_STAGES.filter((s) => sum >= s.need).length;

/** 段階で増える物 [x, 底の高さ, z, 幅, 高さ, 奥行, 材質, 当たり判定]（集落の中心から）。材質は本体の家と同じ名前 */
export function aidBoxes(id, stage) {
  const site = HOODS.find((s) => s.id === id), out = [], b = (...a) => out.push(a); if (!site || site.cls !== 'poor') return out;
  const hw = ((site.i1 - site.i0 + 1) * 24) / 2, hd = ((site.j1 - site.j0 + 1) * 26) / 2, [px, pz, pw, pd] = PLOTS[id];
  if (stage < 3) { for (let k = 0; k < 12; k++) b(px - pw / 2 + 1 + ((k * 37) % 11) * (pw - 2) / 10, 0, pz - pd / 2 + 1 + ((k * 53) % 9) * (pd - 3) / 8, 0.5 + (k % 3) * 0.5, 0.2 + (k % 4) * 0.12, 0.5 + (k % 2) * 0.6, ['grime', 'rot', 'dark'][k % 3]); b(px, 0, pz + pd / 2, 0.12, 1.5, 0.12, 'wood', 1); b(px, 1.1, pz + pd / 2 + 0.05, 1.8, 0.9, 0.06, 'white'); b(px, 1.42, pz + pd / 2 + 0.1, 0.5, 0.14, 0.03, 'cloth'); b(px, 1.24, pz + pd / 2 + 0.1, 0.14, 0.5, 0.03, 'cloth'); }
  if (stage >= 1) {   // 通りの街灯と、広場の電球
    for (const s of [-1, 1]) { for (let v = 17; v < hd - 5; v += 15) for (const q of [-1, 1]) { b(s * 5.5, 0, q * v, 0.14, 3.9, 0.14, 'dark', 1); b(s * 5.2, 3.8, q * v, 0.7, 0.1, 0.16, 'dark'); b(s * 4.95, 3.5, q * v, 0.34, 0.3, 0.34, 'crystal'); } for (let u = 17; u < hw - 5; u += 15) for (const q of [-1, 1]) { b(q * u, 0, s * 5.5, 0.14, 3.9, 0.14, 'dark', 1); b(q * u, 3.8, s * 5.2, 0.16, 0.1, 0.7, 'dark'); b(q * u, 3.5, s * 4.95, 0.34, 0.3, 0.34, 'crystal'); } }
    for (let k = 0; k < 4; k++) { const [ax, az] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k], [bx, bz] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][k]; b(ax * 6.4, 0, az * 6.4, 0.12, 4.4, 0.12, 'wood', 1); for (let q = 1; q < 9; q++) { const t = q / 9; b((ax + (bx - ax) * t) * 6.4, 4.1 - Math.sin(t * Math.PI) * 0.6, (az + (bz - az) * t) * 6.4, 0.15, 0.2, 0.15, q % 3 ? 'crystal' : 'uv'); } }
  }
  if (stage >= 2) {   // 敷石・花だん・新しい屋根（団地は塗り直した手すり、川べりは板の遊歩道）
    for (const s of [-1, 1]) { for (let v = 9; v < hd - 3; v += 2.3) for (const q of [-1, 0, 1]) b(q * 1.5, 0.08, s * v, 1.42, 0.035, 2.2, (Math.round(v) + q) % 2 ? 'ivory' : 'sack'); for (let u = 9; u < hw - 3; u += 2.3) for (const q of [-1, 0, 1]) b(s * u, 0.08, q * 1.5, 2.2, 0.035, 1.42, (Math.round(u) + q) % 2 ? 'ivory' : 'sack'); }
    for (const s of [-1, 1]) for (const v of [24, 39, 54]) for (const q of [-1, 1]) if (v < hd - 6) { b(s * 5.4, 0, q * (v + 1), 0.7, 0.34, 2.6, 'wood', 1); for (let k = 0; k < 6; k++) { b(s * 5.4, 0.34, q * (v + 1) - 1.05 + k * 0.42, 0.3, 0.3, 0.12, 'leaf'); b(s * 5.4, 0.6, q * (v + 1) - 1.05 + k * 0.42, 0.24, 0.18, 0.22, ['cloth', 'gold', 'white'][k % 3]); } }
    if (id === 'tinrow') SHACKS.forEach(([x, z, n], k) => { const s = x > 0 ? 1 : -1, w = [6.9, 5, 4][n - 1], y = [2.7, 5.14, 7.56][n - 1], ox = [0, -0.95, -1.25][n - 1] * s; for (let q = 0; q < 2; q++) b(x + ox - w / 2 + (q + 0.5) * (w / 2), y, z, w / 2 - 0.05, 0.07, [6.2, 5.6, 5.2][n - 1], [['blue', 'tarp'], ['orange', 'cloth'], ['tin', 'white']][k % 3][q % 2]); });
    if (id === 'danchi') for (const [x, z, f, no] of BLOCKS) for (let q = 1; q < 5; q++) b(x, q * 3, z + f * 5.2, 44, 1.02, 0.1, ['orange', 'tarp', 'gold'][no % 3]);
    if (id === 'riverside') { for (const s of [-1, 1]) for (let k = 0; k < 34; k++) b(s * (7.5 + k * 2.1), 0.1, 23.4, 1.98, 0.08, 1.9, 'wood'); HUTS.forEach(([x, z, k], i) => { if (k === 0 || k === 2) for (let q = 0; q < 4; q++) b(x - 2.7 + q * 1.8, 2.86, z, 1.74, 0.07, 5.8, [['blue', 'tarp'], ['orange', 'cloth']][i % 2][q % 2]); }); }
  }
  if (stage >= 3) {   // 診療所（左）と直し屋（右）
    const x0 = px - pw / 2 + 0.6, x1 = px + pw / 2 - 0.6, z0 = pz - pd / 2 + 0.6, z1 = pz + pd / 2 - 3, mz = (z0 + z1) / 2, L = z1 - z0; b(px, 0, mz, x1 - x0, 0.2, L, 'stone', 1); b(px, 0.2, z0, x1 - x0, 3.2, 0.24, 'white', 1); for (const x of [x0, x1, px]) b(x, 0.2, mz, 0.24, 3.2, L, 'white', 1); b(px, 3.4, mz + 0.8, x1 - x0 + 0.8, 0.24, L + 2.4, 'blue', 1);
    for (const s of [-1, 1]) { const c = (px + (s < 0 ? x0 : x1)) / 2, w = (x1 - x0) / 2; b(c, 0.2, z1, w, 0.95, 0.5, s < 0 ? 'white' : 'wood', 1); b(c, 1.15, z1 + 0.05, w, 0.07, 0.7, 'ivory'); b(c, 2.86, z1 + 0.1, w, 0.5, 0.12, s < 0 ? 'white' : 'orange'); for (let k = 0; k < 5; k++) b(c - w / 2 + 0.7 + k * ((w - 1.4) / 4), 1.6, z0 + 0.3, 0.4, 0.46 + (k % 2) * 0.16, 0.24, s < 0 ? ['white', 'leaf', 'cloth'][k % 3] : ['tin', 'dark', 'gold'][k % 3]); b(c, 2.6, mz, 0.5, 0.12, 0.5, 'crystal'); }
    const cx = (px + x0) / 2; b(cx, 3.7, z1 + 1.6, 1.3, 0.4, 0.12, 'cloth'); b(cx, 3.25, z1 + 1.6, 0.4, 1.3, 0.12, 'cloth'); b(cx - 1.4, 0.2, z0 + 1.6, 0.9, 0.5, 2, 'white', 1); for (const s of [-1, 1]) b(px + s * (pw / 2 - 0.3), 0, z1 + 1.9, 0.12, 3.4, 0.12, 'wood', 1);
    for (let k = 0; k < 14; k++) b(-6.5 + k, 4.7 + (k % 2) * 0.12, 6.4, 0.5, 0.42, 0.04, ['orange', 'tarp', 'gold', 'cloth', 'leaf'][k % 5]);
  }
  return out;
}

export function createAid({ G, kitchen, yen = () => null, coin = () => null, reset = () => {}, storage = localStorage }) {
  const sum = Object.fromEntries(POOR_IDS.map((k) => [k, 0])); try { const d = JSON.parse(storage.getItem(AID_KEY)); for (const k of POOR_IDS) { const n = Math.floor(Number(d && d[k])); if (n > 0) sum[k] = Math.min(TOTAL, n); } } catch { /* 壊れた保存は、はじめからにする */ }
  const save = () => { try { storage.setItem(AID_KEY, JSON.stringify(sum)); } catch { /* 保存できなくても遊べる */ } }, back = ['back', 'ほかの話をする'];
  const foods = () => Object.entries(kitchen.bag || {}).filter(([, n]) => n > 0), held = () => foods().reduce((a, [, n]) => a + n, 0), stage = (id) => (id in sum ? stageOf(sum[id]) : 0);
  function add(id, points, what) {
    const before = stage(id); sum[id] = Math.min(TOTAL, sum[id] + points); save(); const now = stage(id); let text = `${what}を受け取ったよ。ありがとう。大事に使わせてもらう。`;
    for (let k = before; k < now; k++) {
      const s = AID_STAGES[k], r = s.reward; G.reward(r.screws, r.exp); const c = coin(), eur = c ? c.quest(r.eur) : ''; G.toast(`${s.title}！ お礼: ネジ +${r.screws}${eur ? `　${eur}` : ''}`); text = s.say; if (r.chest) G.chest();
    }
    if (now > before) { reset(id); G.announce(AID_STAGES[now - 1].title, (HOODS.find((s) => s.id === id) || {}).name || ''); if (POOR_IDS.every((k) => stage(k) === 3)) G.toast('三つの町ぜんぶに、診療所と灯りがそろった！'); } return text;
  }
  const api = {
    has: (id) => id in sum, stage, sum: (id) => sum[id] || 0, total: TOTAL, boxes: (id) => (id in sum ? aidBoxes(id, stage(id)) : []), greet: (p) => greet(p, stage(p.site.id)), smallTalk: (p) => smallTalk(p, stage(p.site.id)),
    /** まとめ役との会話。aid = 話を聞く / aid:y.1000 = yen を渡す / aid:f = 食材を 5 つまで渡す */
    step(cmd, id) {
      if (!(id in sum)) return { text: '今は足りてるよ。', buttons: [back] }; const y = yen(), left = TOTAL - sum[id], op = cmd.slice(4); let text = '';
      if (op.startsWith('y.') && left > 0) { const n = Math.min(left, Math.max(0, Math.floor(Number(op.slice(2))) || 0)); text = n && y && y.spend(n) ? add(id, n, `¥${comma(n)}`) : '気持ちだけで十分だよ。（yen が足りない）'; }
      else if (op === 'f' && left > 0) { let n = Math.min(5, held(), Math.ceil(left / FOOD_POINT)), t = n; for (const [k, c] of foods()) { const q = Math.min(c, t); kitchen.bag[k] -= q; t -= q; if (!t) break; } if (n) kitchen.get(Object.keys(kitchen.bag)[0], 0, true); /* 0 個もらう = 保存だけ */ text = n ? add(id, n * FOOD_POINT, `食材${n}つ`) : '食べ物は、持ってないみたいだね。'; }
      const s = stage(id), next = AID_STAGES[s]; if (!next) return { text: text || 'もう十分すぎるほど助けてもらった。この町は、自分の足で立てるよ。', buttons: [back] };
      const rest = next.need - sum[id], line = `【寄付 ${s} / 3】あと ¥${comma(rest)} で「${next.title}」。`, buttons = [1000, 10000, 100000].filter((n) => n === 1000 || rest > n / 10).map((n) => [`aid:y.${n}`, `¥${comma(n)} 渡す`]);
      return { text: `${text ? `${text} ` : '無理のない分だけでいい。みんなで使うよ。'}${line}（食材は 1 つ ¥${FOOD_POINT} 分。いま ${held()} つ）`, buttons: [...buttons, ['aid:f', '食材を 5 つ渡す'], back] };
    },
    /** 3 段階目で来る人を、住人の一覧に足す（いた人はそのまま） */
    staff(site, people) {
      const list = (site.opt && site.opt.extra) || []; if (!(site.id in sum) || stage(site.id) < 3) return; list.forEach(([role, x, z, yaw], k) => { const key = `${site.id}:aid:${k}`; if (people.some((p) => p.id === key)) return;
        people.push({ id: key, site, role, name: ['ミサキ', 'タイガ'][k] || 'ハル', still: true, x: site.x + x, z: site.z + z, yaw, face: yaw, target: null, wait: 1, phase: k, seed: 4100 + k * 37 + site.i0, scale: 1, shirt: role === 'doctor' ? 0xe8e4dc : 0x4a3f38, pants: 0x33373d, hair: 0x2a1b12, skin: 0xe0b08a, talks: 0, moving: false }); });
    },
    /** 3 段階目の診療所・店の建物の中か（カウンターの奥に、歩く住人が入らないように） */
    inside(site, x, z, m = 0) { if (!(site.id in sum) || stage(site.id) < 3) return false; const [px, pz, pw, pd] = PLOTS[site.id]; return Math.abs(x - site.x - px) < pw / 2 + m && Math.abs(z - site.z - pz + 1) < pd / 2 - 1 + m; },
    admin(id, n) { if (!(id in sum)) return null; sum[id] = n ? AID_STAGES[Math.min(3, n) - 1].need : 0; save(); reset(id); return stage(id); },
  };
  return api;
}
