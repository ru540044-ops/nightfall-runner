// ドリフトの点（純ロジック）: 速さ × すべり × 続いた長さ。ぶつかると 0。止まって 0.9 秒で決まる
export function createDrift() {
  let sum = 0, t = 0, calm = 0; const D = {
    get score() { return Math.round(sum); }, get chain() { return 1 + Math.min(4, Math.floor(t / 1.6)); }, get on() { return sum > 0; },
    /** 返り値: null・{ ev: 'end', score }・{ ev: 'crash', score } */
    step(dt, { v, slip, crash }) { if (crash > 2.2 && sum > 0) { const s = D.score; sum = t = calm = 0; return s > 60 ? { ev: 'crash', score: s } : null; } if (slip > 0.24 && v > 7) { t += dt; calm = 0; sum += dt * v * slip * 9 * D.chain; return null; } if (sum > 0 && (calm += dt) > 0.9) { const s = D.score; sum = t = calm = 0; return s > 120 ? { ev: 'end', score: s } : null; } return null; },
    reset() { sum = t = calm = 0; },
  }; return D;
}
export const praise = (s) => (s > 4000 ? '伝説の走り！' : s > 2000 ? 'すばらしい！' : s > 900 ? 'いいドリフト！' : 'ドリフト');
/** 街で走らせる側 */
export function createDrifting(X, P) {
  const { G, save, hud } = X, D = createDrift(); let shown = 0; return { step(dt) {
    const r = G.ride; if (!r || G.mode !== 'car' || r.model.bike) { if (shown) { hud.combo(''); shown = 0; D.reset(); } return; } const e = D.step(dt, { v: Math.hypot(r.vx, r.vz), slip: r.slip || 0, crash: r.crash || 0 }), s = D.score > 60 ? D.score : 0; if (s !== shown) { shown = s; hud.combo(s ? `${s.toLocaleString('ja-JP')}` : '', D.chain); }
    if (e) { const b = (save.best ||= {}); if (e.ev === 'end' && e.score > 500) P.sns.event('drift'); if (e.ev === 'crash') hud.say('ぶつかって、点が消えました。', 2); else if (e.score > (b.drift || 0)) { b.drift = e.score; save.mood = Math.min(100, save.mood + 3); hud.say(`${praise(e.score)} ${e.score.toLocaleString('ja-JP')} 点。自分の最高記録です！`, 3); if (e.score > 2000) P.sns.event('race'); } else if (e.score > 900) hud.say(`${praise(e.score)} ${e.score.toLocaleString('ja-JP')} 点`, 2); }
  } };
}
