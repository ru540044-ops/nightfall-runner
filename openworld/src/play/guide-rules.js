// 道案内（純ロジック）: 案内の線から「次を右 120 m」を作る。座標は x が東、z が南
/** 保存する物: お気に入り・行った所・小さい地図の大きさ */
export const freshMap = () => ({ fav: [], seen: {}, size: 1 });
const TURN = 0.7;   // これより曲がる角（約 40 度）だけを「曲がり角」にする
/** 案内の線の残り。pts = [[x, z]…]（初めは今いる所）。曲がる所 [{ d 道のり, way -1 左 | 1 右 }] と、全部の道のり */
export function turnsOf(pts) {
  const out = []; let d = 0, last = null; for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dz); if (l < 1.5) continue; const h = [dx / l, dz / l]; if (last) { const c = last[0] * h[1] - last[1] * h[0], q = last[0] * h[0] + last[1] * h[1], a = Math.atan2(c, q); if (Math.abs(a) > TURN) out.push({ d, way: Math.abs(a) > 2.6 ? 0 : a > 0 ? 1 : -1 }); } last = h; d += l; } return { turns: out, all: d };
}
/** 今の案内。head = 進んでいる向き [x, z]（止まっている時は null）。{ way: 'left' | 'right' | 'up' | 'back' | 'goal', d, all } */
export function guideOf(pts, head = null) {
  if (!pts || pts.length < 2) return null; const { turns, all } = turnsOf(pts); if (all < 28) return { way: 'goal', d: all, all };
  if (head) { let i = 1; while (i < pts.length - 1 && Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]) < 3) i++; const dx = pts[i][0] - pts[0][0], dz = pts[i][1] - pts[0][1], l = Math.hypot(dx, dz) || 1; if ((dx * head[0] + dz * head[1]) / l < -0.6 && l > 14) return { way: 'back', d: 0, all }; }
  const t = turns.find((q) => q.way) || null; if (!t) return { way: 'up', d: all, all }; return { way: t.way > 0 ? 'right' : 'left', d: t.d, all };
}
export const WAY = { left: '左へ', right: '右へ', up: 'まっすぐ', back: 'もどる', goal: 'もうすぐ' };
/** 画面に出す距離。近いほど細かく */
export const dist = (d) => (d < 100 ? `${Math.max(5, Math.round(d / 5) * 5)} m` : d < 995 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`);
/** 声で知らせる時: 'far'（車で 150 m 手前）| 'near'（もうすぐ）| '' */
export const cue = (g, fast) => (g && (g.way === 'left' || g.way === 'right') ? (g.d < (fast ? 45 : 14) ? 'near' : g.d < (fast ? 160 : 40) ? 'far' : '') : '');
