// 地下の外側の輪（|x|>112 または、中心 z=50 から 112 より北・南）は 3 つの区画。入ったときに名前を出す（見た目と案内だけ。判定には触らない）
export const CENTER_Z = 50, INNER = 112;
export const ZONE_NAME = { lava: '溶岩の湖', spore: '胞子の森', station: '古い地下駅' };
export const ZONE_NOTE = { lava: '足元に注意。溶岩が広がっている', spore: '胞子が濃い。敵の巣が近い', station: '崩れたホームと線路。奥に根がある' };
// 区画の判定（純関数。世界の座標）。内側（もとの地下）は null。北と南の帯は「古い地下駅」。地下は 180 度回してあるので、世界の東（x>0）が「溶岩の湖」、西が「胞子の森」
export function zoneAt(x, z) {
  const dz = z - CENTER_Z; if (Math.abs(x) <= INNER && Math.abs(dz) <= INNER) return null;
  if (Math.abs(dz) > INNER) return 'station';
  return x > 0 ? 'lava' : 'spore';
}
export function createZones({ G, X, active = () => true }) {
  let cur = null, acc = 0;
  return {
    tick(dt) {
      acc += dt; if (acc < 0.5) return; acc = 0;
      if (!X.deepOn() || !active()) { cur = null; return; }
      const P = G.player.p, id = zoneAt(P.x, P.z);
      if (id !== cur) { cur = id; if (id) G.toast(`${ZONE_NAME[id]}　${ZONE_NOTE[id]}`); }
    },
    get current() { return cur; },
  };
}
