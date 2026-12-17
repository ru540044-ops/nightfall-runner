// スーパーの案内: ミニマップの印と、初めて集落に入ったときの案内（純ロジック。位置は引数で受ける）
const KEY = 'nr-guide';
export function createGuide({ G, stores, storage = localStorage }) {
  let seen = {};
  try { seen = JSON.parse(storage.getItem(KEY)) || {}; } catch { seen = {}; }
  const save = () => { try { storage.setItem(KEY, JSON.stringify(seen)); } catch { /* 無視 */ } };
  let t = 0;
  return {
    // ミニマップに「食料品店」の印（橙）を出す
    marks: () => stores.map((s) => ({ x: s.x, z: s.z, kind: 'case', color: '#ffb340' })),
    tick(dt, px, pz) {
      if ((t += dt) < 1) return; t = 0;
      for (const s of stores) {
        if (seen[s.id] || Math.hypot(s.x - px, s.z - pz) > 45) continue;
        seen[s.id] = 1; save();
        G.toast('スーパー（食料品店）が近い。店員に話しかけると、ネジで食材が買える');
        break;
      }
    },
  };
}
