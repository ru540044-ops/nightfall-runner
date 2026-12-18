// ライブ設定のゲーム側: 管理サイトで決めた倍率・イベントを受け取って、各所に倍率を返す
// 受け取れない・空のときは全部 1 倍（今までの遊びを変えない）。範囲は backend/shared/live-config.js と同じ（テストで一致を確認）
export const LIVE_BOUNDS = { enemy: [0.5, 3], drop: [0.5, 5], exp: [0.5, 5], screws: [0.5, 5] };
export const LYNEL_RUSH_SEC = 45;
const KEY = 'nr-live', KEYS = Object.keys(LIVE_BOUNDS);
const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (k, v) => r2(Math.min(LIVE_BOUNDS[k][1], Math.max(LIVE_BOUNDS[k][0], v)));

export function sanitizeLive(raw) {
  const mul = { enemy: 1, drop: 1, exp: 1, screws: 1 };
  const out = { mul, lynelRush: false, events: [] };
  if (!raw || typeof raw !== 'object') return out;
  const m = raw.mul && typeof raw.mul === 'object' ? raw.mul : {};
  for (const k of KEYS) { const n = Number(m[k]); if (m[k] !== undefined && m[k] !== null && m[k] !== '' && Number.isFinite(n)) mul[k] = clamp(k, n); }
  out.lynelRush = !!raw.lynelRush;
  for (const e of Array.isArray(raw.events) ? raw.events.slice(0, 20) : []) {
    if (e && typeof e.id === 'string' && typeof e.title === 'string' && Number.isFinite(e.ends_at)) {
      out.events.push({ id: e.id.slice(0, 40), kind: String(e.kind || '').slice(0, 20), title: e.title.slice(0, 40), ends_at: e.ends_at });
    }
  }
  return out;
}
const left = (ms) => { const m = Math.max(1, Math.round(ms / 60000)); return m >= 60 ? `${Math.ceil(m / 60)} 時間` : `${m} 分`; };

export function createLive({ G, storage, now = Date.now }) {
  let st = sanitizeLive(null);
  const seen = new Set();
  const live = () => st;
  function restore() {
    try {
      const r = JSON.parse(storage.getItem(KEY) || 'null');
      const s = sanitizeLive(r);
      // 控えた値は、イベントが 1 つでも終わっていたら使わない（次の問い合わせで正しい値が届く）
      if (s.events.some((e) => e.ends_at <= now())) return;
      st = s; s.events.forEach((e) => seen.add(e.id));
    } catch { /* 壊れた控えは無視 */ }
  }
  restore();
  return {
    set(raw) {
      st = sanitizeLive(raw);
      try { storage.setItem(KEY, JSON.stringify(st)); } catch { /* 容量不足は無視 */ }
      for (const e of st.events) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        try { G.toast(`イベント開催中: ${e.title}（あと ${left(e.ends_at - now())}）`); } catch { /* 画面が無いときは無視 */ }
      }
    },
    mul: (k) => (KEYS.includes(k) ? live().mul[k] : 1),
    events: () => live().events.filter((e) => e.ends_at > now()),
    lynelRush: () => live().lynelRush,
    lynelRespawn: (base) => (live().lynelRush ? Math.min(base, LYNEL_RUSH_SEC) : base),
    exp: (base) => Math.max(1, Math.round(base * live().mul.exp)),
    drop: (p) => p * live().mul.drop,
    // 倒したときの報酬: 元の処理を呼び、増えたネジにだけ倍率を上乗せする（1 未満は下げない）
    loot(fn) {
      const m = live().mul.screws;
      if (m <= 1 || !G.gear) { fn(); return; }
      const before = G.gear.data().scrap;
      fn();
      const extra = Math.round((G.gear.data().scrap - before) * (m - 1));
      if (extra > 0) G.gear.gain(extra);
    },
  };
}
