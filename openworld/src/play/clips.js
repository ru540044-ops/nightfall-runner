// 動画: 今の画面を小さく写し続けて、必要な時に「少し前からの 3 秒」を切り出す。しまう場所は、この端末の中（IndexedDB）だけ
export const FRAMES = 24, GAP = 125, W = 216, H = 384;
const DB = 'ow-clips-v1', BOX = 'clips';
/** たてに長い枠で、w × h の絵のまん中を切り取る → [sx, sy, sw, sh] */
export function cropOf(w, h, W1 = W, H1 = H) { const k = Math.min(w / W1, h / H1); return [(w - W1 * k) / 2, (h - H1 * k) / 2, W1 * k, H1 * k]; }
/** 輪になった入れ物の、古い順の並び。n = 今までに入れた数 */
export const orderOf = (n, size = FRAMES) => Array.from({ length: Math.min(n, size) }, (_, i) => (n - Math.min(n, size) + i) % size);

function openDb() { return new Promise((ok) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(BOX); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } }); }
/** 動画の入れ物。使えない端末では、開いている間だけ覚えておく */
export function createShelf() {
  const mem = new Map(); let db = null; const base = () => (db ||= openDb()), run = async (mode, f) => { const d = await base(); if (!d) return null; return new Promise((ok) => { try { const t = d.transaction(BOX, mode), r = f(t.objectStore(BOX)); t.oncomplete = () => ok(r?.result ?? true); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } }); };
  return { put(id, frames) { mem.set(id, frames); return run('readwrite', (s) => s.put(frames, id)); }, async get(id) { if (mem.has(id)) return mem.get(id); const v = await run('readonly', (s) => s.get(id)); if (Array.isArray(v)) { mem.set(id, v); return v; } return null; }, drop(id) { mem.delete(id); return run('readwrite', (s) => s.delete(id)); }, wipe() { mem.clear(); return run('readwrite', (s) => s.clear()); } };
}
export function createClips({ canvas }) {
  const shelf = createShelf(); let ring = null, n = 0, next = 0, users = 0, job = null;
  const make = () => Array.from({ length: FRAMES }, () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; });
  const C = {
    shelf, get rolling() { return users > 0; }, get count() { return n; },
    /** 写し始める・やめる（配信とカメラの両方から使える） */
    roll(on) { users = Math.max(0, users + (on ? 1 : -1)); if (users && !ring) ring = make(); if (!users && !job) { ring = null; n = 0; } },
    /** wait 秒あとまで写してから、直前の約 3 秒を絵の並びにする。撮れない時は null */
    cut(wait = 0) { if (!ring || job) return Promise.resolve(null); return new Promise((ok) => { job = { at: performance.now() + wait * 1000, ok, list: null, out: [] }; }); },
    /** 画面を描いた直後に、毎こま呼ぶ */
    after(now = performance.now()) {
      if (!ring) return; if (job && now >= job.at) { job.list ||= orderOf(n); const i = job.list.shift(); if (i !== undefined) job.out.push(ring[i][0].toDataURL('image/jpeg', 0.6)); if (!job.list.length) { const j = job; job = null; if (!users) { ring = null; n = 0; } j.ok(j.out.length > 3 ? j.out : null); } return; }
      if (now < next) return; next = now + GAP; const [, g] = ring[n % FRAMES]; g.drawImage(canvas, ...cropOf(canvas.width, canvas.height), 0, 0, W, H); n++;
    },
  }; return C;
}
