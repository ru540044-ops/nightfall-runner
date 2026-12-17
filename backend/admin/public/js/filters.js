// 保存できる絞り込み（この端末のブラウザ内）
const KEY = 'nr-admin-filters';
export function createFilters(storage = globalThis.localStorage) {
  const read = () => { try { const v = JSON.parse(storage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = (v) => { try { storage.setItem(KEY, JSON.stringify(v.slice(0, 12))); } catch { /* 無視 */ } };
  return {
    list: read,
    save(name, f) { const n = String(name || '').trim().slice(0, 20); if (!n) return false; write([...read().filter((x) => x.name !== n), { name: n, status: f.status || '', kind: f.kind || '', sort: f.sort || '', q: String(f.q || '').slice(0, 60) }]); return true; },
    remove(name) { write(read().filter((x) => x.name !== name)); },
  };
}
