// 家の暮らし（電力・食料庫・注文・犬）の保存データ。純ロジック（DOM・ゲームに触らない）。保存先は localStorage `nr-life`（読み込みは必ず normalize を通す）。
export const LIFE_KEY = 'nr-life';
const KEY_RE = /^[a-z]{2,12}\.[a-z0-9]{2,12}$/;   // 料理の鍵: チェーン.品名
const int = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? Math.floor(v) : d);

export const emptyLife = () => ({ v: 1, power: true, pantry: {}, orders: [], boxes: [], follow: [], seq: 1 });

// 壊れた・古い・細工された保存データでも、安全な形に直して返す
export function normalizeLife(raw) {
  const s = emptyLife(); if (!raw || typeof raw !== 'object') return s;
  s.power = raw.power !== false;
  if (raw.pantry && typeof raw.pantry === 'object') for (const [k, v] of Object.entries(raw.pantry)) { const n = int(v, 1, 999, 0); if (KEY_RE.test(k) && n) s.pantry[k] = n; }
  const lst = (a, keep) => (Array.isArray(a) ? a.slice(0, 30).map(keep).filter(Boolean) : []);
  s.orders = lst(raw.orders, (o) => (o && KEY_RE.test(String(o.key)) && Number.isFinite(o.ready) ? { id: int(o.id, 1, 1e9, 0), key: o.key, ready: o.ready } : null)).filter((o) => o.id);
  s.boxes = lst(raw.boxes, (o) => (o && KEY_RE.test(String(o.key)) ? { id: int(o.id, 1, 1e9, 0), key: o.key } : null)).filter((o) => o.id);
  s.follow = lst(raw.follow, (n) => int(n, 0, 9, -1)).filter((n, i, a) => n >= 0 && a.indexOf(n) === i).slice(0, 2);
  s.seq = int(raw.seq, 1, 1e9, 1);
  return s;
}
export function loadLife(storage) { try { return normalizeLife(JSON.parse(storage.getItem(LIFE_KEY))); } catch { return emptyLife(); } }
export function saveLife(storage, life) { try { storage.setItem(LIFE_KEY, JSON.stringify(life)); } catch { /* 保存できなくても遊べる */ } }
